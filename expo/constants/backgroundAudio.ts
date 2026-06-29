import { buildAudioUrl } from '@/utils/streamingAudio';

// Production CDN for meditation audio (override via EXPO_PUBLIC_AUDIO_BASE_URL if needed)
export const AUDIO_CDN_URL = 'https://audio.healhiveapp.com';
export const AUDIO_BASE_URL = process.env.EXPO_PUBLIC_AUDIO_BASE_URL || AUDIO_CDN_URL;

// Track configuration for streaming with local fallback
export type TrackItem = {
  id: string;
  title: string;
  minutes: number;
  version?: number; // Track version for cache invalidation
  streamUrl?: string; // Generated from base URL + id
  localAsset?: any; // Fallback asset for full sessions when remote fails
  /** Short bundled clip for instant picker preview; falls back to localAsset */
  previewAsset?: any;
  /** Full sessions stream from R2; localAsset stays for offline fallback */
  preferRemoteForSession?: boolean;
};

// Meditation tracks with streaming URLs and local fallbacks
// These tracks follow the pattern: <slug>_v<version>_<minutes>m.m4a
export const TRACKS: TrackItem[] = [
  { 
    id: 'forest-sounds',  
    title: 'Forest Sounds',  
    minutes: 10,
    version: 2,
    localAsset: require('@/assets/audio/breathing/Forest.m4a'),
    preferRemoteForSession: true,
  },
  {
    id: 'dark-ambient',
    title: 'Dark Ambient',
    minutes: 5,
    version: 1,
    localAsset: require('@/assets/audio/breathing/DarkAmbient.m4a')
  },
  { 
    id: 'night-rain',     
    title: 'Night Rain',     
    minutes: 95,
    version: 1,
    localAsset: require('@/assets/audio/breathing/Rain.m4a'),
    previewAsset: require('@/assets/audio/breathing/night-rain_preview_v1.m4a'),
    preferRemoteForSession: true,
  },
];

// Helper to convert TrackItem to StreamingTrack format
// Note: Actual filenames are mapped in MeditationStreamingService
export const getStreamingTrack = (track: TrackItem) => ({
  id: track.id,
  title: track.title,
  minutes: track.minutes,
  streamUrl: `${AUDIO_BASE_URL}/${track.id}`, // Service will map to actual filename
  localAsset: track.localAsset,
});

/**
 * Get direct CDN URL for a track (bypasses worker)
 * Uses the standard pattern: https://audio.healhiveapp.com/<slug>_v<version>_<minutes>m.m4a
 */
export const getDirectCDNUrl = (track: TrackItem): string => {
  const version = track.version || 1;
  return buildAudioUrl(track.id, version, track.minutes, AUDIO_CDN_URL);
};

/**
 * Get track by ID
 */
export const getTrackById = (trackId: string): TrackItem | undefined => {
  return TRACKS.find(t => t.id === trackId);
};

export const prefersRemoteForSession = (trackId: string): boolean => {
  return getTrackById(trackId)?.preferRemoteForSession === true;
};

/**
 * Get tracks that should be cached (short duration)
 */
export const getCacheableTracks = (): TrackItem[] => {
  const MAX_CACHE_MINUTES = 5;
  return TRACKS.filter(t => t.minutes < MAX_CACHE_MINUTES);
};

/**
 * Get tracks that should always stream (long duration)
 */
export const getStreamingOnlyTracks = (): TrackItem[] => {
  const MAX_CACHE_MINUTES = 5;
  return TRACKS.filter(t => t.minutes >= MAX_CACHE_MINUTES);
};

export const SESSION_LENGTHS_MIN = [3, 5, 10, 15, 20, 30, 45, 60] as const;

