import { AppState, type AppStateStatus } from 'react-native';
import { createAudioPlayer } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import { logger } from '@/utils/logger';
import { ensureAudioMode } from '@/utils/audioMode';

// Audio track configurations
export const AUDIO_TRACKS = {
  rain: {
    name: 'Rain',
    description: 'Gentle rain sounds for calm and relaxation',
    source: require('@/assets/audio/breathing/Rain.m4a')
  },
  ambient: {
    name: 'Ambient',
    description: 'Soothing ambient sounds for deep relaxation',
    source: require('@/assets/audio/breathing/DarkAmbient.m4a')
  },
  piano: {
    name: 'Piano',
    description: 'Gentle piano music for peaceful moments',
    source: require('@/assets/audio/breathing/Piano.m4a')
  },
  forest: {
    name: 'Forest',
    description: 'Nature sounds from a peaceful forest',
    source: require('@/assets/audio/breathing/Forest.m4a')
  },
  'wind-chimes': {
    name: 'Wind Chimes',
    description: 'Healing sounds of wind chimes',
    source: require('@/assets/audio/breathing/Wind Chimes.m4a')
  },
  birds: {
    name: 'Birds',
    description: 'Cheerful bird sounds for energy and alertness',
    source: require('@/assets/audio/breathing/Birds.m4a')
  }
};

class AudioManager {
  private currentPlayer: AudioPlayer | null = null;
  private isLoaded = false;
  /** True if we paused breathing ambience because the app left the foreground. */
  private resumeAmbientAfterActive = false;
  private appStateSub: ReturnType<typeof AppState.addEventListener> | null = null;

  constructor() {
    this.appStateSub = AppState.addEventListener('change', this.onAppState);
  }

  private onAppState = (next: AppStateStatus) => {
    if (next === 'background' || next === 'inactive') {
      if (this.currentPlayer?.playing) {
        this.resumeAmbientAfterActive = true;
        void this.pauseAudio();
      } else {
        this.resumeAmbientAfterActive = false;
      }
      return;
    }
    if (next === 'active') {
      if (this.resumeAmbientAfterActive) {
        this.resumeAmbientAfterActive = false;
        void this.playAudio();
      }
    }
  };

  async loadAudio(trackName: string): Promise<void> {
    try {
      await ensureAudioMode();

      if (this.currentPlayer) {
        this.currentPlayer.remove();
        this.currentPlayer = null;
      }

      const audioTrack = AUDIO_TRACKS[trackName as keyof typeof AUDIO_TRACKS];
      if (!audioTrack) {
        logger.error('Audio track not found', { trackName });
        this.isLoaded = false;
        return;
      }

      const player = createAudioPlayer(audioTrack.source);
      player.loop = true;
      player.volume = 0.5;

      // Wind chimes: skip first 7 seconds once loaded
      if (trackName === 'wind-chimes') {
        await new Promise<void>((resolve) => {
          if (player.isLoaded) {
            player.seekTo(7).catch(() => {}).finally(resolve);
            return;
          }
          const sub = player.addListener('playbackStatusUpdate', (status) => {
            if (status.isLoaded) {
              sub.remove();
              player.seekTo(7).catch(() => {}).finally(resolve);
            }
          });
          setTimeout(() => resolve(), 3000);
        });
      }

      this.currentPlayer = player;
      this.isLoaded = true;
    } catch (error) {
      logger.error('Error loading audio', error as any);
      this.isLoaded = false;
    }
  }

  async playAudio(): Promise<void> {
    if (this.currentPlayer && this.isLoaded) {
      try {
        this.currentPlayer.play();
      } catch (error) {
        logger.error('Error playing audio', error as any);
      }
    }
  }

  async pauseAudio(): Promise<void> {
    if (this.currentPlayer && this.isLoaded) {
      try {
        this.currentPlayer.pause();
      } catch (error) {
        logger.error('Error pausing audio', error as any);
      }
    }
  }

  async stopAudio(): Promise<void> {
    if (this.currentPlayer && this.isLoaded) {
      try {
        this.currentPlayer.pause();
      } catch (error) {
        logger.error('Error stopping audio', error as any);
      }
    }
  }

  async setVolume(volume: number): Promise<void> {
    if (this.currentPlayer && this.isLoaded) {
      try {
        this.currentPlayer.volume = volume;
      } catch (error) {
        logger.error('Error setting volume', error as any);
      }
    }
  }

  async unloadAudio(): Promise<void> {
    if (this.currentPlayer) {
      try {
        this.currentPlayer.remove();
        this.currentPlayer = null;
        this.isLoaded = false;
      } catch (error) {
        logger.error('Error unloading audio', error as any);
      }
    }
  }

  isAudioLoaded(): boolean {
    return this.isLoaded;
  }
}

export const audioManager = new AudioManager();

// Helper function to get audio track info
export const getAudioTrackInfo = (trackName: string) => {
  return AUDIO_TRACKS[trackName as keyof typeof AUDIO_TRACKS];
};
