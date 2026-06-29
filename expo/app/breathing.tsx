import React, { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, FlatList, Modal, Alert, Animated, Switch } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { VideoView, useVideoPlayer } from 'expo-video';
import { createAudioPlayer } from 'expo-audio';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { COLORS } from '@/constants/colors';
import { APP_COLORS, APP_FONTS } from '@/constants/appTheme';
import { AppBackground } from '@/components/app/AppBackground';
import { Play, Pause, Volume2, VolumeX, X, Heart, Clock, Star, Waves, Music, Trees, Wind, Bird, Piano, Cloud, Moon, Zap, Target, Flame, Leaf, Smile, Radio, Sun, Moon as MoonIcon, HelpCircle } from 'lucide-react-native';
import { useStore } from '@/store';
import breathingVideos from '@/assets/videos/breathing/videos-metadata.json';
import { audioManager } from '@/utils/audio';
import { getVideoStreamUrl } from '@/utils/cloudflare';
import { GestureHandlerRootView, GestureDetector, Gesture } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import { logger } from '@/utils/logger';
import { useAnalytics } from '@/utils/analytics';
import { ANALYTICS_EVENTS } from '@/utils/analyticsEvents';

type BreathingDuration = {
  label: string;
  value: number;
  videoId: string;
};

interface BreathingVideo {
  id: string;
  title: string;
  description: string;
  durations: BreathingDuration[];
  tags: string[];
  icon: string;
}

/**
 * Warm category palette for the Breathe picker (mellow-purple led; no teal on
 * surfaces). Values are from the "HealHive App - Breathe" design file — a few
 * (tile/halo, terracotta accent) sit between the appTheme tokens, so they live
 * here as screen-local design constants rather than inventing new tokens.
 *   relaxation → mellow purple · sleep → terracotta · focus → deep coral
 */
type BreatheCategory = 'all' | 'relaxation' | 'sleep' | 'focus';

const CATEGORY_STYLES: Record<BreatheCategory, {
  accent: string;      // selected pill / greeting accent word / top-bar motif
  glow: string;        // background pebble glow
  tile: string;        // icon tile fill
  ring: string;        // soft ring around the icon tile
  glyph: string;       // Lucide glyph + play triangle
  playBorder: string;  // play affordance border
}> = {
  all:        { accent: '#996478', glow: '#D5A0B4', tile: '#F2E6EC', ring: 'rgba(153,100,120,0.24)', glyph: '#996478', playBorder: '#DBC2CD' },
  relaxation: { accent: '#996478', glow: '#D5A0B4', tile: '#F2E6EC', ring: 'rgba(153,100,120,0.24)', glyph: '#996478', playBorder: '#DBC2CD' },
  sleep:      { accent: '#C07A45', glow: '#E7B48E', tile: APP_COLORS.terracottaHalo, ring: 'rgba(208,140,96,0.28)', glyph: '#C07A45', playBorder: '#E8C6A8' },
  focus:      { accent: '#E07A5F', glow: '#F0A488', tile: '#FBE6DF', ring: 'rgba(224,122,95,0.28)', glyph: '#E07A5F', playBorder: '#F2C3B4' },
};

const categoryForTag = (tag: string): BreatheCategory =>
  tag === 'relaxation' || tag === 'sleep' || tag === 'focus' ? tag : 'all';

/** A row's colour follows the exercise's own category, not the active filter. */
const categoryForVideo = (video: BreathingVideo): BreatheCategory =>
  categoryForTag(video.tags[0] ?? 'all');

/** "1 · 5 min" from the exercise's duration labels. */
const formatDurationMeta = (video: BreathingVideo): string => {
  const minutes = video.durations
    .map((d) => parseInt(d.label, 10))
    .filter((n) => !Number.isNaN(n));
  return minutes.length ? `${minutes.join(' · ')} min` : '';
};

const GREETING_LINE_LEAD = 'Slow down ';
const GREETING_LINE_ACCENT = 'and breathe.';

const getDefaultDuration = (video: BreathingVideo): BreathingDuration => {
  const first = video.durations?.[0];
  if (first?.videoId) return first;
  return { label: '1 min', value: 60, videoId: '' };
};

const resolveStreamVideoId = (
  video: BreathingVideo | null,
  duration: BreathingDuration | null
): string | null => {
  if (duration?.videoId) return duration.videoId;
  const fallback = video?.durations?.[0];
  return fallback?.videoId ?? null;
};

const getPreloadDuration = (
  video: BreathingVideo,
  selected: BreathingDuration | null
): BreathingDuration | null => {
  const selectedValue = selected?.value ?? getDefaultDuration(video).value;
  return video.durations.find((d) => d.value !== selectedValue && d.videoId) ?? null;
};

export default function BreathingScreen() {
  const { videoId, source } = useLocalSearchParams<{
    videoId?: string;
    source?: 'calm_kit_featured' | 'calm_kit_practice' | 'breathing_list';
  }>();
  const userName = useStore((state) => state.userName);
  const { capture, EVENTS } = useAnalytics();
  const [selectedTag, setSelectedTag] = useState('all');
  const [isAutoSelected, setIsAutoSelected] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<BreathingVideo | null>(null);
  const [selectedDuration, setSelectedDuration] = useState<BreathingDuration | null>(null);
  const [selectedAudioTrack, setSelectedAudioTrack] = useState<string>('no-sound');
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStartedPlaying, setHasStartedPlaying] = useState(false);
  const [preStartCountdown, setPreStartCountdown] = useState<number | null>(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isPreviewingAudio, setIsPreviewingAudio] = useState(false);
  const [audioVolume, setAudioVolume] = useState(0.5);
  const [previousTag, setPreviousTag] = useState('all');

  useEffect(() => {
    if (videoId) {
      setIsAutoSelected(true);
      const videos = (breathingVideos as any).videos as BreathingVideo[];
      const match = videos?.find((v: BreathingVideo) => v.id === videoId);
      if (match) {
        setTimeout(() => {
          handleVideoSelect(match);
        }, 100);
      }
    }
  }, [videoId]);

  const [videoProgress, setVideoProgress] = useState(0);
  const [videoDuration, setVideoDuration] = useState(60); // 1 minute in seconds
  const [currentVideoPositionMs, setCurrentVideoPositionMs] = useState(0);
  
  const slideAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const videoOpacity = useRef(new Animated.Value(1)).current;
  const countdownTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const countdownSessionRef = useRef(0);
  const isStartingExerciseRef = useRef(false);
  const completionHandledRef = useRef(false);
  const hasLoggedPlayerDurationRef = useRef(false);
  const logExerciseIdRef = useRef<string>('unknown');
  const selectedDurationRef = useRef<BreathingDuration | null>(null);
  const loadedVideoIdRef = useRef<string | null>(null);
  const preloadVideoIdRef = useRef<string | null>(null);

  // Keep refs in sync for event listener closures
  useEffect(() => { selectedDurationRef.current = selectedDuration; }, [selectedDuration]);

  // Preview dimming via videoOpacity only (avoids fighting wrapper opacity on Start)
  useEffect(() => {
    if (selectedVideo && !hasStartedPlaying) {
      videoOpacity.setValue(0.5);
    }
  }, [selectedVideo, hasStartedPlaying, videoOpacity]);

  const getCompletedDurationSeconds = (): number => {
    const playerSecs = videoPlayer.duration;
    if (playerSecs > 0) {
      return Math.round(playerSecs);
    }
    return (
      selectedDurationRef.current?.value ??
      (selectedVideo ? getDefaultDuration(selectedVideo).value : 60)
    );
  };

  // Video player (expo-video): created once, source replaced when selectedVideo changes
  const videoPlayer = useVideoPlayer(null, (p) => {
    p.loop = false;
    p.timeUpdateEventInterval = 0.1; // 100ms updates for smooth progress bar
  });

  const preloadPlayer = useVideoPlayer(null, (p) => {
    p.loop = false;
    p.muted = true;
  });

  const preloadStream = (streamVideoId: string) => {
    if (!streamVideoId || preloadVideoIdRef.current === streamVideoId) return;
    preloadPlayer.replace({ uri: getVideoStreamUrl(streamVideoId) });
    preloadVideoIdRef.current = streamVideoId;
  };

  const preloadAlternateStream = (
    video: BreathingVideo,
    selected: BreathingDuration | null
  ) => {
    const preloadDuration = getPreloadDuration(video, selected);
    if (preloadDuration?.videoId) {
      preloadStream(preloadDuration.videoId);
    }
  };

  const animateVideoOpacity = (toValue: number, duration = 220): Promise<void> =>
    new Promise((resolve) => {
      Animated.timing(videoOpacity, {
        toValue,
        duration,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) resolve();
      });
    });

  const waitForPlayerReady = (player: typeof videoPlayer): Promise<void> =>
    new Promise((resolve) => {
      if (player.status === 'readyToPlay') {
        resolve();
        return;
      }
      const sub = player.addListener('statusChange', ({ status }) => {
        if (status === 'readyToPlay' || status === 'error') {
          sub.remove();
          resolve();
        }
      });
    });

  const PRE_START_COUNTDOWN_SECONDS = 3;
  const COUNTDOWN_STEP_MS = 1000;

  const scheduleCountdownTimeout = (fn: () => void, delay: number) => {
    const id = setTimeout(fn, delay);
    countdownTimeoutsRef.current.push(id);
  };

  const clearPreStartCountdown = () => {
    countdownTimeoutsRef.current.forEach((timer) => clearTimeout(timer));
    countdownTimeoutsRef.current = [];
    countdownSessionRef.current += 1;
    isStartingExerciseRef.current = false;
    setPreStartCountdown(null);
  };

  // Load default on main player; buffer the other duration in the background
  useEffect(() => {
    if (!selectedVideo) return;
    const defaultDuration = getDefaultDuration(selectedVideo);
    if (!defaultDuration.videoId) return;
    videoPlayer.replace({ uri: getVideoStreamUrl(defaultDuration.videoId) });
    loadedVideoIdRef.current = defaultDuration.videoId;
    preloadAlternateStream(selectedVideo, defaultDuration);
    hasLoggedPlayerDurationRef.current = false;
  }, [selectedVideo]);

  // Wire up video playback events (progress, completion)
  useEffect(() => {
    const timeSub = videoPlayer.addListener('timeUpdate', ({ currentTime }) => {
      const durationSecs = videoPlayer.duration;
      if (__DEV__ && durationSecs > 0 && !hasLoggedPlayerDurationRef.current) {
        hasLoggedPlayerDurationRef.current = true;
        console.log(`[Breathing] ${logExerciseIdRef.current} videoPlayer.duration: ${durationSecs} seconds`);
      }
      if (durationSecs > 0 && hasStartedPlaying) {
        const progress = durationSecs > 0 ? currentTime / durationSecs : 0;
        setVideoProgress(progress);
        setCurrentVideoPositionMs(currentTime * 1000);

        Animated.timing(progressAnim, {
          toValue: progress,
          duration: 100,
          useNativeDriver: false,
        }).start();
      }
    });

    const endSub = videoPlayer.addListener('playToEnd', async () => {
      setIsPlaying(false);
      if (selectedVideo) {
        capture(EVENTS.BREATHING_COMPLETED, {
          exercise_id: selectedVideo.id,
          duration_seconds: getCompletedDurationSeconds(),
        });
      }
      audioManager.stopAudio();
      audioManager.unloadAudio();

      playCompletionDingSound();

      if (!completionHandledRef.current) {
        completionHandledRef.current = true;
        Alert.alert(
          'Exercise Complete! 🎉',
          "Great job completing your breathing exercise. You're taking wonderful care of yourself!",
          [
            {
              text: 'Continue',
              onPress: () => {
                closeVideo();
                router.push('/');
              }
            }
          ]
        );
      }
    });

    return () => {
      timeSub.remove();
      endSub.remove();
    };
  }, [videoPlayer, hasStartedPlaying]);

  // Cleanup audio when component unmounts
  useEffect(() => {
    return () => {
      clearPreStartCountdown();
      audioManager.stopAudio();
      audioManager.unloadAudio();
    };
  }, []);

  const availableTags = ['all', ...breathingVideos.tags];

  const getVideosForTag = (tag: string): BreathingVideo[] => {
    if (tag === 'all') {
      return breathingVideos.videos;
    }
    return breathingVideos.videos.filter(video => video.tags.includes(tag));
  };

  const getTagIndex = (tag: string): number => {
    return availableTags.indexOf(tag);
  };

  const handleTagChange = (newTag: string) => {
    const currentIndex = getTagIndex(selectedTag);
    const newIndex = getTagIndex(newTag);
    const direction = newIndex > currentIndex ? 1 : -1;
    
    setPreviousTag(selectedTag);
    setSelectedTag(newTag);
    
    // Animate slide
    slideAnim.setValue(direction * 50);
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const getIconComponent = (iconName: string) => {
    const iconMap: { [key: string]: any } = {
      VolumeX,
      Waves,
      Piano,
      Trees,
      Bird,
      Radio
    };
    return iconMap[iconName] || Music;
  };

  const getExerciseIconComponent = (iconName: string) => {
    const iconMap: { [key: string]: any } = {
      Cloud,
      Moon,
      Smile,
      Zap,
      Target,
      Flame,
      Leaf
    };
    return iconMap[iconName] || Cloud;
  };

  const handleVideoSelect = async (video: BreathingVideo) => {
    clearPreStartCountdown();
    completionHandledRef.current = false;
    logExerciseIdRef.current = video.id;
    hasLoggedPlayerDurationRef.current = false;
    const defaultDuration = getDefaultDuration(video);
    setSelectedDuration(defaultDuration);
    selectedDurationRef.current = defaultDuration;
    videoOpacity.setValue(1);
    await activateKeepAwakeAsync();
    setSelectedVideo(video);
    setIsPlaying(false);
    setHasStartedPlaying(false);
    // Default audio track aligns with toggle: ambient when on, silent when off
    setSelectedAudioTrack(isAudioEnabled ? 'ambient' : 'no-sound');
  };

  const handleDurationSelect = (duration: BreathingDuration) => {
    if (!duration.videoId) {
      const fallback = selectedVideo ? getDefaultDuration(selectedVideo) : null;
      if (fallback?.videoId) {
        setSelectedDuration(fallback);
        selectedDurationRef.current = fallback;
      }
      return;
    }
    setSelectedDuration(duration);
    selectedDurationRef.current = duration;
    hasLoggedPlayerDurationRef.current = false;
    preloadStream(duration.videoId);
  };

  const handleAudioSelect = async (audioTrack: string) => {
    setSelectedAudioTrack(audioTrack);
    
    // Stop any current preview
    await stopAudioPreview();
    
    // Preview the audio (except for no-sound option)
    if (audioTrack !== 'no-sound') {
      try {
        await audioManager.loadAudio(audioTrack);
        await audioManager.playAudio();
        setIsPreviewingAudio(true);
      } catch (error) {
        logger.error('Error previewing audio', error as any);
      }
    }
  };

  const stopAudioPreview = async () => {
    if (isPreviewingAudio) {
      await audioManager.stopAudio();
      setIsPreviewingAudio(false);
    }
  };

  const prepareVideoForCountdown = async () => {
    const targetVideoId = selectedDuration?.videoId;
    const needsStreamSwap =
      !!targetVideoId && loadedVideoIdRef.current !== targetVideoId;

    videoPlayer.pause();
    videoPlayer.currentTime = 0;

    if (needsStreamSwap) {
      videoPlayer.replace({ uri: getVideoStreamUrl(targetVideoId) });
      loadedVideoIdRef.current = targetVideoId;
      hasLoggedPlayerDurationRef.current = false;
      await waitForPlayerReady(videoPlayer);
      videoPlayer.currentTime = 0;
      videoPlayer.pause();
    }

    setVideoProgress(0);
    setCurrentVideoPositionMs(0);
    progressAnim.setValue(0);
  };

  const beginExercisePlayback = async (session: number) => {
    if (session !== countdownSessionRef.current || !selectedVideo) return;

    videoPlayer.currentTime = 0;
    videoPlayer.play();

    if (isAudioEnabled && selectedAudioTrack && selectedAudioTrack !== 'no-sound') {
      if (!audioManager.isAudioLoaded()) {
        try {
          await audioManager.loadAudio(selectedAudioTrack);
        } catch (error) {
          logger.error('Error loading audio on start', error as any);
        }
      }
      await audioManager.playAudio();
    }

    setHasStartedPlaying(true);
    setIsPlaying(true);
    await animateVideoOpacity(1, 220);

    capture(ANALYTICS_EVENTS.BREATHING_STARTED, {
      exercise_id: selectedVideo.id,
      source: source || 'breathing_list',
    });
  };

  const startPreStartCountdownSequence = () => {
    const session = ++countdownSessionRef.current;
    setPreStartCountdown(PRE_START_COUNTDOWN_SECONDS);

    for (let step = 1; step <= PRE_START_COUNTDOWN_SECONDS; step += 1) {
      const delayMs = step * COUNTDOWN_STEP_MS;
      if (step < PRE_START_COUNTDOWN_SECONDS) {
        const nextNumber = PRE_START_COUNTDOWN_SECONDS - step;
        scheduleCountdownTimeout(() => {
          if (session !== countdownSessionRef.current) return;
          setPreStartCountdown(nextNumber);
        }, delayMs);
      } else {
        scheduleCountdownTimeout(() => {
          if (session !== countdownSessionRef.current) return;
          setPreStartCountdown(null);
          isStartingExerciseRef.current = false;
          void beginExercisePlayback(session);
        }, delayMs);
      }
    }
  };

  const handlePlayPause = async () => {
    if (!selectedVideo) return;
    if (preStartCountdown !== null || isStartingExerciseRef.current) return;

    if (isPlaying) {
      videoPlayer.pause();
      await audioManager.pauseAudio();
      setIsPlaying(false);
    } else if (!hasStartedPlaying) {
      isStartingExerciseRef.current = true;
      const prepSession = countdownSessionRef.current;
      try {
        await prepareVideoForCountdown();
        if (prepSession !== countdownSessionRef.current) {
          isStartingExerciseRef.current = false;
          return;
        }
        startPreStartCountdownSequence();
      } catch (error) {
        isStartingExerciseRef.current = false;
        clearPreStartCountdown();
        logger.error('Error preparing breathing exercise', error as any);
      }
    } else {
      videoPlayer.play();
      if (isAudioEnabled && selectedAudioTrack && selectedAudioTrack !== 'no-sound') {
        if (!audioManager.isAudioLoaded()) {
          try {
            await audioManager.loadAudio(selectedAudioTrack);
          } catch (error) {
            logger.error('Error loading audio on resume', error as any);
          }
        }
        await audioManager.playAudio();
      }
      setIsPlaying(true);
    }
  };


  const handleAudioToggle = async (value?: boolean) => {
    const newAudioState = typeof value === 'boolean' ? value : !isAudioEnabled;
    setIsAudioEnabled(newAudioState);
    
    if (newAudioState) {
      // Music on → Ambient
      setSelectedAudioTrack('ambient');
      // Only load/play if currently playing the video
      if (isPlaying) {
        await audioManager.loadAudio('ambient');
        await audioManager.playAudio();
      }
    } else {
      // Music off → No sound
      setSelectedAudioTrack('no-sound');
      await audioManager.pauseAudio();
    }
  };

  const playCompletionDingSound = async () => {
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
      console.log('Error playing completion ding sound:', error);
    }
  };

  const closeVideo = async () => {
    clearPreStartCountdown();
    deactivateKeepAwake();
    videoPlayer.pause();
    videoPlayer.currentTime = 0;
    hasLoggedPlayerDurationRef.current = false;
    setSelectedVideo(null);
    setSelectedDuration(null);
    selectedDurationRef.current = null;
    loadedVideoIdRef.current = null;
    preloadVideoIdRef.current = null;
    videoOpacity.setValue(1);
    setIsAutoSelected(false);
    setIsPlaying(false);
    setHasStartedPlaying(false);
    setVideoProgress(0);
    setCurrentVideoPositionMs(0);
    progressAnim.setValue(0);
    await audioManager.stopAudio();
    await audioManager.unloadAudio();
  };

  // Swipe right to dismiss — must run on JS thread (closeVideo touches React state)
  const panGesture = Gesture.Pan().onEnd((event) => {
    if (event.translationX > 100) {
      runOnJS(closeVideo)();
    }
  });

  const isInPreStartCountdown = preStartCountdown !== null;

  const renderVideoItem = ({ item }: { item: BreathingVideo }) => {
    const ExerciseIcon = getExerciseIconComponent(item.icon);
    const cat = CATEGORY_STYLES[categoryForVideo(item)];
    const meta = formatDurationMeta(item);
    return (
      <TouchableOpacity
        style={styles.videoCard}
        onPress={() => handleVideoSelect(item)}
        activeOpacity={0.85}
      >
        <View style={[styles.iconRing, { backgroundColor: cat.ring }]}>
          <View style={[styles.iconTile, { backgroundColor: cat.tile }]}>
            <ExerciseIcon size={23} color={cat.glyph} strokeWidth={2} />
          </View>
        </View>
        <View style={styles.videoInfo}>
          <Text style={styles.videoTitle} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.videoDescription} numberOfLines={1}>{item.description}</Text>
          {meta ? (
            <View style={styles.metaRow}>
              <Clock size={12} color="#A89F97" strokeWidth={2.2} />
              <Text style={styles.metaText}>{meta}</Text>
            </View>
          ) : null}
        </View>
        <View style={[styles.playAffordance, { borderColor: cat.playBorder }]}>
          <Play size={15} color={cat.glyph} fill={cat.glyph} strokeWidth={0} />
        </View>
      </TouchableOpacity>
    );
  };

  const activeCat = CATEGORY_STYLES[categoryForTag(selectedTag)];

  return (
    <View style={styles.container}>
      <AppBackground
        glow={{ cx: 196, cy: 140, rx: 260, ry: 170 }}
        glowColor={activeCat.glow}
        glowOpacity={0.24}
      >
        <SafeAreaView style={styles.container} edges={['top']}>
          {!isAutoSelected && (
            <>
              {/* Header: close → Calm Kit + breathe motif */}
              <View style={styles.header}>
                <View style={styles.headerTop}>
                  <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => router.push('/(tabs)/calm-kit')}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="Back to Calm Kit"
                  >
                    <X size={18} color="#6E5E58" strokeWidth={2.2} />
                  </TouchableOpacity>
                  <Leaf size={22} color={activeCat.accent} strokeWidth={2} />
                  <View style={styles.spacer} />
                </View>

                {/* Editorial greeting */}
                <View style={styles.greetingContainer}>
                  {userName ? (
                    <Text style={styles.greetingCaption}>Hello, {userName}</Text>
                  ) : null}
                  <Text style={styles.greetingLine}>
                    {GREETING_LINE_LEAD}
                    <Text style={[styles.greetingAccent, { color: activeCat.accent }]}>
                      {GREETING_LINE_ACCENT}
                    </Text>
                  </Text>
                </View>
              </View>

              {/* Category filter */}
              <View style={styles.tagFilterContainer}>
                <FlatList
                  horizontal
                  data={availableTags}
                  renderItem={({ item }) => {
                    const selected = selectedTag === item;
                    return (
                      <TouchableOpacity
                        style={[
                          styles.tagFilterButton,
                          selected && { backgroundColor: activeCat.accent, borderColor: activeCat.accent },
                        ]}
                        onPress={() => handleTagChange(item)}
                        activeOpacity={0.85}
                      >
                        <Text style={[styles.tagFilterText, selected && styles.tagFilterTextSelected]}>
                          {item === 'all' ? 'All' : item.charAt(0).toUpperCase() + item.slice(1)}
                        </Text>
                      </TouchableOpacity>
                    );
                  }}
                  keyExtractor={(item) => item}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.tagFilterList}
                />
              </View>

              {/* Exercise list */}
              <Animated.View
                style={[styles.videoListContainer, { transform: [{ translateX: slideAnim }] }]}
              >
                <FlatList
                  data={getVideosForTag(selectedTag)}
                  renderItem={renderVideoItem}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={styles.videoList}
                  showsVerticalScrollIndicator={false}
                />
              </Animated.View>
            </>
          )}
        </SafeAreaView>
      </AppBackground>

      {/* Video Player Modal */}
      <Modal
        visible={selectedVideo !== null}
        animationType="slide"
        presentationStyle="fullScreen"
      >
        <GestureDetector gesture={panGesture}>
          <View style={[
            styles.modalContainer, 
            { backgroundColor: '#102C3E' }
          ]}>
          {selectedVideo && (
            <>
              {/* Video Player */}
              <View style={styles.videoContainer}>
                <View style={styles.videoWrapper}>
                  <Animated.View style={[styles.videoSurface, { opacity: videoOpacity }]}>
                    <VideoView
                      player={videoPlayer}
                      style={styles.video}
                      nativeControls={false}
                      contentFit="contain"
                    />
                  </Animated.View>
                  <VideoView
                    player={preloadPlayer}
                    style={styles.preloadVideo}
                    nativeControls={false}
                    contentFit="contain"
                  />
                </View>

                {isInPreStartCountdown && (
                  <View style={styles.countdownOverlay} pointerEvents="none">
                    <Text style={styles.countdownText}>{preStartCountdown}</Text>
                  </View>
                )}

                {!hasStartedPlaying && !isInPreStartCountdown && selectedVideo.durations.length > 0 && (
                  <View style={styles.durationPickerOverlay} pointerEvents="box-none">
                    <View style={styles.durationPickerCard}>
                      <Text style={styles.durationPickerTitle}>Duration</Text>
                      <View style={styles.durationChipsRow}>
                        {selectedVideo.durations.map((option) => {
                          const isSelected = selectedDuration?.value === option.value;
                          return (
                            <TouchableOpacity
                              key={option.value}
                              onPress={() => handleDurationSelect(option)}
                              activeOpacity={0.85}
                              style={styles.durationChipTouchable}
                            >
                              <LinearGradient
                                colors={
                                  isSelected
                                    ? (['#D4C5B0', '#8B7355'] as const)
                                    : (['#F5E6D3', '#E8D5C4'] as const)
                                }
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={[
                                  styles.durationChip,
                                  isSelected && styles.durationChipSelected,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.durationChipText,
                                    isSelected && styles.durationChipTextSelected,
                                  ]}
                                >
                                  {option.label}
                                </Text>
                              </LinearGradient>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  </View>
                )}
                
                {/* Video Overlay Controls */}
                <View style={styles.videoOverlay}>
                  <View style={styles.topControls}>
                    <TouchableOpacity
                      style={styles.modalCloseButtonLeft}
                      onPress={closeVideo}
                    >
                      <X size={24} color={COLORS.white} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.helpButton}
                      onPress={() => Alert.alert('Safety Reminder', 'Stop if you ever feel overexerted')}
                    >
                      <HelpCircle size={20} color={COLORS.white} />
                    </TouchableOpacity>
                  </View>
                  
                  {!isInPreStartCountdown && (
                    <View style={styles.bottomControls}>
                      {!hasStartedPlaying && (
                        <>
                          <View style={styles.musicToggleRow}>
                            <View style={styles.musicToggleLabel}>
                              <Music size={20} color={COLORS.white} />
                            </View>
                            <Switch
                              value={isAudioEnabled}
                              onValueChange={handleAudioToggle}
                              trackColor={{ false: 'rgba(255, 255, 255, 0.3)', true: COLORS.primary }}
                              thumbColor={isAudioEnabled ? COLORS.white : '#f4f3f4'}
                            />
                          </View>
                        </>
                      )}
                      <View style={styles.startButtonContainer}>
                        <TouchableOpacity
                          style={styles.startButton}
                          onPress={handlePlayPause}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.startButtonText}>
                            {isPlaying ? 'Pause' : (hasStartedPlaying ? 'Continue' : 'Start')}
                          </Text>
                        </TouchableOpacity>
                      </View>

                      {hasStartedPlaying && (
                        <View style={styles.progressBarContainer}>
                          <View
                            style={[
                              styles.progressBarBackground,
                              { backgroundColor: 'rgba(255, 255, 255, 0.3)' }
                            ]}
                          >
                            <Animated.View
                              style={[
                                styles.progressBarFill,
                                {
                                  width: progressAnim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: ['0%', '100%'],
                                  }),
                                  backgroundColor: COLORS.white
                                }
                              ]}
                            />
                          </View>
                        </View>
                      )}
                    </View>
                  )}
                </View>
              </View>

                                                         {/* Audio Selection */}
              


            </>
          )}
        </View>
          </GestureDetector>
      </Modal>
      
      {/* Refs registered via TourRefRegistry */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 6,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spacer: {
    width: 36,
  },
  greetingContainer: {
    marginTop: 0,
  },
  greetingCaption: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 13,
    letterSpacing: 0.2,
    color: '#8A7480',
    marginBottom: 5,
  },
  greetingLine: {
    fontFamily: APP_FONTS.serif,
    fontSize: 31,
    lineHeight: 35,
    letterSpacing: -0.4,
    color: APP_COLORS.ink,
  },
  greetingAccent: {
    fontFamily: APP_FONTS.serifItalic,
  },
  tagFilterContainer: {
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 18,
  },
  tagFilterList: {
    gap: 8,
    paddingRight: 22,
  },
  tagFilterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E7D9DF',
    backgroundColor: 'rgba(255,255,255,0.6)',
    marginRight: 8,
  },
  tagFilterText: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 13.5,
    color: '#6E6168',
  },
  tagFilterTextSelected: {
    color: '#F8F4ED',
  },
  videoListContainer: {
    flex: 1,
  },
  videoList: {
    paddingHorizontal: 22,
    paddingBottom: 40,
    gap: 12,
  },
  videoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 18,
    paddingVertical: 13,
    paddingHorizontal: 14,
    shadowColor: APP_COLORS.ink,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 2,
  },
  iconRing: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconTile: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoInfo: {
    flex: 1,
    minWidth: 0,
  },
  videoTitle: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 15.5,
    color: APP_COLORS.ink,
  },
  videoDescription: {
    fontFamily: APP_FONTS.sans,
    fontSize: 12.5,
    lineHeight: 17,
    color: '#6F6560',
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  metaText: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 11,
    color: '#A89F97',
  },
  playAffordance: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoMeta: {
    alignItems: 'flex-end',
  },
  durationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  duration: {
    fontSize: 12,
    marginLeft: 4,
  },
  audioIndicator: {
    padding: 4,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '500',
  },
  modalContainer: {
    flex: 1,
  },
  videoContainer: {
    flex: 1,
    position: 'relative',
    margin: 20,
    borderRadius: 32,
    overflow: 'hidden',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 12,
  },
  videoWrapper: {
    flex: 1,
    borderRadius: 32,
    overflow: 'hidden',
  },
  videoSurface: {
    flex: 1,
    borderRadius: 32,
    overflow: 'hidden',
  },
  preloadVideo: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  video: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  videoPreviewDimmed: {
    opacity: 0.5,
  },
  countdownOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 44, 62, 0.55)',
    borderRadius: 32,
    zIndex: 2,
  },
  countdownText: {
    fontSize: 96,
    fontWeight: '700',
    color: COLORS.white,
    textShadowColor: 'rgba(0, 0, 0, 0.45)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  durationPickerOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 44, 62, 0.35)',
    borderRadius: 32,
  },
  durationPickerCard: {
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
  },
  durationPickerTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
    letterSpacing: 0.3,
  },
  durationChipsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  durationChipTouchable: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  durationChip: {
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    minWidth: 88,
    alignItems: 'center',
  },
  durationChipSelected: {
    borderColor: 'rgba(255, 255, 255, 0.65)',
  },
  durationChipText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  durationChipTextSelected: {
    color: COLORS.white,
  },
  videoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
    padding: 20,
    borderRadius: 32,
  },
  topControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 23,
    paddingHorizontal: 15,
  },
  helpButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: -30,
    marginTop: 10,
  },
  darkModeToggle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  modalCloseButton: {
    alignSelf: 'flex-end',
    padding: 8,
  },
  modalCloseButtonLeft: {
    alignSelf: 'flex-start',
    padding: 8,
    marginTop: 10,
    marginLeft: -25,
  },
  bottomControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: 20,
  },
  startButtonContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  progressBarContainer: {
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  progressBarBackground: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 2,
  },
  musicToggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  musicToggleLabel: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  startButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 12,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  startButtonText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  pauseButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  videoInfoContainer: {
    padding: 20,
    backgroundColor: COLORS.cardBackground,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 16,
  },
  modalMeta: {
    flexDirection: 'row',
    gap: 20,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  audioSelectionContainer: {
    padding: 20,
    backgroundColor: 'transparent',
  },
  audioSelectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  audioOptionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  audioOption: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  audioOptionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  previewIndicator: {
    position: 'absolute',
    bottom: -20,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  previewText: {
    fontSize: 12,
    color: COLORS.primary,
    fontStyle: 'italic',
  },

});
