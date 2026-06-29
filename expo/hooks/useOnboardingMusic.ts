import { useEffect, useRef, useState, useCallback } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { createAudioPlayer } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import { useStore } from '@/store';
import { logger } from '@/utils/logger';
import { ensureAudioMode } from '@/utils/audioMode';

interface OnboardingMusicState {
  isPlaying: boolean;
  isLoaded: boolean;
  error: string | null;
}

export const useOnboardingMusic = () => {
  // Use stable primitive selectors to avoid returning a new object each render
  const isOnboardingComplete = useStore((state) => state.isOnboardingComplete);
  const hasOnboarded = useStore((state) => state.hasOnboarded);
  const [musicState, setMusicState] = useState<OnboardingMusicState>({
    isPlaying: false,
    isLoaded: false,
    error: null
  });
  
  const soundRef1 = useRef<AudioPlayer | null>(null);
  const soundRef2 = useRef<AudioPlayer | null>(null);
  const isInitialized = useRef(false);
  const isStopped = useRef(false);
  const currentSoundRef = useRef<AudioPlayer | null>(null);
  const nextSoundRef = useRef<AudioPlayer | null>(null);
  const crossfadeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const durationRef = useRef<number>(0);
  const setupNextInstanceRef = useRef<
    ((delayOverrideMs?: number) => Promise<void>) | null
  >(null);
  const stoppedByBackgroundRef = useRef(false);
  const wasPlayingBeforeBackgroundRef = useRef(false);
  const isStartingRef = useRef(false);
  const isPlayingRef = useRef(false);
  const isOnboardingCompleteRef = useRef(isOnboardingComplete);
  const hasOnboardedRef = useRef(hasOnboarded);
  const startMusicRef = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    isOnboardingCompleteRef.current = isOnboardingComplete;
    hasOnboardedRef.current = hasOnboarded;
  }, [isOnboardingComplete, hasOnboarded]);

  useEffect(() => {
    isPlayingRef.current = musicState.isPlaying;
  }, [musicState.isPlaying]);

  const removePlayer = (player: AudioPlayer) => {
    try {
      player.pause();
      player.remove();
    } catch {}
  };

  const isOnboardingDone = () =>
    isOnboardingCompleteRef.current || hasOnboardedRef.current;

  const createSoundInstance = async (): Promise<AudioPlayer> => {
    await ensureAudioMode();
    
    const player = createAudioPlayer(require('@/assets/audio/onboarding-music.aac'));
    player.loop = false;
    player.volume = 0.8;
    
    // Wait for the player to load so we can read its duration
    await new Promise<void>((resolve) => {
      if (player.isLoaded && player.duration > 0) {
        if (durationRef.current === 0) {
          durationRef.current = player.duration * 1000;
        }
        resolve();
        return;
      }
      const sub = player.addListener('playbackStatusUpdate', (status) => {
        if (status.isLoaded) {
          sub.remove();
          if (durationRef.current === 0) {
            durationRef.current = player.duration * 1000;
          }
          resolve();
        }
      });
      // Safety timeout — resolve without duration, crossfade will degrade gracefully
      setTimeout(() => resolve(), 5000);
    });
    
    return player;
  };

  const startCrossfadeLoop = useCallback(async () => {
    try {
      if (isStopped.current || isOnboardingDone()) return;
      
      // Create first sound instance
      const sound1 = await createSoundInstance();
      if (isStopped.current || isOnboardingDone()) {
        removePlayer(sound1);
        isInitialized.current = false;
        return;
      }

      soundRef1.current = sound1;
      currentSoundRef.current = sound1;

      // Start playing the first instance
      sound1.play();
      
      // Set up the crossfade loop
      const setupNextInstance = async (delayOverrideMs?: number) => {
        if (
          !currentSoundRef.current ||
          durationRef.current === 0 ||
          isStopped.current ||
          isOnboardingDone()
        ) {
          return;
        }

        if (nextSoundRef.current) {
          removePlayer(nextSoundRef.current);
          nextSoundRef.current = null;
        }

        const elapsedMs = (currentSoundRef.current.currentTime ?? 0) * 1000;
        const crossfadeStartTime =
          delayOverrideMs !== undefined
            ? delayOverrideMs
            : Math.max(0, durationRef.current - 2000 - elapsedMs);

        const sound2 = await createSoundInstance();
        if (isStopped.current || isOnboardingDone()) {
          removePlayer(sound2);
          return;
        }

        nextSoundRef.current = sound2;

        if (crossfadeTimeoutRef.current) {
          clearTimeout(crossfadeTimeoutRef.current);
          crossfadeTimeoutRef.current = null;
        }

        const timeoutId = setTimeout(async () => {
          try {
            if (
              !currentSoundRef.current ||
              !isInitialized.current ||
              isStopped.current ||
              isOnboardingDone()
            ) {
              return;
            }
            sound2.play();
            
            // Fade out current sound over 2 seconds
            const fadeOutDuration = 2000;
            const fadeSteps = 20;
            const fadeInterval = fadeOutDuration / fadeSteps;
            
            for (let i = 0; i <= fadeSteps; i++) {
              setTimeout(() => {
                if (currentSoundRef.current && !isStopped.current) {
                  const volume = 0.8 * (1 - i / fadeSteps);
                  currentSoundRef.current.volume = volume;
                }
              }, i * fadeInterval);
            }
            
            // Stop and remove the old instance after fade
            setTimeout(() => {
              if (currentSoundRef.current && !isStopped.current) {
                currentSoundRef.current.pause();
                currentSoundRef.current.remove();
              }
              
              // Swap references
              currentSoundRef.current = nextSoundRef.current;
              nextSoundRef.current = null;
              
              // Set up the next crossfade
              if (isInitialized.current && !isStopped.current && !isOnboardingDone()) {
                setupNextInstance();
              }
            }, fadeOutDuration);
            
          } catch (error) {
            logger.error('Error in crossfade', error as any);
          }
        }, crossfadeStartTime);
        crossfadeTimeoutRef.current = timeoutId as unknown as NodeJS.Timeout;
      };

      setupNextInstanceRef.current = setupNextInstance;

      // Start the crossfade loop
      setupNextInstance();
      
      setMusicState(prev => ({
        ...prev,
        isPlaying: true,
        isLoaded: true
      }));
      
      logger.info('Crossfade music loop started successfully');
      
    } catch (error) {
      logger.error('Error starting crossfade loop', error as any);
      setMusicState(prev => ({
        ...prev,
        error: `Failed to load music: ${error instanceof Error ? error.message : 'Unknown error'}`
      }));
      isInitialized.current = false;
    }
  }, []);

  const startMusic = useCallback(async () => {
    if (isOnboardingDone()) return;
    if (isInitialized.current) return;
    if (isStartingRef.current) return;

    isStartingRef.current = true;
    try {
      isStopped.current = false;
      isInitialized.current = true;
      setMusicState(prev => ({ ...prev, error: null }));

      logger.info('Loading onboarding music with crossfade...');
      await startCrossfadeLoop();
    } catch (error) {
      logger.error('Error loading onboarding music', error as any);
      setMusicState(prev => ({
        ...prev,
        error: `Failed to load music: ${error instanceof Error ? error.message : 'Unknown error'}`
      }));
      isInitialized.current = false;
    } finally {
      isStartingRef.current = false;
    }
  }, [startCrossfadeLoop]);

  startMusicRef.current = startMusic;

  // Load and play music during onboarding
  useEffect(() => {
    if (isOnboardingComplete || hasOnboarded || isInitialized.current) return;
    void startMusic();
  }, [isOnboardingComplete, hasOnboarded, startMusic]);

  // Stop music when onboarding finishes (normal completion, dev skip, or any path that sets these flags)
  useEffect(() => {
    const done = isOnboardingComplete || hasOnboarded;
    if (!done || isStopped.current) return;
    logger.info('🎵 [MUSIC DEBUG] Onboarding finished - stopping music');
    isStopped.current = true;
    stopMusicSync();
  }, [isOnboardingComplete, hasOnboarded]);

  const stopMusicSync = () => {
    try {
      logger.info('🎵 [MUSIC DEBUG] stopMusicSync() called', {
        isInitialized: isInitialized.current,
        isStopped: isStopped.current,
      });

      // Clear any pending crossfade timeouts
      if (crossfadeTimeoutRef.current) {
        logger.info('🎵 [MUSIC DEBUG] Clearing crossfade timeout');
        clearTimeout(crossfadeTimeoutRef.current);
        crossfadeTimeoutRef.current = null;
      }

      const stopPlayer = (player: AudioPlayer | null, name: string) => {
        if (!player) return;
        try {
          logger.info(`🎵 [MUSIC DEBUG] Stopping ${name} player`);
          player.pause();
          player.remove();
        } catch (error) {
          logger.info(`🎵 [MUSIC DEBUG] ${name} cleanup error:`, error);
        }
      };

      // Crossfade loop keeps active players on currentSoundRef / nextSoundRef — clear those first
      stopPlayer(nextSoundRef.current, 'nextSoundRef');
      nextSoundRef.current = null;
      stopPlayer(currentSoundRef.current, 'currentSoundRef');
      currentSoundRef.current = null;

      const stopInstance = (soundRef: React.MutableRefObject<AudioPlayer | null>, name: string) => {
        if (soundRef.current) {
          try {
            logger.info(`🎵 [MUSIC DEBUG] Stopping ${name} sound instance`);
            soundRef.current.pause();
            soundRef.current.remove();
            logger.info(`🎵 [MUSIC DEBUG] ${name} stopped and removed`);
          } catch (error) {
            logger.info(`🎵 [MUSIC DEBUG] ${name} cleanup error:`, error);
          }
          soundRef.current = null;
        } else {
          logger.info(`🎵 [MUSIC DEBUG] ${name} sound ref was null`);
        }
      };

      stopInstance(soundRef1, 'sound1');
      stopInstance(soundRef2, 'sound2');

      logger.info('🎵 [MUSIC DEBUG] Resetting all sound references');
      setupNextInstanceRef.current = null;
      isInitialized.current = false;
      
      logger.info('🎵 [MUSIC DEBUG] Onboarding music stopped successfully');
    } catch (error) {
      logger.error('🎵 [MUSIC DEBUG] Error stopping onboarding music', error as any);
    }
  };

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next: AppStateStatus) => {
      if (next === 'background' || next === 'inactive') {
        if (!isInitialized.current || isStopped.current) return;

        wasPlayingBeforeBackgroundRef.current = isPlayingRef.current;
        stoppedByBackgroundRef.current = true;
        isStopped.current = true;
        stopMusicSync();
        setMusicState((prev) => ({ ...prev, isPlaying: false }));
        return;
      }

      if (next === 'active') {
        if (!stoppedByBackgroundRef.current) return;
        stoppedByBackgroundRef.current = false;

        if (isOnboardingDone()) return;
        if (!wasPlayingBeforeBackgroundRef.current) return;
        wasPlayingBeforeBackgroundRef.current = false;

        void startMusicRef.current?.();
      }
    });
    return () => sub.remove();
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      isStopped.current = true;
      stoppedByBackgroundRef.current = false;
      wasPlayingBeforeBackgroundRef.current = false;
      isStartingRef.current = false;
      setupNextInstanceRef.current = null;
      if (crossfadeTimeoutRef.current) {
        clearTimeout(crossfadeTimeoutRef.current);
      }
      if (nextSoundRef.current) {
        try { nextSoundRef.current.pause(); nextSoundRef.current.remove(); } catch {}
        nextSoundRef.current = null;
      }
      if (currentSoundRef.current) {
        try { currentSoundRef.current.pause(); currentSoundRef.current.remove(); } catch {}
        currentSoundRef.current = null;
      }
      if (soundRef1.current) {
        try { soundRef1.current.pause(); soundRef1.current.remove(); } catch {}
      }
      if (soundRef2.current) {
        try { soundRef2.current.pause(); soundRef2.current.remove(); } catch {}
      }
    };
  }, []);

  return {
    ...musicState,
    stopMusic: stopMusicSync,
  };
};
