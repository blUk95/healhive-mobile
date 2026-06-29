import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Animated, ScrollView, TextInput, AppState } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS } from '@/constants/colors';
import { TRACKS, SESSION_LENGTHS_MIN, getStreamingTrack, prefersRemoteForSession } from '@/constants/backgroundAudio';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import { Pause, Play, RefreshCw, VolumeX, Square, X } from 'lucide-react-native';
import { logger } from '@/utils/logger';
import { meditationStreaming, SessionConfig } from '@/utils/meditationStreamingService';
import { useAnalytics } from '@/utils/analytics';
import { ANALYTICS_EVENTS } from '@/utils/analyticsEvents';

// Icon mapping for different track types
const getTrackIcon = (trackId: string) => {
  switch (trackId) {
    case 'no-sound': return 'no-sound'; // Special case for VolumeX icon
    case 'forest-sounds': return '🌳';
    case 'night-rain': return '🌧️';
    case 'dark-ambient': return '🌙';
    default: return '🌊';
  }
};

// Background colors for different track types  
const getTrackBackgroundColor = (trackId: string) => {
  switch (trackId) {
    case 'no-sound': return '#8FCCFF';
    case 'forest-sounds': return '#8FCC8F';
    case 'dark-ambient': return '#2F3A64';
    case 'night-rain': return '#A8A8A8';
    default: return '#8FCCFF';
  }
};

// Accent colors for selected elements
const getTrackAccentColor = (trackId: string) => {
  switch (trackId) {
    case 'no-sound': return '#4A8BB8';
    case 'forest-sounds': return '#4A7C59';
    case 'dark-ambient': return '#232B4F';
    case 'night-rain': return '#6B6B6B';
    default: return '#4A8BB8';
  }
};

// Convert hex color to RGB values for smooth interpolation
const hexToRgb = (hex: string) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : { r: 160, g: 82, b: 45 };
};

const SETTLING_BREATH_PHASE_MS = 2500;
const SETTLING_TO_SESSION_FADE_MS = 400;
type SettlingBreathPhase = 'inhale' | 'exhale' | 'hold';

export default function MeditationScreen() {
  const { trackId, minutes, source } = useLocalSearchParams<{
    trackId?: string;
    minutes?: string;
    source?: 'calm_kit_featured' | 'calm_kit_practice';
  }>();
  const [selectedTrackId, setSelectedTrackId] = useState(TRACKS[0].id);
  const [selectedMinutes, setSelectedMinutes] = useState<number>(5);
  const [isPlaying, setIsPlaying] = useState(false);
  const [countdownMs, setCountdownMs] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [customMinutesInput, setCustomMinutesInput] = useState<string>('');
  const [customError, setCustomError] = useState<string | null>(null);
  const [selectionSource, setSelectionSource] = useState<'preset' | 'custom'>('preset');
  const [streamingStatus, setStreamingStatus] = useState<'idle' | 'loading' | 'ready' | 'playing'>('idle');
  const [settlingBreathLabel, setSettlingBreathLabel] = useState<SettlingBreathPhase | null>(null);
  const { capture } = useAnalytics();

  useEffect(() => {
    if (trackId) {
      const match = TRACKS.find(t => t.id === trackId);
      if (match) setSelectedTrackId(trackId);
    }
    if (minutes) {
      const parsed = parseInt(minutes, 10);
      if (SESSION_LENGTHS_MIN.includes(parsed)) setSelectedMinutes(parsed);
    }
  }, [trackId, minutes, source]);
  
  const intervalRef = useRef<number | null>(null);
  const bellSoundRef = useRef<AudioPlayer | null>(null);
  const completionHandledRef = useRef(false);
  const currentTrackRef = useRef<string | null>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const colorAnim = useRef(new Animated.Value(0)).current;
  const backgroundAnim = useRef(new Animated.Value(0)).current;
  const previousColorRef = useRef(getTrackAccentColor(TRACKS[0].id));
  const previousBackgroundRef = useRef(getTrackBackgroundColor(TRACKS[0].id));
  const preloadedTracksRef = useRef<Map<string, AudioPlayer>>(new Map());
  const isPreviewPlayingRef = useRef(false);
  const previewTrackIdRef = useRef<string | null>(null);
  const previewRequestIdRef = useRef(0);
  const previewStartupInProgressRef = useRef(false);
  const appStateRef = useRef(AppState.currentState);
  const sessionAudioActiveRef = useRef(false);
  const countdownMsRef = useRef(countdownMs);
  const streamingStatusRef = useRef(streamingStatus);
  countdownMsRef.current = countdownMs;
  streamingStatusRef.current = streamingStatus;
  const startRequestIdRef = useRef(0);
  const settlingPulseAnim = useRef(new Animated.Value(0)).current;
  const sessionCrossfadeAnim = useRef(new Animated.Value(0)).current;
  const PRESET_LENGTHS = [1, 5, 20, 60] as const;

  const isSettling =
    countdownMs === 0 &&
    streamingStatus === 'loading' &&
    selectedTrackId !== 'no-sound';

  const settlingScale = settlingPulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.88, 1.12],
  });
  const settlingOpacity = settlingPulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.6, 1],
  });
  const timerSessionOpacity = sessionCrossfadeAnim;
  const settlingOverlayOpacity = sessionCrossfadeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });

  // Calculate progress for the progress bar
  const progress = useMemo(() => {
    if (countdownMs === 0) return 0;
    const totalMs = selectedMinutes * 60 * 1000;
    const elapsed = totalMs - countdownMs;
    return Math.min(elapsed / totalMs, 1);
  }, [countdownMs, selectedMinutes]);

  // Update progress animation when progress changes
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 100,
      useNativeDriver: false,
    }).start();
  }, [progress]);

  // Animate color transition when track selection changes
  useEffect(() => {
    colorAnim.setValue(0);
    backgroundAnim.setValue(0);
    
    Animated.parallel([
      Animated.timing(colorAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: false,
      }),
      Animated.timing(backgroundAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: false,
      })
    ]).start(() => {
      previousColorRef.current = getTrackAccentColor(selectedTrackId);
      previousBackgroundRef.current = getTrackBackgroundColor(selectedTrackId);
    });
  }, [selectedTrackId, colorAnim, backgroundAnim]);

  const isSessionActive = useCallback(() => {
    return (
      sessionAudioActiveRef.current ||
      countdownMsRef.current > 0 ||
      streamingStatusRef.current === 'loading' ||
      streamingStatusRef.current === 'playing'
    );
  }, []);

  const endSessionAudio = useCallback(() => {
    sessionAudioActiveRef.current = false;
  }, []);

  const isPreviewRequestCurrent = useCallback((requestId: number) => {
    return requestId === previewRequestIdRef.current && appStateRef.current === 'active';
  }, []);

  const stopPreviewPlayback = useCallback(async () => {
    if (isSessionActive()) return;

    previewRequestIdRef.current += 1;
    const hadPreview =
      isPreviewPlayingRef.current ||
      previewStartupInProgressRef.current ||
      previewTrackIdRef.current !== null;
    const previewTrackId = previewTrackIdRef.current;

    isPreviewPlayingRef.current = false;
    previewTrackIdRef.current = null;
    previewStartupInProgressRef.current = false;

    if (previewTrackId) {
      const player = preloadedTracksRef.current.get(previewTrackId);
      if (player) {
        try {
          player.pause();
        } catch {}
      }
    }

    if (!hadPreview) return;

    await meditationStreaming.stop().catch(() => {});
    currentTrackRef.current = null;
    setStreamingStatus('idle');
  }, [isSessionActive]);

  const pauseAllPreloadedSounds = useCallback((exceptTrackId?: string) => {
    for (const [trackId, player] of preloadedTracksRef.current) {
      if (exceptTrackId && trackId === exceptTrackId) continue;
      try {
        player.pause();
      } catch {}
    }
  }, []);

  const disposeAllPreloadedSounds = useCallback(async () => {
    for (const [trackId, player] of preloadedTracksRef.current) {
      try {
        player.pause();
        player.remove();
        logger.info(`Stopped and removed preloaded sound: ${trackId}`);
      } catch (error) {
        logger.warn(`Failed to stop/remove preloaded sound ${trackId}:`, error as any);
      }
    }
    preloadedTracksRef.current.clear();
  }, []);

  // Handle screen focus/blur for preview cleanup only
  useFocusEffect(
    useCallback(() => {
      return () => {
        if (isSessionActive()) return;
        stopPreviewPlayback().catch(() => {});
      };
    }, [isSessionActive, stopPreviewPlayback])
  );

  // Stop picker preview when app backgrounds/locks; full sessions keep playing
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      appStateRef.current = state;
      if (state === 'active') return;
      stopPreviewPlayback().catch(() => {});
    });
    return () => sub.remove();
  }, [stopPreviewPlayback]);

  // Initialize audio mode once on screen mount and preload ALL tracks
  useEffect(() => {
    let mounted = true;
    
    // Preload all tracks in the background for instant playback
    const preloadAllTracks = async () => {
      const t0 = Date.now();
      logger.info(`[preload] Starting to preload ${TRACKS.length} tracks...`);
      
      // Initialize audio mode first
      try {
        await setAudioModeAsync({
          playsInSilentMode: true,
          shouldPlayInBackground: true,
          interruptionModeAndroid: 'duckOthers',
        });
      } catch (error) {
        logger.warn('[preload] Audio mode initialization failed:', error as any);
      }
      
      // Preload each track (prioritize local assets for speed)
      for (const track of TRACKS) {
        if (!mounted) break;
        
        try {
          const previewSource = track.previewAsset ?? track.localAsset;

          // Prefer local asset if available for instant loading
          if (previewSource) {
            const trackStartTime = Date.now();
            const player = createAudioPlayer(previewSource);
            player.loop = true;
            player.volume = 1.0;
            preloadedTracksRef.current.set(track.id, player);
            const loadTime = Date.now() - trackStartTime;
            logger.info(`[preload] ✅ ${track.id} (local) ready in ${loadTime}ms`);
          } else {
            // For tracks without local assets, preload from streaming
            // We'll do this in the background without blocking
            logger.info(`[preload] ⏭️ ${track.id} (streaming-only) will load on-demand`);
          }
        } catch (error) {
          logger.warn(`[preload] Failed to preload ${track.id}:`, error as any);
        }
      }
      
      const totalTime = Date.now() - t0;
      logger.info(`[preload] 🎵 Preloaded ${preloadedTracksRef.current.size}/${TRACKS.length} tracks in ${totalTime}ms`);
      
      // Set first track as ready if available
      const firstTrack = TRACKS[0];
      if (mounted && preloadedTracksRef.current.has(firstTrack.id)) {
        currentTrackRef.current = firstTrack.id;
        setStreamingStatus('ready');
      }
    };

    // Fire immediately
    preloadAllTracks();
    
    return () => { 
      mounted = false;
      startRequestIdRef.current += 1;
      sessionAudioActiveRef.current = false;
      settlingPulseAnim.stopAnimation();
      clearTimer();
      preloadedTracksRef.current.forEach((player) => {
        try { player.remove(); } catch {}
      });
      preloadedTracksRef.current.clear();
      meditationStreaming.cleanup().catch(() => {});
    };
  }, [settlingPulseAnim]); // Run once on mount

  const selectedTrack = useMemo(() => TRACKS.find(t => t.id === selectedTrackId) || null, [selectedTrackId]);

  // Get animated background color for smooth transitions
  const getAnimatedBackgroundColor = useCallback(() => {
    const currentColor = getTrackAccentColor(selectedTrackId);
    const previousColor = previousColorRef.current;
    
    const currentRgb = hexToRgb(currentColor);
    const previousRgb = hexToRgb(previousColor);
    
    return colorAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [
        `rgba(${previousRgb.r}, ${previousRgb.g}, ${previousRgb.b}, 1)`,
        `rgba(${currentRgb.r}, ${currentRgb.g}, ${currentRgb.b}, 1)`
      ],
    });
  }, [selectedTrackId, colorAnim]);

  // Get animated screen background color for smooth transitions
  const getAnimatedScreenBackgroundColor = useCallback(() => {
    const currentBackground = getTrackBackgroundColor(selectedTrackId);
    const previousBackground = previousBackgroundRef.current;
    
    const currentRgb = hexToRgb(currentBackground);
    const previousRgb = hexToRgb(previousBackground);
    
    return backgroundAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [
        `rgba(${previousRgb.r}, ${previousRgb.g}, ${previousRgb.b}, 1)`,
        `rgba(${currentRgb.r}, ${currentRgb.g}, ${currentRgb.b}, 1)`
      ],
    });
  }, [selectedTrackId, backgroundAnim]);


  // Preview track audio with instant playback from preloaded cache
  const previewTrack = useCallback(async (trackId: string) => {
    // Don't preview during active session or for no-sound
    if (countdownMs > 0 || streamingStatus === 'playing' || streamingStatus === 'loading' || trackId === 'no-sound') {
      return;
    }

    const requestId = ++previewRequestIdRef.current;
    previewStartupInProgressRef.current = true;
    previewTrackIdRef.current = trackId;
    const t0 = Date.now();

    try {
      if (!isPreviewRequestCurrent(requestId)) return;

      // Stop other preview audio without clearing the preloaded cache
      pauseAllPreloadedSounds();
      await meditationStreaming.stop();
      if (!isPreviewRequestCurrent(requestId)) return;

      isPreviewPlayingRef.current = false;

      let preloadedSound = preloadedTracksRef.current.get(trackId);

      if (!preloadedSound) {
        const track = TRACKS.find(t => t.id === trackId);
        if (!track) throw new Error('Track not found');

        const previewSource = track.previewAsset ?? track.localAsset;
        if (previewSource) {
          preloadedSound = createAudioPlayer(previewSource);
          preloadedSound.loop = true;
          preloadedSound.volume = 1.0;
          preloadedTracksRef.current.set(trackId, preloadedSound);
          logger.info(`[preview] Loaded preview source on-demand: ${trackId}`);
        }
      }

      if (!isPreviewRequestCurrent(requestId)) return;

      if (preloadedSound) {
        preloadedSound.volume = 0.5;
        await preloadedSound.seekTo(0);
        if (!isPreviewRequestCurrent(requestId)) return;

        preloadedSound.play();
        previewStartupInProgressRef.current = false;
        isPreviewPlayingRef.current = true;
        previewTrackIdRef.current = trackId;
        currentTrackRef.current = trackId;
        setStreamingStatus('ready');

        const previewTime = Date.now() - t0;
        logger.info(`[perf] ⚡ INSTANT preview from cache: ${trackId} in ${previewTime}ms`);
      } else {
        logger.info(`[preview] Loading streaming track on-demand: ${trackId}`);
        const track = TRACKS.find(t => t.id === trackId);
        if (!track) throw new Error('Track not found');

        await meditationStreaming.loadAndPlay(getStreamingTrack(track), 0.5);
        if (!isPreviewRequestCurrent(requestId)) {
          await meditationStreaming.stop().catch(() => {});
          return;
        }

        previewStartupInProgressRef.current = false;
        isPreviewPlayingRef.current = true;
        previewTrackIdRef.current = trackId;
        currentTrackRef.current = trackId;
        setStreamingStatus('ready');

        const totalTime = Date.now() - t0;
        logger.info(`[perf] Preview load+play took ${totalTime}ms for ${trackId}`);
      }
    } catch (error) {
      logger.error(`Preview failed for ${trackId}:`, error as any);
      isPreviewPlayingRef.current = false;
      previewTrackIdRef.current = null;
      if (requestId === previewRequestIdRef.current) {
        setError(`Failed to preview ${TRACKS.find(t => t.id === trackId)?.title || trackId}`);
      }
    } finally {
      if (requestId === previewRequestIdRef.current) {
        previewStartupInProgressRef.current = false;
      }
    }
  }, [countdownMs, streamingStatus, pauseAllPreloadedSounds, isPreviewRequestCurrent]);

  const clearTimer = () => {
    if (intervalRef.current) {
      clearTimeout(intervalRef.current);
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  // End-of-session gong only (meditation screen has no start gong)
  const playGongSound = useCallback(async () => {
    try {
      if (!bellSoundRef.current) {
        const player = createAudioPlayer(require('../assets/audio/gong_sound.aac'));
        player.loop = false;
        player.volume = 1.0;
        bellSoundRef.current = player;
      }
      await bellSoundRef.current.seekTo(0);
      bellSoundRef.current.play();
      logger.info('Gong sound played');
    } catch (e) {
      logger.warn('Gong sound failed to play', e as any);
    }
  }, []);

  const playCompletionDingSound = useCallback(async () => {
    try {
      const player = createAudioPlayer(require('@/assets/audio/effects/completion-ding.m4a'));
      player.play();
      const sub = player.addListener('playbackStatusUpdate', (status) => {
        if (status.didJustFinish) {
          sub.remove();
          player.remove();
        }
      });
    } catch (error) {
      logger.warn('Error playing completion ding sound:', error as any);
    }
  }, []);

  const onTick = useCallback(() => {
    setCountdownMs(prev => {
      const next = Math.max(0, prev - 1000);
      if (next === 0) {
        clearTimer();
        // Stop streaming audio
        meditationStreaming.stop().then(() => {
          setStreamingStatus('idle');
          currentTrackRef.current = null;
        }).catch(() => {});
        
        // Play completion sounds
        try { playGongSound(); } catch {}
        try { playCompletionDingSound(); } catch {}
        setIsPlaying(false);
        
        // Show completion prompt once
        if (!completionHandledRef.current) {
          completionHandledRef.current = true;
          Alert.alert(
            'Nice work! 🎉',
            'Take 5 seconds to note your mood.',
            [
              { text: 'Later', style: 'cancel' },
              { text: 'Capture how you feel', onPress: () => router.push('/(tabs)/mood') }
            ]
          );
        }
      }
      return next;
    });
  }, [playGongSound, playCompletionDingSound]);

  // Handle session completion
  const handleSessionComplete = useCallback(() => {
    logger.info('[session] Meditation session completed');
    
    // Stop all audio
    disposeAllPreloadedSounds().catch(() => {});
    meditationStreaming.stop().catch(() => {});
    
    // Play completion sounds
    try { playGongSound(); } catch {}
    try { playCompletionDingSound(); } catch {}
    
    // Show completion prompt
    if (!completionHandledRef.current) {
      completionHandledRef.current = true;
      Alert.alert(
        'Nice work! 🎉',
        'Take 5 seconds to note your mood.',
        [
          { text: 'Later', style: 'cancel' },
          { text: 'Capture how you feel', onPress: () => router.push('/(tabs)/mood') }
        ]
      );
    }
    
    // Reset state
    endSessionAudio();
    setIsPlaying(false);
    setCountdownMs(0);
    setStreamingStatus('idle');
    currentTrackRef.current = null;
  }, [playGongSound, playCompletionDingSound, disposeAllPreloadedSounds, endSessionAudio]);

  const cancelPendingStart = useCallback(() => {
      startRequestIdRef.current += 1;
      endSessionAudio();
      settlingPulseAnim.stopAnimation();
      settlingPulseAnim.setValue(0);
      sessionCrossfadeAnim.stopAnimation();
      sessionCrossfadeAnim.setValue(0);
      setSettlingBreathLabel(null);
    setStreamingStatus('idle');
    setIsPlaying(false);
    currentTrackRef.current = null;
    meditationStreaming.stop().catch(() => {});
  }, [settlingPulseAnim, sessionCrossfadeAnim, endSessionAudio]);

  const fadeFromSettlingToSession = useCallback((requestId: number): Promise<void> => {
    const isActive = () => startRequestIdRef.current === requestId;
    return new Promise((resolve) => {
      if (!isActive()) {
        resolve();
        return;
      }
      sessionCrossfadeAnim.setValue(0);
      Animated.timing(sessionCrossfadeAnim, {
        toValue: 1,
        duration: SETTLING_TO_SESSION_FADE_MS,
        useNativeDriver: true,
      }).start(() => {
        resolve();
      });
    });
  }, [sessionCrossfadeAnim]);

  const runSettlingAnimation = useCallback((requestId: number): Promise<void> => {
    const isActive = () => startRequestIdRef.current === requestId;

    const animatePhase = (phase: 'inhale' | 'exhale', toValue: number): Promise<void> =>
      new Promise((resolve) => {
        if (!isActive()) {
          resolve();
          return;
        }
        setSettlingBreathLabel(phase);
        Animated.timing(settlingPulseAnim, {
          toValue,
          duration: SETTLING_BREATH_PHASE_MS,
          useNativeDriver: true,
        }).start(() => resolve());
      });

    return (async () => {
      settlingPulseAnim.setValue(0);
      await animatePhase('inhale', 1);
      if (!isActive()) return;
      await animatePhase('exhale', 0);
      if (!isActive()) return;
      setSettlingBreathLabel('hold');
    })();
  }, [settlingPulseAnim]);

  const startSessionCountdown = useCallback((durationMs: number) => {
    const endTime = Date.now() + durationMs;
    clearTimer();
    const tick = () => {
      const remaining = Math.max(0, endTime - Date.now());
      setCountdownMs(remaining);
      if (remaining > 0) {
        intervalRef.current = setTimeout(tick, 100) as unknown as number;
      } else {
        clearTimer();
        meditationStreaming.stop().catch(() => {});
        handleSessionComplete();
      }
    };
    tick();
  }, [handleSessionComplete]);

  // Start a new meditation session with immediate UI response
  const startSession = async () => {
    try {
      setError(null);
      setCustomError(null);
      completionHandledRef.current = false;
      isPreviewPlayingRef.current = false;
      previewTrackIdRef.current = null;
      sessionAudioActiveRef.current = true;

      // Handle silent sessions (no audio track)
      if (selectedTrackId === 'no-sound') {
        setIsPlaying(true);
        setStreamingStatus('playing');
        currentTrackRef.current = selectedTrackId;
        const ms = selectedMinutes * 60 * 1000;
        setCountdownMs(ms);
        clearTimer();
        // For silent sessions, use a simple timer
        const endTime = Date.now() + ms;
        const tick = () => {
          const remaining = Math.max(0, endTime - Date.now());
          setCountdownMs(remaining);
          if (remaining > 0) {
            intervalRef.current = setTimeout(tick, 100) as unknown as number;
          } else {
            handleSessionComplete();
          }
        };
        tick();

        capture(ANALYTICS_EVENTS.MEDITATION_STARTED, {
          track_id: selectedTrackId,
          minutes: selectedMinutes,
          source,
        })
        return;
      }

      const durationMs = selectedMinutes * 60 * 1000;
      const preloadedSound = preloadedTracksRef.current.get(selectedTrackId);
      const track = TRACKS.find(t => t.id === selectedTrackId);
      const useRemoteSession = prefersRemoteForSession(selectedTrackId);
      const requestId = ++startRequestIdRef.current;
      const isActive = () => startRequestIdRef.current === requestId;

      setStreamingStatus('loading');
      setSettlingBreathLabel('inhale');
      sessionCrossfadeAnim.setValue(0);
      currentTrackRef.current = selectedTrackId;

      if (preloadedSound) {
        try { preloadedSound.pause(); } catch {}
      }

      try {
        logger.info(`[session] Settling + audio prep for ${selectedTrackId} (request ${requestId})`);

        const audioReadyPromise = (async () => {
          if (useRemoteSession) {
            if (!track) throw new Error('Track not found');
            await meditationStreaming.loadTrack(getStreamingTrack(track));
          } else if (!preloadedSound && track) {
            await meditationStreaming.loadTrack(getStreamingTrack(track));
          }
          if (!isActive()) throw new Error('cancelled');
        })();

        await Promise.all([runSettlingAnimation(requestId), audioReadyPromise]);

        if (!isActive()) return;

        if (useRemoteSession) {
          await meditationStreaming.play();
        } else if (preloadedSound) {
          preloadedSound.volume = 1.0;
          await preloadedSound.seekTo(0);
          preloadedSound.play();
        } else {
          await meditationStreaming.play();
        }

        if (!isActive()) return;

        setIsPlaying(true);
        setStreamingStatus('playing');
        startSessionCountdown(durationMs);

        if (!isActive()) return;

        await fadeFromSettlingToSession(requestId);
        if (!isActive()) return;

        setSettlingBreathLabel(null);

        capture(ANALYTICS_EVENTS.MEDITATION_STARTED, {
          track_id: selectedTrackId,
          minutes: selectedMinutes,
          source,
        });
        logger.info(`[session] Started ${selectedTrackId} after settling (${selectedMinutes} min)`);
      } catch (error) {
        if (!isActive()) return;
        endSessionAudio();
        logger.error('Failed to start meditation audio:', error as any);
        setError((error as Error).message || 'Audio failed to load. Please try again.');
        setSettlingBreathLabel(null);
        sessionCrossfadeAnim.setValue(0);
        setIsPlaying(false);
        setStreamingStatus('idle');
        currentTrackRef.current = null;
        await meditationStreaming.stop().catch(() => {});
      }
      
    } catch (error) {
      endSessionAudio();
      logger.error('Failed to start meditation session:', error as any);
      setError((error as Error).message || 'Failed to start session. Please try again.');
      setIsPlaying(false);
      setStreamingStatus('idle');
    }
  };

  // Toggle play/pause for meditation session
  const togglePlayPause = async () => {
    try {
      if (isPlaying) {
        // Pause session
        if (selectedTrackId !== 'no-sound') {
          if (prefersRemoteForSession(selectedTrackId)) {
            await meditationStreaming.pause();
          } else {
            const preloadedSound = preloadedTracksRef.current.get(selectedTrackId);
            if (preloadedSound) {
              preloadedSound.pause();
            } else {
              await meditationStreaming.pause();
            }
          }
          clearTimer();
        } else {
          // For silent sessions, clear the timer
          clearTimer();
        }
        setIsPlaying(false);
        setStreamingStatus('ready');
      } else {
        // Resume or start session
        if (countdownMs <= 0) {
          await startSession();
        } else {
          // Resume existing session
          if (selectedTrackId !== 'no-sound') {
            if (prefersRemoteForSession(selectedTrackId)) {
              await meditationStreaming.play();
            } else {
              const preloadedSound = preloadedTracksRef.current.get(selectedTrackId);
              if (preloadedSound) {
                preloadedSound.play();
              } else {
                await meditationStreaming.play();
              }
            }
          }
          startSessionCountdown(countdownMs);
          setIsPlaying(true);
          setStreamingStatus('playing');
        }
      }
    } catch (error) {
      logger.error('Toggle play/pause error:', error as any);
      setError('Playback error. Please try again.');
    }
  };

  const stopSession = async () => {
    try {
      logger.info('[meditation] Stopping session...');
      if (streamingStatus === 'loading' && selectedTrackId !== 'no-sound') {
        cancelPendingStart();
      } else {
        startRequestIdRef.current += 1;
      }
      clearTimer();
      setCountdownMs(0);
      setIsPlaying(false);
      setStreamingStatus('idle');
      setError(null);
      setCustomError(null);
      currentTrackRef.current = null;
      endSessionAudio();
      await disposeAllPreloadedSounds();
      await meditationStreaming.cleanup();
      logger.info('[meditation] Session stopped successfully');
      // Reset to meditation selection page (countdownMs = 0 shows the selection UI)
    } catch (error) {
      logger.error('Stop session error:', error as any);
      setError('Failed to stop session. Please try again.');
    }
  };

  const confirmExit = async () => {
    try {
      logger.info('[meditation] confirmExit called');
    clearTimer();
    if (selectedTrackId !== 'no-sound') {
      if (prefersRemoteForSession(selectedTrackId)) {
        await meditationStreaming.pause();
      } else {
        const preloadedSound = preloadedTracksRef.current.get(selectedTrackId);
        if (preloadedSound) {
          preloadedSound.pause();
        } else {
          await meditationStreaming.pause();
        }
      }
    }
    setIsPlaying(false);
  } catch (_) {}

  Alert.alert(
      'Exit session?',
      'Are you sure you want to stop?',
      [
        { text: 'No', style: 'cancel' },
        { text: 'Yes', style: 'destructive', onPress: () => { 
          logger.info('[meditation] User confirmed exit, calling stopSession');
          stopSession().catch(() => {}); 
        } },
      ]
    );
  };

  const retry = async () => {
    setError(null);
    await meditationStreaming.cleanup();
    await startSession();
  };

  const mmss = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const applyCustomMinutes = () => {
    const value = parseInt(customMinutesInput, 10);
    if (isNaN(value) || value < 1 || value > 60) {
      setCustomError('Enter 1–60 minutes');
      return;
    }
    setCustomError(null);
    setSelectedMinutes(value);
    setSelectionSource('custom');
  };

  return (
    <Animated.View style={[styles.container, { backgroundColor: getAnimatedScreenBackgroundColor() }]}> 
      <View style={[styles.header, { marginTop: 40 }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            if (countdownMs > 0) {
              confirmExit();
            } else if (streamingStatus === 'loading') {
              cancelPendingStart();
              router.push('/(tabs)/calm-kit');
            } else {
              stopPreviewPlayback().catch(() => {});
              router.push('/(tabs)/calm-kit');
            }
          }}
          activeOpacity={0.7}
        >
          <X size={24} color={COLORS.white} />
        </TouchableOpacity>
        {countdownMs === 0 && (
          <Text style={[styles.title, { color: COLORS.white }]}>Meditation</Text>
        )}
        <View style={styles.headerSpacer} />
      </View>

      {/* Track Picker */}
      {countdownMs === 0 && !isSettling && (
        <View style={[styles.tracks, { marginTop: 20 }]}>
          <Text style={styles.sectionTitle}>Background Sound</Text>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.trackButtons}
            style={styles.trackScrollView}
          >
            {/* No Sound Option */}
            <TouchableOpacity
              onPress={() => {
                setSelectedTrackId('no-sound');
                stopPreviewPlayback().catch(() => {});
              }}
              style={[styles.trackButton, selectedTrackId === 'no-sound' && { backgroundColor: getTrackAccentColor('no-sound') }]}
              activeOpacity={0.8}
              disabled={streamingStatus === 'loading'}
            >
              <VolumeX size={24} color={selectedTrackId === 'no-sound' ? COLORS.white : COLORS.primary} />
            </TouchableOpacity>
            
            {/* Audio Track Options */}
            {TRACKS.map(t => {
              const iconEmoji = getTrackIcon(t.id);
              const isCurrentTrack = currentTrackRef.current === t.id;
              const showLoadingIndicator = streamingStatus === 'loading' && selectedTrackId === t.id;
              
              return (
                <TouchableOpacity
                  key={t.id}
                  onPress={() => {
                    setSelectedTrackId(t.id);
                    setError(null);
                    previewTrack(t.id);
                  }}
                  style={[
                    styles.trackButton, 
                    selectedTrackId === t.id && { backgroundColor: getTrackAccentColor(t.id) },
                    showLoadingIndicator && { opacity: 0.7 }
                  ]}
                  activeOpacity={0.8}
                  disabled={showLoadingIndicator || streamingStatus === 'loading'}
                >
                  <Text style={[styles.iconEmoji, { color: selectedTrackId === t.id ? COLORS.white : COLORS.text }]}>
                    {iconEmoji}
                  </Text>
                  {isCurrentTrack && meditationStreaming.isUsingLocalFallback() && (
                    <View style={styles.fallbackIndicator}>
                      <Text style={styles.fallbackText}>L</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Session Lengths */}
      {countdownMs === 0 && !isSettling && (
        <View style={[styles.lengths, { marginTop: 20 }]}>
          <Text style={styles.sectionTitle}>Length</Text>
          <View style={styles.lengthButtons}>
            {PRESET_LENGTHS.map(min => (
            <TouchableOpacity
              key={min}
              onPress={() => { setSelectedMinutes(min); setSelectionSource('preset'); setCustomError(null); }}
                             style={[
                               styles.lengthButton, 
                               selectionSource === 'preset' && selectedMinutes === min && { backgroundColor: getTrackAccentColor(selectedTrackId) }
                             ]}
              activeOpacity={0.8}
            >
              <View style={styles.lengthTextContainer}>
                <Text style={[styles.lengthNumber, { color: COLORS.white }]}>{min}</Text>
                <Text style={[styles.lengthUnit, { color: COLORS.white }]}>min</Text>
              </View>
            </TouchableOpacity>
          ))}
          </View>
          {/* Custom minutes input */}
          <View style={styles.customRow}>
            <Text style={styles.customLabel}>Custom</Text>
            <TextInput
              value={customMinutesInput}
              onChangeText={(txt) => { setCustomMinutesInput(txt.replace(/[^0-9]/g, '').slice(0, 2)); setCustomError(null); }}
              keyboardType="number-pad"
              placeholder="1–60"
              placeholderTextColor="rgba(255, 255, 255, 0.6)"
              style={[
                styles.customInput, 
                { color: COLORS.white },
                selectionSource === 'custom' ? { borderColor: getTrackAccentColor(selectedTrackId), borderWidth: 2 } : null
              ]}
              returnKeyType="done"
              onSubmitEditing={applyCustomMinutes}
            />
            <TouchableOpacity 
              style={[
                styles.customSetButton, 
                selectionSource === 'custom' ? { backgroundColor: getTrackAccentColor(selectedTrackId) } : styles.customSetButtonInactive
              ]} 
              onPress={applyCustomMinutes} 
              activeOpacity={0.8}
            >
              <Text style={[styles.customSetText, { color: COLORS.white }]}>Set</Text>
            </TouchableOpacity>
          </View>
          {customError && (
            <Text style={styles.customError}>{customError}</Text>
          )}
        </View>
      )}

      {/* 5s inhale/exhale before audible sessions; audio loads in parallel where needed */}
      {settlingBreathLabel && (
        <Animated.View
          style={[
            styles.settlingContainer,
            countdownMs > 0 && styles.settlingOverlay,
            countdownMs > 0 && { opacity: settlingOverlayOpacity },
          ]}
          pointerEvents={countdownMs > 0 ? 'none' : 'auto'}
        >
          <Animated.View
            style={[
              styles.settlingOrb,
              {
                backgroundColor: getTrackAccentColor(selectedTrackId),
                transform: [{ scale: settlingScale }],
                opacity: settlingOpacity,
              },
            ]}
          />
          {(settlingBreathLabel === 'inhale' || settlingBreathLabel === 'exhale') && (
            <Text style={styles.settlingLabel}>
              {settlingBreathLabel === 'inhale' ? 'Inhale' : 'Exhale'}
            </Text>
          )}
        </Animated.View>
      )}

      {/* Countdown */}
      {countdownMs > 0 && (
        <Animated.View
          style={[
            styles.countdown,
            settlingBreathLabel != null && { opacity: timerSessionOpacity },
          ]}
        >
          {/* Progress Bar */}
          <View style={styles.progressBarContainer}>
            <View style={styles.progressBarBackground}>
              <Animated.View 
                style={[
                  styles.progressBarFill,
                  {
                    width: progressAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%'],
                    }),
                  }
                ]} 
              />
            </View>
          </View>
          
          <Text style={[styles.countdownText, { color: COLORS.text }]}>{mmss(countdownMs)}</Text>
        </Animated.View>
      )}

      {/* Controls */}
      <View style={styles.controls}>
        {countdownMs > 0 ? (
          <TouchableOpacity style={styles.playButton} onPress={togglePlayPause} activeOpacity={0.8}>
            {isPlaying ? <Pause size={22} color={COLORS.white} /> : <Play size={22} color={COLORS.white} />}
          </TouchableOpacity>
        ) : !isSettling ? (
          <TouchableOpacity 
            style={[styles.playButton, { backgroundColor: COLORS.white }]} 
            onPress={togglePlayPause} 
            activeOpacity={0.8}
          >
            <Play size={22} color={getTrackAccentColor(selectedTrackId)} />
            <Text style={[styles.playText, { color: getTrackAccentColor(selectedTrackId) }]}>
              Start
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Stop Button - Only show when countdown is active */}
      {countdownMs > 0 && (
        <TouchableOpacity style={styles.stopButton} onPress={confirmExit} activeOpacity={0.8}>
          <Square size={24} color={COLORS.primary} fill={COLORS.primary} />
        </TouchableOpacity>
      )}

      {/* Error */}
      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={retry}>
            <RefreshCw size={14} color={COLORS.primary} />
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backButton: { padding: 8 },
  title: { fontSize: 24, fontWeight: '700', flex: 1, textAlign: 'center' },
  headerSpacer: { width: 40 },
  tracks: { paddingHorizontal: 20, marginTop: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '600', marginBottom: 12, color: COLORS.white, textAlign: 'center' },
  trackScrollView: { marginHorizontal: -20 },
  trackButtons: { 
    flexDirection: 'row', 
    flexGrow: 1,
    paddingHorizontal: 20,
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  trackButton: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255, 255, 255, 0.2)', justifyContent: 'center', alignItems: 'center' },
  lengths: { 
    paddingHorizontal: 20, 
    marginTop: 20
  },
  lengthButtons: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    gap: 12, 
    justifyContent: 'space-between',
    maxWidth: '100%'
  },
  lengthButton: { 
    borderRadius: 20, 
    paddingHorizontal: 3, 
    paddingVertical: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    width: '20%',
    alignItems: 'center'
  },
  lengthTextContainer: { alignItems: 'center' },
  lengthNumber: { fontSize: 24, fontWeight: '700', lineHeight: 28 },
  lengthUnit: { fontSize: 12, fontWeight: '500', lineHeight: 14, marginTop: 2 },
  countdown: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  countdownText: { fontSize: 22, fontWeight: '800', letterSpacing: 1, marginTop: 20 },
  settlingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  settlingOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
  },
  settlingOrb: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 28,
  },
  settlingLabel: {
    fontSize: 28,
    fontWeight: '600',
    color: COLORS.white,
    letterSpacing: 0.5,
  },
  progressBarContainer: {
    width: '100%',
    maxWidth: 300,
    paddingHorizontal: 20,
  },
  progressBarBackground: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  controls: { 
    position: 'absolute',
    bottom: 80,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  playButton: { paddingHorizontal: 80, paddingVertical: 16, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  playText: { fontSize: 16, fontWeight: '700' },
  stopButton: { 
    paddingHorizontal: 20, 
    paddingVertical: 14, 
    borderRadius: 12, 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 6,
    position: 'absolute',
    right: 20,
    bottom: 80,
  },
  errorBox: { marginTop: 20, marginHorizontal: 20, padding: 12, borderRadius: 10, backgroundColor: 'rgba(255, 255, 255, 0.2)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.3)' },
  errorText: { color: COLORS.textSecondary, marginBottom: 8 },
  retryBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  retryText: { color: COLORS.primary, fontWeight: '600' },
  iconEmoji: { fontSize: 24 },
  customRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 8 },
  customLabel: { color: COLORS.white, fontSize: 16, fontWeight: '600' },
  customInput: { backgroundColor: 'rgba(255, 255, 255, 0.1)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, minWidth: 80, textAlign: 'center', borderWidth: 1, borderColor: 'transparent' },
  customSetButton: { borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  customSetButtonInactive: { backgroundColor: 'rgba(255, 255, 255, 0.15)' },
  customSetText: { fontSize: 14, fontWeight: '700' },
  customError: { textAlign: 'center', color: '#FFD1D1', marginTop: 6 },
  fallbackIndicator: { 
    position: 'absolute', 
    top: -2, 
    right: -2, 
    width: 14, 
    height: 14, 
    borderRadius: 7, 
    backgroundColor: COLORS.primary, 
    alignItems: 'center', 
    justifyContent: 'center' 
  },
  fallbackText: { 
    color: COLORS.white, 
    fontSize: 8, 
    fontWeight: '700' 
  },
});
