/**
 * Audio Manifest Loader
 * 
 * Fetches and caches the audio track manifest from CDN
 * This allows for dynamic track updates without app releases
 */

import { logger } from '@/utils/logger';
import { isValidHealHiveAudioUrl, parseAudioUrl } from './streamingAudio';

export interface ManifestTrack {
  id: string;
  url: string;
  label: string;
  minutes?: number;
  version?: number;
}

export interface AudioManifest {
  version: number;
  tracks: ManifestTrack[];
  lastUpdated?: string;
}

const MANIFEST_URL = 'https://cdn.healhiveapp.com/audio/relax.v1.json';
const MANIFEST_CACHE_KEY = 'audio_manifest_v1';
const MANIFEST_CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

let cachedManifest: AudioManifest | null = null;
let lastFetchTime: number = 0;

/**
 * Fetches the audio manifest from CDN with caching
 */
export async function fetchAudioManifest(
  forceRefresh: boolean = false
): Promise<AudioManifest | null> {
  const now = Date.now();
  
  // Return cached manifest if fresh
  if (
    !forceRefresh &&
    cachedManifest &&
    (now - lastFetchTime) < MANIFEST_CACHE_TTL
  ) {
    logger.info('[manifest] Using cached manifest');
    return cachedManifest;
  }

  try {
    logger.info('[manifest] Fetching from CDN:', MANIFEST_URL);
    
    const response = await fetch(MANIFEST_URL, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
      // @ts-ignore - cache control for fetch
      cache: 'no-cache',
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const manifest: AudioManifest = await response.json();
    
    // Validate manifest structure
    if (!manifest.tracks || !Array.isArray(manifest.tracks)) {
      throw new Error('Invalid manifest format: missing tracks array');
    }

    // Enrich tracks with parsed metadata
    manifest.tracks = manifest.tracks.map(track => {
      const parsed = parseAudioUrl(track.url);
      return {
        ...track,
        minutes: parsed.minutes || track.minutes,
        version: parsed.version || track.version,
      };
    });

    // Cache the manifest
    cachedManifest = manifest;
    lastFetchTime = now;
    
    logger.info(`[manifest] Successfully fetched ${manifest.tracks.length} tracks (v${manifest.version})`);
    
    // Optionally persist to AsyncStorage for offline use
    try {
      const AsyncStorage = await import('@react-native-async-storage/async-storage').then(m => m.default);
      await AsyncStorage.setItem(MANIFEST_CACHE_KEY, JSON.stringify({
        manifest,
        fetchTime: now,
      }));
    } catch (storageError) {
      logger.warn('[manifest] Failed to persist to storage:', storageError);
    }

    return manifest;
    
  } catch (error) {
    logger.error('[manifest] Failed to fetch manifest:', error as any);
    
    // Try to load from persistent storage as fallback
    try {
      const AsyncStorage = await import('@react-native-async-storage/async-storage').then(m => m.default);
      const cached = await AsyncStorage.getItem(MANIFEST_CACHE_KEY);
      if (cached) {
        const { manifest } = JSON.parse(cached);
        logger.info('[manifest] Using persistent cached manifest as fallback');
        cachedManifest = manifest;
        return manifest;
      }
    } catch (storageError) {
      logger.warn('[manifest] No persistent cache available:', storageError);
    }

    return null;
  }
}

/**
 * Gets a specific track from the manifest by ID
 */
export async function getTrackFromManifest(trackId: string): Promise<ManifestTrack | null> {
  const manifest = await fetchAudioManifest();
  if (!manifest) return null;
  
  return manifest.tracks.find(t => t.id === trackId) || null;
}

/**
 * Validates all tracks in the manifest
 */
export async function validateManifestTracks(): Promise<{
  total: number;
  valid: number;
  invalid: string[];
}> {
  const manifest = await fetchAudioManifest();
  if (!manifest) {
    return { total: 0, valid: 0, invalid: [] };
  }

  let valid = 0;
  const invalid: string[] = [];

  for (const track of manifest.tracks) {
    if (isValidHealHiveAudioUrl(track.url)) {
      valid++;
    } else {
      invalid.push(track.id);
      logger.warn(`[manifest] Invalid URL for track ${track.id}: ${track.url}`);
    }
  }

  logger.info(`[manifest] Validation: ${valid}/${manifest.tracks.length} tracks valid`);

  return {
    total: manifest.tracks.length,
    valid,
    invalid,
  };
}

/**
 * Clears the manifest cache
 */
export async function clearManifestCache(): Promise<void> {
  cachedManifest = null;
  lastFetchTime = 0;
  
  try {
    const AsyncStorage = await import('@react-native-async-storage/async-storage').then(m => m.default);
    await AsyncStorage.removeItem(MANIFEST_CACHE_KEY);
    logger.info('[manifest] Cache cleared');
  } catch (error) {
    logger.warn('[manifest] Failed to clear persistent cache:', error);
  }
}

/**
 * Gets the cached manifest without fetching
 */
export function getCachedManifest(): AudioManifest | null {
  return cachedManifest;
}

/**
 * Checks if a newer version of a track is available
 */
export async function checkForTrackUpdate(
  trackId: string,
  currentVersion: number
): Promise<{ hasUpdate: boolean; newVersion?: number; newUrl?: string }> {
  const track = await getTrackFromManifest(trackId);
  
  if (!track || !track.version) {
    return { hasUpdate: false };
  }

  if (track.version > currentVersion) {
    logger.info(`[manifest] Update available for ${trackId}: v${currentVersion} → v${track.version}`);
    return {
      hasUpdate: true,
      newVersion: track.version,
      newUrl: track.url,
    };
  }

  return { hasUpdate: false };
}

