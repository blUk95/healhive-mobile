import { createAudioPlayer } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import { Platform } from 'react-native';
import { logger } from '@/utils/logger';
import { ensureAudioMode } from '@/utils/audioMode';
import { AUDIO_BASE_URL, prefersRemoteForSession } from '@/constants/backgroundAudio';
import { 
  retryWithBackoff, 
  isRangeError, 
  isNetworkError,
  isValidHealHiveAudioUrl,
  parseAudioUrl,
  shouldCacheTrack 
} from '@/utils/streamingAudio';

export interface StreamingTrack {
  id: string;
  title: string;
  minutes: number;
  streamUrl: string;
  localAsset?: any;
}

export interface SessionConfig {
  durationMs: number;
  trackId: string;
  onTick: (remainingMs: number) => void;
  onComplete: () => void;
}

interface StreamingState {
  currentSound: AudioPlayer | null;
  isLoaded: boolean;
  isPlaying: boolean;
  trackId: string | null;
  usingLocalFallback: boolean;
}

/** Soft timeout for remote-first session tracks (e.g. large Forest CDN file). */
const REMOTE_SESSION_SOFT_TIMEOUT_MS = 5000;
/** Soft timeout for other remote attempts (preload streaming fallback, etc.). */
const DEFAULT_REMOTE_SOFT_TIMEOUT_MS = 600;

// Filename mapping from track IDs to actual R2 filenames
const FILENAME_MAP: Record<string, string> = {
  'dark-ambient': 'dark-ambient_v1_5m.m4a',
  'forest-sounds': 'forest-sounds_v2_10m.m4a',
  'night-rain': 'night-rain_v1_95m.m4a',
};

// Telemetry events for analytics
interface TelemetryEvent {
  trackId: string;
  url: string;
  statusCode?: number;
  eTag?: string;
  deviceOS: string;
  timestamp: string;
}

function logTelemetryEvent(eventName: string, data: TelemetryEvent) {
  logger.event(`[TELEMETRY] ${eventName}`, data);
}

export class MeditationStreamingService {
  private state: StreamingState = {
    currentSound: null,
    isLoaded: false,
    isPlaying: false,
    trackId: null,
    usingLocalFallback: false,
  };

  private audioBaseUrl: string;
  private retryAttempts = 3;
  private retryDelay = 1000; // ms

  constructor(baseUrl: string) {
    this.audioBaseUrl = baseUrl;
  }

  private getRemoteSoftTimeoutMs(trackId: string): number {
    return prefersRemoteForSession(trackId)
      ? REMOTE_SESSION_SOFT_TIMEOUT_MS
      : DEFAULT_REMOTE_SOFT_TIMEOUT_MS;
  }

  /**
   * Load a meditation track with streaming + fallback
   * Prevents race conditions by cleaning up previous sounds
   */
  async loadTrack(track: StreamingTrack): Promise<void> {
    const loadId = `${track.id}-${Date.now()}`; // Unique load identifier
    
    try {
      // Clean up any existing sound to prevent race conditions
      await this.cleanup();

      // Ensure audio mode is initialized
      await ensureAudioMode();

      // Try streaming first, then fallback to local
      const sound = await this.loadWithFallback(track, loadId);
      
      // Double-check we haven't been superseded by another load
      if (this.state.trackId && this.state.trackId !== track.id) {
        logger.warn(`Load superseded for ${track.id}, cleaning up`);
        try { sound.remove(); } catch {}
        return;
      }
      
      this.state.currentSound = sound;
      this.state.isLoaded = true;
      this.state.trackId = track.id;

      logger.info(`Successfully loaded meditation track: ${track.id} (${this.state.usingLocalFallback ? 'local' : 'streaming'})`);
    } catch (error) {
      logger.error(`Failed to load meditation track: ${track.id}`, error as any);
      this.state.isLoaded = false;
      throw new Error(`Unable to load ${track.title}. Please check your connection and try again.`);
    }
  }

  /**
   * Helper function to create a delay promise
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Wait for an AudioPlayer to finish loading.
   * Resolves when isLoaded becomes true; rejects after timeoutMs.
   */
  private waitForLoad(player: AudioPlayer, timeoutMs = 3000): Promise<void> {
    return new Promise((resolve, reject) => {
      if (player.isLoaded) { resolve(); return; }
      const sub = player.addListener('playbackStatusUpdate', (status) => {
        if (status.isLoaded) {
          sub.remove();
          resolve();
        }
      });
      setTimeout(() => {
        sub.remove();
        reject(new Error('Audio load timeout'));
      }, timeoutMs);
    });
  }

  /**
   * Load remote track with soft timeout fallback and advanced retry logic.
   * If streaming doesn't start within timeout, fall back to local asset.
   * Late remote completion after timeout is discarded so it cannot race local fallback.
   */
  private async loadRemoteWithSoftTimeout(
    track: StreamingTrack,
    streamUrl: string,
    timeoutMs = DEFAULT_REMOTE_SOFT_TIMEOUT_MS
  ): Promise<AudioPlayer> {
    const t0 = Date.now();

    let streamingPlayer: AudioPlayer | null = null;
    /** Set when soft-timeout wins the race; late remote players are removed. */
    let timedOutBeforeRemoteReady = false;

    if (!isValidHealHiveAudioUrl(streamUrl)) {
      logger.warn(`[${track.id}] Non-standard URL format: ${streamUrl} (proceeding anyway)`);
    }

    logger.info(`[${track.id}] Remote load started (soft timeout ${timeoutMs}ms): ${streamUrl}`);

    const streamingPromise = (async () => {
      const player = await retryWithBackoff(
        async () => {
          const p = createAudioPlayer({ uri: streamUrl }, 1000);
          p.loop = true;
          p.volume = 1.0;
          await this.waitForLoad(p, 2000);
          return p;
        },
        {
          maxAttempts: 2,
          initialDelayMs: 300,
          maxDelayMs: 800,
        },
        `load stream ${track.id}`
      );

      streamingPlayer = player;
      const loadTime = Date.now() - t0;

      if (timedOutBeforeRemoteReady) {
        logger.warn(
          `[${track.id}] Remote load ready in ${loadTime}ms after soft-timeout — discarding late remote player`
        );
        try { player.remove(); } catch {}
        return null;
      }

      logger.info(`[${track.id}] Remote load ready in ${loadTime}ms`);
      return player;
    })();

    // Swallow rejection when a late remote load is intentionally discarded
    streamingPromise.catch(() => {});

    const timeoutPromise = this.delay(timeoutMs).then(() => {
      if (streamingPlayer) {
        return streamingPlayer;
      }
      timedOutBeforeRemoteReady = true;
      throw new Error('soft-timeout');
    });

    try {
      const player = await Promise.race([streamingPromise, timeoutPromise]);

      if (!player) {
        throw new Error('soft-timeout');
      }

      this.state.usingLocalFallback = false;

      logger.info(`[${track.id}] Successfully loaded from REMOTE stream: ${streamUrl} (${Platform.OS})`);
      logTelemetryEvent('track_play_remote', {
        trackId: track.id,
        url: streamUrl,
        statusCode: 200,
        deviceOS: Platform.OS,
        timestamp: new Date().toISOString()
      });

      return player;

    } catch (error) {
      if (streamingPlayer && timedOutBeforeRemoteReady) {
        try { streamingPlayer.remove(); } catch {}
        streamingPlayer = null;
      }

      const isTimeout = (error as Error).message === 'soft-timeout';
      const isNetwork = isNetworkError(error);

      const reason = isTimeout ? 'soft-timeout' : isNetwork ? 'network error' : 'remote load failed';
      logger.warn(
        `[${track.id}] Remote load failed (${reason}) after ${Date.now() - t0}ms (timeout was ${timeoutMs}ms):`,
        error as any
      );

      throw error;
    }
  }

  /**
   * Try streaming first with soft timeout, fall back to local asset.
   */
  private async loadWithFallback(track: StreamingTrack, loadId?: string): Promise<AudioPlayer> {
    const filename = FILENAME_MAP[track.id] || `${track.id}.m4a`;
    const streamUrl = `${this.audioBaseUrl}/${filename}`;
    const t0 = Date.now();

    logger.info(`[DEBUG] Track ${track.id} mapped to filename: ${filename}`);

    const remoteTimeoutMs = this.getRemoteSoftTimeoutMs(track.id);

    try {
      const player = await this.loadRemoteWithSoftTimeout(track, streamUrl, remoteTimeoutMs);
      logger.info(`[perf] Total load time: ${Date.now() - t0}ms (remote streaming)`);
      return player;

    } catch (streamError) {
      const fallbackReason =
        streamError instanceof Error ? streamError.message : 'unknown';
      logger.warn(`[${track.id}] Fallback triggered: ${fallbackReason}`);

      logTelemetryEvent('track_play_error', {
        trackId: track.id,
        url: streamUrl,
        deviceOS: Platform.OS,
        timestamp: new Date().toISOString()
      });
    }

    if (!track.localAsset) {
      throw new Error('No local fallback available');
    }

    try {
      logger.info(`[${track.id}] Loading LOCAL fallback asset...`);

      const player = createAudioPlayer(track.localAsset, 1000);
      player.loop = true;
      player.volume = 1.0;
      await this.waitForLoad(player);

      this.state.usingLocalFallback = true;

      const totalTime = Date.now() - t0;
      logger.info(`[perf] Total load time: ${totalTime}ms (local fallback)`);
      logger.info(`[${track.id}] Local fallback loaded (${Platform.OS})`);
      logTelemetryEvent('track_play_fallback', {
        trackId: track.id,
        url: 'local_asset',
        statusCode: 200,
        deviceOS: Platform.OS,
        timestamp: new Date().toISOString()
      });

      return player;

    } catch (localError) {
      logger.error(`[${track.id}] Local fallback failed:`, localError as any);
      logTelemetryEvent('track_play_error', {
        trackId: track.id,
        url: 'local_asset',
        deviceOS: Platform.OS,
        timestamp: new Date().toISOString()
      });
      throw new Error('Both streaming and local playback failed');
    }
  }

  /**
   * ULTRA-FAST local-only load and play for guaranteed speed.
   */
  async loadAndPlayLocal(track: StreamingTrack, volume: number = 1.0): Promise<void> {
    const t0 = Date.now();

    try {
      await this.cleanup();
      await ensureAudioMode();

      if (!track.localAsset) {
        throw new Error('No local asset available for fast loading');
      }

      logger.info(`[${track.id}] ULTRA-FAST local load+play...`);

      const player = createAudioPlayer(track.localAsset, 1000);
      player.loop = true;
      player.volume = volume;
      player.play();

      this.state.currentSound = player;
      this.state.isLoaded = true;
      this.state.isPlaying = true;
      this.state.trackId = track.id;
      this.state.usingLocalFallback = true;

      const totalTime = Date.now() - t0;
      logger.info(`[perf] ULTRA-FAST local load+play: ${totalTime}ms for ${track.id}`);

      logTelemetryEvent('track_play_fallback', {
        trackId: track.id,
        url: 'local_asset_fast',
        statusCode: 200,
        deviceOS: Platform.OS,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      logger.error(`Failed to fast-load local track: ${track.id}`, error as any);
      this.state.isLoaded = false;
      this.state.isPlaying = false;
      throw error;
    }
  }

  /**
   * ULTRA-FAST load and play for immediate playback
   * Local-first approach for maximum speed, streaming as fallback
   */
  async loadAndPlay(track: StreamingTrack, volume: number = 1.0): Promise<void> {
    const t0 = Date.now();
    
    // For meditation sessions, prioritize speed over streaming quality
    // Try local first for guaranteed fast startup
    if (track.localAsset) {
      try {
        await this.loadAndPlayLocal(track, volume);
        const totalTime = Date.now() - t0;
        logger.info(`[perf] loadAndPlay FAST PATH completed in ${totalTime}ms (local-first)`);
        return; // Success with local - fastest possible path
      } catch (localError) {
        logger.warn(`[${track.id}] Local-first attempt failed, trying streaming:`, localError as any);
        // Continue to streaming fallback below
      }
    }
    
    // Streaming fallback if local fails or isn't available
    try {
      await this.cleanup();
      await ensureAudioMode();

      const filename = FILENAME_MAP[track.id] || `${track.id}.m4a`;
      const streamUrl = `${this.audioBaseUrl}/${filename}`;

      logger.info(`[DEBUG] loadAndPlay - Track ${track.id} mapped to filename: ${filename}`);
      logger.info(`[${track.id}] Streaming fallback load+play: ${streamUrl}`);

      const player = createAudioPlayer({ uri: streamUrl }, 1000);
      player.loop = true;
      player.volume = volume;
      player.play();

      this.state.currentSound = player;
      this.state.isLoaded = true;
      this.state.isPlaying = true;
      this.state.trackId = track.id;
      this.state.usingLocalFallback = false;

      const totalTime = Date.now() - t0;
      logger.info(`[perf] loadAndPlay total time: ${totalTime}ms for ${track.id} (streaming fallback)`);

      logTelemetryEvent('track_play_remote', {
        trackId: track.id,
        url: streamUrl,
        statusCode: 200,
        deviceOS: Platform.OS,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      logger.error(`Failed to load and play track: ${track.id}`, error as any);
      this.state.isLoaded = false;
      this.state.isPlaying = false;
      throw new Error(`Unable to load ${track.title}. Please check your connection and try again.`);
    }
  }

  /**
   * Preload a track for instant playback later (LOCAL-FIRST for speed)
   * Use this on screen mount to buffer the track in the background
   */
  async preloadTrack(track: StreamingTrack): Promise<void> {
    const t0 = Date.now();
    
    try {
      // Clean up any existing sound
      await this.cleanup();

      // Ensure audio mode is initialized
      await ensureAudioMode();

      // Try local first for fastest preloading
      if (track.localAsset) {
        try {
          logger.info(`[${track.id}] FAST preload with local asset...`);

          const player = createAudioPlayer(track.localAsset, 1000);
          player.loop = true;
          player.volume = 1.0;
          // No await — local assets load nearly instantly; play() will queue until ready

          this.state.currentSound = player;
          this.state.isLoaded = true;
          this.state.trackId = track.id;
          this.state.usingLocalFallback = true;

          const preloadTime = Date.now() - t0;
          logger.info(`[perf] FAST preload completed in ${preloadTime}ms for ${track.id} (local)`);
          return;

        } catch (localError) {
          logger.warn(`[${track.id}] Local preload failed, trying streaming:`, localError as any);
        }
      }

      // Streaming fallback for preloading
      const sound = await this.loadWithFallback(track);
      
      // Update state
      this.state.currentSound = sound;
      this.state.isLoaded = true;
      this.state.trackId = track.id;

      const preloadTime = Date.now() - t0;
      logger.info(`[perf] preloadTrack completed in ${preloadTime}ms for ${track.id} (${this.state.usingLocalFallback ? 'local' : 'streaming'})`);
      logger.info(`Successfully preloaded meditation track: ${track.id} (${this.state.usingLocalFallback ? 'local' : 'streaming'})`);
      
    } catch (error) {
      logger.error(`Failed to preload track: ${track.id}`, error as any);
      this.state.isLoaded = false;
      // Don't throw - preload failures should be graceful
      logger.warn(`Preload failed for ${track.id}, will load on-demand during play`);
    }
  }

  /**
   * Start a timed meditation session with audio position-based countdown
   * Uses actual audio position instead of setInterval to prevent drift
   */
  async startSession(config: SessionConfig): Promise<void> {
    const t0 = Date.now();
    
    try {
      // Clean up any existing sound
      await this.cleanup();

      // Ensure audio mode is initialized
      await ensureAudioMode();

      // Get the track for this session
      const filename = FILENAME_MAP[config.trackId] || `${config.trackId}.m4a`;
      const streamUrl = `${this.audioBaseUrl}/${filename}`;
      
      logger.info(`[session] Starting ${config.durationMs}ms session with ${config.trackId} -> ${filename}`);

      // Create player with 250ms update interval for smooth countdown
      const player = createAudioPlayer({ uri: streamUrl }, 250);
      player.loop = false;
      player.volume = 1.0;

      // Wire up position-based countdown via status listener
      const sub = player.addListener('playbackStatusUpdate', (status) => {
        if (!status.isLoaded) return;

        const positionMs = status.currentTime * 1000;
        const remainingMs = Math.max(0, config.durationMs - positionMs);

        config.onTick(remainingMs);

        if (remainingMs <= 0) {
          logger.info(`[session] Session completed at ${Math.round(positionMs)}ms`);
          sub.remove();
          player.pause();
          player.remove();
          config.onComplete();
        }
      });

      player.play();

      // Update state
      this.state.currentSound = player;
      this.state.isLoaded = true;
      this.state.isPlaying = true;
      this.state.trackId = config.trackId;
      this.state.usingLocalFallback = false;

      const totalTime = Date.now() - t0;
      logger.info(`[perf] Session started in ${totalTime}ms for ${config.trackId}`);
      
    } catch (error) {
      logger.error(`Failed to start session: ${config.trackId}`, error as any);
      this.state.isLoaded = false;
      this.state.isPlaying = false;
      throw new Error(`Unable to start meditation session. Please try again.`);
    }
  }

  /**
   * Start playback of loaded track
   */
  async play(): Promise<void> {
    if (!this.state.currentSound || !this.state.isLoaded) {
      throw new Error('No track loaded');
    }

    try {
      const t0 = Date.now();
      this.state.currentSound.play();
      this.state.isPlaying = true;
      const playTime = Date.now() - t0;
      logger.info(`[perf] play() took ${playTime}ms for ${this.state.trackId}`);
      logger.info(`Started playback: ${this.state.trackId}`);
    } catch (error) {
      logger.error('Playback start failed', error as any);
      throw new Error('Failed to start playback');
    }
  }

  /**
   * Pause playback
   */
  async pause(): Promise<void> {
    if (!this.state.currentSound || !this.state.isPlaying) {
      return;
    }

    try {
      this.state.currentSound.pause();
      this.state.isPlaying = false;
      logger.info(`Paused playback: ${this.state.trackId}`);
    } catch (error) {
      logger.error('Pause failed', error as any);
    }
  }

  /**
   * Stop playback and clean up audio resources
   */
  async stop(): Promise<void> {
    if (!this.state.currentSound) {
      return;
    }

    const trackId = this.state.trackId;
    try {
      this.state.currentSound.pause();
      this.state.currentSound.remove();
      this.state.isPlaying = false;
      this.state.isLoaded = false;
      this.state.currentSound = null;
      this.state.trackId = null;
      this.state.usingLocalFallback = false;
      logger.info(`Stopped and cleaned up playback: ${trackId}`);
    } catch (error) {
      logger.error('Stop failed', error as any);
      this.state.isPlaying = false;
      this.state.isLoaded = false;
      this.state.currentSound = null;
      this.state.trackId = null;
      this.state.usingLocalFallback = false;
    }
  }

  /**
   * Set volume (0.0 to 1.0)
   */
  async setVolume(volume: number): Promise<void> {
    if (!this.state.currentSound || !this.state.isLoaded) {
      return;
    }

    const clampedVolume = Math.max(0, Math.min(1, volume));
    try {
      this.state.currentSound.volume = clampedVolume;
      logger.info(`Set volume to ${clampedVolume} for ${this.state.trackId}`);
    } catch (error) {
      logger.error('Volume adjustment failed', error as any);
    }
  }

  /**
   * Seek to specific position in milliseconds.
   * Includes HTTP 416 range error handling (restarts from byte 0 if needed).
   */
  async seekTo(positionMs: number): Promise<void> {
    if (!this.state.currentSound || !this.state.isLoaded) {
      throw new Error('No track loaded for seeking');
    }

    try {
      const startTime = Date.now();

      await retryWithBackoff(
        async () => {
          try {
            await this.state.currentSound!.seekTo(positionMs / 1000);
          } catch (seekError) {
            if (isRangeError(seekError)) {
              logger.warn(`[${this.state.trackId}] HTTP 416 range error, restarting from byte 0...`);
              await this.state.currentSound!.seekTo(0);
              throw new Error('Range error handled, please retry seek');
            }
            throw seekError;
          }
        },
        {
          maxAttempts: 2,
          initialDelayMs: 200,
          maxDelayMs: 500,
        },
        `seek to ${positionMs}ms`
      );

      const seekTime = Date.now() - startTime;
      logger.info(`[${this.state.trackId}] Seek to ${(positionMs / 1000).toFixed(1)}s completed in ${seekTime}ms (${this.state.usingLocalFallback ? 'LOCAL' : 'REMOTE'})`);

      if (seekTime > 1000) {
        logger.warn(`[${this.state.trackId}] Slow seek detected: ${seekTime}ms`);
      }

    } catch (error) {
      logger.error(`[${this.state.trackId}] Seek failed after retries:`, error as any);
      throw new Error(`Seeking failed: ${(error as Error).message}`);
    }
  }

  /**
   * Fade volume smoothly
   */
  async fadeVolume(fromVolume: number, toVolume: number, durationMs: number): Promise<void> {
    if (!this.state.currentSound || !this.state.isLoaded) {
      return;
    }

    const steps = 20;
    const stepDuration = durationMs / steps;
    const volumeStep = (toVolume - fromVolume) / steps;

    try {
      for (let i = 0; i <= steps; i++) {
        const currentVolume = fromVolume + (volumeStep * i);
        await this.setVolume(currentVolume);
        
        if (i < steps) {
          await new Promise(resolve => setTimeout(resolve, stepDuration));
        }
      }
    } catch (error) {
      logger.error('Volume fade failed', error as any);
    }
  }

  /**
   * Get current playback status
   */
  async getStatus(): Promise<{
    isLoaded: boolean;
    isPlaying: boolean;
    trackId: string | null;
    usingLocalFallback: boolean;
    positionMillis?: number;
    durationMillis?: number;
  }> {
    let positionMillis: number | undefined;
    let durationMillis: number | undefined;

    if (this.state.currentSound && this.state.isLoaded) {
      try {
        positionMillis = this.state.currentSound.currentTime * 1000;
        const dur = this.state.currentSound.duration;
        durationMillis = dur > 0 ? dur * 1000 : undefined;
      } catch (error) {
        logger.warn('Failed to get playback status', error as any);
      }
    }

    return {
      isLoaded: this.state.isLoaded,
      isPlaying: this.state.isPlaying,
      trackId: this.state.trackId,
      usingLocalFallback: this.state.usingLocalFallback,
      positionMillis,
      durationMillis,
    };
  }

  /**
   * Check if currently using local fallback
   */
  isUsingLocalFallback(): boolean {
    return this.state.usingLocalFallback;
  }

  /**
   * Get the current track ID
   */
  getCurrentTrackId(): string | null {
    return this.state.trackId;
  }

  /**
   * Clean up audio resources
   */
  async cleanup(): Promise<void> {
    if (this.state.currentSound) {
      try {
        this.state.currentSound.pause();
        this.state.currentSound.remove();
        logger.info(`Cleaned up audio for: ${this.state.trackId}`);
      } catch (error) {
        logger.warn('Audio cleanup failed', error as any);
      }
    }

    this.state = {
      currentSound: null,
      isLoaded: false,
      isPlaying: false,
      trackId: null,
      usingLocalFallback: false,
    };
  }

  /**
   * Test connectivity to the streaming service
   */
  async testConnectivity(trackId: string): Promise<{
    success: boolean;
    statusCode: number;
    eTag?: string;
    contentLength?: number;
    url: string;
  }> {
    const filename = FILENAME_MAP[trackId] || `${trackId}.m4a`;
    const testUrl = `${this.audioBaseUrl}/${filename}`;
    
    try {
      // HEAD request to test file availability and get headers
      const response = await fetch(testUrl, { 
        method: 'HEAD',
        timeout: 5000 
      } as any);
      
      const statusCode = response.status;
      const eTag = response.headers.get('etag');
      const contentLength = response.headers.get('content-length');
      const isAvailable = response.ok;
      
      // Detailed logging
      logger.info(`[${trackId}] HEAD ${testUrl} → ${statusCode} ${isAvailable ? '✅' : '❌'} (${Platform.OS})`);
      if (eTag) logger.info(`[${trackId}] ETag: ${eTag}`);
      if (contentLength) logger.info(`[${trackId}] Content-Length: ${contentLength} bytes`);
      
      return {
        success: isAvailable,
        statusCode,
        eTag: eTag || undefined,
        contentLength: contentLength ? parseInt(contentLength, 10) : undefined,
        url: testUrl
      };
    } catch (error) {
      logger.warn(`[${trackId}] HEAD request failed: ${error}`);
      return {
        success: false,
        statusCode: 0,
        url: testUrl
      };
    }
  }

  /**
   * Test seeking performance on long files
   * Verifies HTTP Range support works immediately without full download
   */
  async testSeeking(trackId?: string): Promise<{ success: boolean; seekTimes: number[]; avgSeekTime: number }> {
    const testTrackId = trackId || 'night-rain'; // Long track for Range seek test
    const track = { id: testTrackId, title: 'Test Track', minutes: 95, streamUrl: '', localAsset: null };
    
    try {
      logger.info(`[SEEK_TEST] Testing seeking on ${testTrackId}...`);
      
      // Load track for seeking test
      await this.loadTrack(track);
      
      // Test seeks at different positions
      const seekPositions = [30000, 90000, 300000, 600000]; // 30s, 1.5m, 5m, 10m
      const seekTimes: number[] = [];
      
      for (const position of seekPositions) {
        const startTime = Date.now();
        await this.seekTo(position);
        const seekTime = Date.now() - startTime;
        seekTimes.push(seekTime);
        
        logger.info(`[SEEK_TEST] Seek to ${position / 1000}s: ${seekTime}ms`);
      }
      
      const avgSeekTime = seekTimes.reduce((a, b) => a + b, 0) / seekTimes.length;
      
      // Cleanup
      await this.cleanup();
      
      return {
        success: true,
        seekTimes,
        avgSeekTime
      };
      
    } catch (error) {
      logger.error(`[SEEK_TEST] Failed:`, error as any);
      await this.cleanup();
      return {
        success: false,
        seekTimes: [],
        avgSeekTime: 0
      };
    }
  }
}

// Create singleton instance (base URL from constants/backgroundAudio.ts)
export const meditationStreaming = new MeditationStreamingService(AUDIO_BASE_URL);
