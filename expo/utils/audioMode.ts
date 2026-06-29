import { setAudioModeAsync } from 'expo-audio';
import { logger } from '@/utils/logger';

let audioModeReady = false;

export async function initializeAudioMode(): Promise<void> {
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      interruptionModeAndroid: 'duckOthers',
      shouldPlayInBackground: true,
    });
    logger.info('Audio mode initialized successfully');
  } catch (e) {
    logger.warn("[audio] setAudioModeAsync failed, continuing with defaults:", e);
    // Don't throw — we can still try to play audio with platform defaults.
  }
}

export async function ensureAudioMode(): Promise<void> {
  if (audioModeReady) return;
  await initializeAudioMode();
  audioModeReady = true;
}
