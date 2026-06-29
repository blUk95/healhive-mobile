import React, { useState, useEffect, useRef, useMemo } from "react";
import { StyleSheet, Text, View, TouchableOpacity, Modal, TextInput, Keyboard, Platform, Animated as RNAnimated, Easing, Share, Image } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { COLORS, getThemedColors, isColorDark } from "@/constants/colors";
import { MIN_TAP_TARGET, getHitSlop } from "@/src/ui/layout";
import { useStore } from "@/store";
import { Star, Check, Share as ShareIcon } from 'lucide-react-native';
import ViewShot from 'react-native-view-shot';
import { Asset } from 'expo-asset';
import { createAudioPlayer } from 'expo-audio';
import { getDaysSinceSurgery } from "@/utils/date";
import { getMostRecentSurgery } from "@/types/injuries";
import { getDailyCheckInQuote } from "@/utils/messages";
import { MoodScale } from "@/components/app/MoodScale";
import { APP_COLORS, APP_FONTS, APP_RADIUS } from "@/constants/appTheme";
import Animated, { FadeIn, Easing as ReanimatedEasing } from "react-native-reanimated";

// Icons removed for minimalist full-screen prompt

interface MoodOption {
  value: number;
  emoji: string;
  label: string;
}

interface DailyPromptProps {
  period?: 'morning' | 'evening';
  /** When true, completing or skipping also sets hasCompletedFirstCheckIn (post-onboarding first check-in). */
  isFirstCheckInAfterOnboarding?: boolean;
  /** Called when save/skip completes the first-check-in flow so route `beforeRemove` can skip duplicate store work. */
  onFirstCheckInFlowHandled?: () => void;
}

const MOOD_OPTIONS: MoodOption[] = [
  { value: 1, emoji: "😭", label: "Very Low" },
  { value: 2, emoji: "😢", label: "Low" },
  { value: 3, emoji: "😐", label: "Okay" },
  { value: 4, emoji: "😄", label: "Good" },
  { value: 5, emoji: "🤩", label: "Great" }
];

const MORNING_GREETINGS = [
  "Good morning, how are you feeling as you begin today?",
  "How's your energy this morning?",
  "Rise and shine, how do you feel?",
  "Before the day gets busy, how are you feeling?",
  "As you step into today, where's your head and heart?"
];

const EVENING_GREETINGS = [
  "How are you feeling as the day comes to a close?",
  "Reflecting on today, what's your mood?",
  "The day's winding down, how do you feel?",
  "How's your mind and body this evening?",
  "End of day check-in: how are you doing?",
  "As you settle in for rest, how are you feeling?"
];

const MORNING_BG_COLORS = [
  '#FFE4B5',
  '#FFF3C4',
  '#FFFFD3',
  '#FFFFE2',
  '#DAF0EC',
  '#FFEAAA',
  '#FFF9BB',
  '#FFFFCE',
  '#FFE1A2',
] as const;

const EVENING_BG_COLORS = [
  '#102C3E',
  '#077070',
  '#D08C60',
  '#DF9B6F',
  '#EEAA7E',
  '#F4A261',
  '#E07A5F',
  '#EF8B6E',
  '#FF9C7D',
  '#996478',
  '#A87387',
  '#B78296',
  '#C691A5',
  '#D5A0B4',
] as const;

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/** Random pick (unchanged) rendered as a soft two-stop gradient: the picked
 *  colour → its neighbour in the same period array. */
function pickGradientForPeriod(
  period: NonNullable<DailyPromptProps['period']>
): readonly [string, string] {
  const arr =
    period === 'morning' ? MORNING_BG_COLORS :
    period === 'evening' ? EVENING_BG_COLORS : null;
  if (!arr) return [COLORS.background, COLORS.background] as const;
  const i = Math.floor(Math.random() * arr.length);
  return [arr[i], arr[(i + 1) % arr.length]] as const;
}

function pickGreetingForPeriod(period: NonNullable<DailyPromptProps['period']>): string {
  if (period === 'morning') return pickRandom(MORNING_GREETINGS);
  if (period === 'evening') return pickRandom(EVENING_GREETINGS);
  return 'How are you feeling?';
}

export const DailyPrompt: React.FC<DailyPromptProps> = ({
  period = 'morning',
  isFirstCheckInAfterOnboarding = false,
  onFirstCheckInFlowHandled,
}) => {
  const insets = useSafeAreaInsets();
  // Select only needed fields/actions to avoid returning the entire store (prevents re-render loops)
  const surgeryDate = useStore((s) => s.surgeryDate);
  const injuries = useStore((s) => s.injuries);
  const addMood = useStore((s) => s.addMood);
  const setLastDailyPromptDate = useStore((s) => s.setLastDailyPromptDate);
  const setCurrentDailyQuote = useStore((s) => s.setCurrentDailyQuote);
  const markDailyPromptShown = useStore((s) => s.markDailyPromptShown);
  const markLowMoodPromptShown = useStore((s) => s.markLowMoodPromptShown);
  const addFavoriteQuote = useStore((s) => s.addFavoriteQuote);
  const removeFavoriteQuote = useStore((s) => s.removeFavoriteQuote);
  const isQuoteFavorited = useStore((s) => s.isQuoteFavorited);
  const [selectedMood, setSelectedMood] = useState<number>(3);
  const [note, setNote] = useState("");
  const [currentQuote] = useState(() => getDailyCheckInQuote());
  const isFavorited = currentQuote ? isQuoteFavorited(currentQuote) : false;
  const [showAddedMessage, setShowAddedMessage] = useState(false);
  const [[bgColor, bgColor2]] = useState(() => pickGradientForPeriod(period));

  // Branch foreground colours on the ACTUAL background luminance (evening bg is random and often light).
  const darkBg = isColorDark(bgColor);
  const fgPrimary = darkBg ? '#FFFFFF' : COLORS.text;
  const fgSecondary = darkBg ? 'rgba(255,255,255,0.85)' : COLORS.textSecondary;
  const fgIcon = darkBg ? '#FFFFFF' : '#1F1F1F';
  const [greeting] = useState(() => pickGreetingForPeriod(period));
  const [isSharing, setIsSharing] = useState(false);
  const [sharePreviewUri, setSharePreviewUri] = useState<string | null>(null);
  const visibleShareRef = useRef<ViewShot | null>(null);
  const [hideChrome, setHideChrome] = useState(false);
  const isClosingRef = useRef(false);
  const [isClosing, setIsClosing] = useState(false);
  // Use relative path for Metro static resolution during ViewShot capture
  const SHARE_LOGO = require('../assets/images/HH_Logo_with_text.png');
  const [logoReady, setLogoReady] = useState(false);
  const [logoMounted, setLogoMounted] = useState(false);
  const [noteInputFocused, setNoteInputFocused] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // Mellow animation values
  const [moodSectionTranslateY] = useState(new RNAnimated.Value(100));
  const [moodSectionOpacity] = useState(new RNAnimated.Value(0));

  const themedColors = getThemedColors();
  
  const mostRecentSurgery = useMemo(
    () => getMostRecentSurgery(injuries),
    [injuries]
  );
  const effectiveSurgeryDate = mostRecentSurgery?.date ?? surgeryDate;
  const daysSinceSurgery = effectiveSurgeryDate ? getDaysSinceSurgery(effectiveSurgeryDate) : 0;

  /** Match FirstCheckInModal: only mark the daily window when the current clock is in that window (scheduled flow always matches). */
  const maybeMarkDailyPromptForPeriod = () => {
    if (!isFirstCheckInAfterOnboarding) {
      markDailyPromptShown(period);
      return;
    }
    const hour = new Date().getHours();
    const inMorning = hour >= 5 && hour < 12;
    const inEvening = hour >= 18 && hour <= 23;
    if (period === 'morning' && inMorning) markDailyPromptShown(period);
    else if (period === 'evening' && inEvening) markDailyPromptShown(period);
  };

  const applyFirstCheckInCompletion = () => {
    if (isFirstCheckInAfterOnboarding) {
      try {
        // Use store API merge — avoids reading action fields from useSyncExternalStore snapshots
        // (Hermes could throw if a snapshot omitted setIsFirstOpenAfterOnboarding).
        useStore.setState({
          hasCompletedFirstCheckIn: true,
          isFirstOpenAfterOnboarding: false,
        });
      } catch {}
    }
  };

  const dismissPrompt = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.dismissAll();
    }
  };

  // Preload share logo and reset ephemeral UI when the modal route mounts (no bg/greeting/quote — first paint is synchronous).
  useEffect(() => {
    setLogoReady(false);
    Asset.loadAsync(SHARE_LOGO).then(() => setLogoReady(true)).catch(() => setLogoReady(true));
    isClosingRef.current = false;
    setIsClosing(false);
    setNote('');
    setNoteInputFocused(false);
    setKeyboardHeight(0);
  }, []);

  useEffect(() => {
    setCurrentDailyQuote(currentQuote);
  }, [currentQuote, setCurrentDailyQuote]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const onShow = (e: { endCoordinates: { height: number } }) =>
      setKeyboardHeight(e.endCoordinates.height);
    const onHide = () => setKeyboardHeight(0);
    const subShow = Keyboard.addListener(showEvent, onShow);
    const subHide = Keyboard.addListener(hideEvent, onHide);
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, []);

  // Mood section entrance
  useEffect(() => {
    console.log('DailyPrompt: Starting entrance animation');
    try {
      moodSectionTranslateY.setValue(100);
      moodSectionOpacity.setValue(0);

      if (Platform.OS !== 'web') {
        // Mood section animation - different for morning vs evening
        let moodAnimation;
        if (period === 'morning') {
          // Morning: bouncy pop animation
          moodAnimation = RNAnimated.parallel([
            RNAnimated.timing(moodSectionTranslateY, {
              toValue: 0,
              duration: 300,
              delay: 600,
              easing: Easing.out(Easing.back(1.2)), // Bouncy pop
              useNativeDriver: true,
            }),
            RNAnimated.timing(moodSectionOpacity, {
              toValue: 1,
              duration: 250,
              delay: 600,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            })
          ]);
        } else {
          // Evening: smooth fade in
          moodAnimation = RNAnimated.parallel([
            RNAnimated.timing(moodSectionTranslateY, {
              toValue: 0,
              duration: 500,
              delay: 800,
              easing: Easing.out(Easing.cubic), // Smooth and mellow
              useNativeDriver: true,
            }),
            RNAnimated.timing(moodSectionOpacity, {
              toValue: 1,
              duration: 600,
              delay: 800,
              easing: Easing.out(Easing.cubic), // Gentle fade
              useNativeDriver: true,
            })
          ]);
        }

        moodAnimation.start();
      } else {
        // On web, set values directly to avoid performance issues
        moodSectionTranslateY.setValue(0);
        moodSectionOpacity.setValue(1);
        console.log('DailyPrompt: Web values set directly');
      }
    } catch (error) {
      console.error('Error in DailyPrompt animation:', error);
      // Fallback to direct values if animation fails
      try {
        moodSectionTranslateY.setValue(0);
        moodSectionOpacity.setValue(1);
      } catch (fallbackError) {
        console.error('Error in animation fallback:', fallbackError);
      }
    }
  }, [period, moodSectionTranslateY, moodSectionOpacity]);

  const toggleFavorite = () => {
    try {
      if (!currentQuote) return;
      if (isQuoteFavorited(currentQuote)) {
        removeFavoriteQuote(currentQuote);
      } else {
        addFavoriteQuote(currentQuote);
        // Show confirmation message
        setShowAddedMessage(true);
        setTimeout(() => {
          setShowAddedMessage(false);
        }, 2000);
      }
    } catch (error) {
      console.error('Error toggling favorite quote:', error);
    }
  };

  const handleShare = async () => {
    try {
      if (!currentQuote || isSharing) return;
      setIsSharing(true);
      // Ensure logo asset is loaded before capture (important for ViewShot)
      try { 
        await Asset.loadAsync(SHARE_LOGO); 
        setLogoReady(true);
      } catch {}
      // Hide UI chrome (buttons, badges) for a clean capture and show footer logo
      setHideChrome(true);
      setLogoMounted(false);
      // Wait two frames to ensure layout updates are committed, then a short timeout for image to mount
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      // Wait until logo image fires onLoad or fallback after 500ms
      const waitUntil = async (cond: () => boolean, timeoutMs = 500) => {
        const start = Date.now();
        while (!cond()) {
          if (Date.now() - start > timeoutMs) break;
          await new Promise((r) => setTimeout(r, 50));
        }
      };
      await waitUntil(() => logoMounted === true);
      const uri = await visibleShareRef.current?.capture?.();
      if (!uri) {
        setHideChrome(false);
        setIsSharing(false);
        return;
      }
      setSharePreviewUri(uri);
      // Restore UI chrome immediately after capture
      setHideChrome(false);
    } catch (error) {
      console.error('Error capturing quote image:', error);
      setHideChrome(false);
      setIsSharing(false);
    }
  };

  const handleShareConfirm = async () => {
    try {
      if (!sharePreviewUri) return;
      await Share.share({
        url: sharePreviewUri,
        message: 'Shared from HealHive',
        title: 'HealHive Quote',
      });
    } catch (error) {
      console.error('Error sharing quote image:', error);
    } finally {
      setSharePreviewUri(null);
      setIsSharing(false);
      setHideChrome(false);
    }
  };

  const handleShareCancel = () => {
    setSharePreviewUri(null);
    setIsSharing(false);
    setHideChrome(false);
  };

  const dismissNoteExpanded = () => {
    Keyboard.dismiss();
    setNoteInputFocused(false);
  };

  const handleSaveMood = () => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    setIsClosing(true);
    onFirstCheckInFlowHandled?.();
    const moodOption = MOOD_OPTIONS.find(option => option.value === selectedMood);
    if (!moodOption) {
      console.error('No mood option found for value:', selectedMood);
      applyFirstCheckInCompletion();
      dismissPrompt();
      return;
    }
    
    try {
      playMoodDingSound();
      addMood({
        moodValue: selectedMood,
        moodEmoji: moodOption.emoji,
        note: note.trim() || null,
        createdAt: new Date().toISOString()
      });
      
      // Mark daily prompt as shown for today
      setLastDailyPromptDate(new Date().toISOString());
      try {
        maybeMarkDailyPromptForPeriod();
      } catch {}

      let openedLowMoodPrompt = false;
      try {
        const state = useStore.getState();
        const isFirstCheckIn =
          state.isFirstOpenAfterOnboarding || !state.hasCompletedFirstCheckIn;
        const isTourActive = state.isTourVisible;

        if (!isFirstCheckIn && !isTourActive && selectedMood <= 2) {
          const todayStr = new Date().toDateString();
          if (state.lowMoodPromptDate !== todayStr) {
            markLowMoodPromptShown();
            router.replace({
              pathname: "/low-mood-prompt",
              params: {
                mood_value: String(selectedMood),
                source: "daily_prompt",
              },
            });
            openedLowMoodPrompt = true;
          }
        }
      } catch {
        // Never block save; fall through to dismiss daily prompt
      }

      applyFirstCheckInCompletion();

      if (!openedLowMoodPrompt) {
        console.log("Mood saved successfully, closing modal");
        dismissPrompt();
      }
    } catch (error) {
      console.error('Error saving mood:', error);
      try {
        applyFirstCheckInCompletion();
        dismissPrompt();
      } catch (closeError) {
        console.error('Error closing modal after save error:', closeError);
      }
    }
  };
  
  const playMoodDingSound = async () => {
    try {
      const player = createAudioPlayer(require('@/assets/audio/effects/mood-ding.m4a'));
      player.play();
      const sub = player.addListener('playbackStatusUpdate', (status) => {
        if (status.didJustFinish) {
          sub.remove();
          player.remove();
        }
      });
    } catch (error) {
      console.log('Error playing mood ding sound:', error);
    }
  };

  const handleSkip = () => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    setIsClosing(true);
    onFirstCheckInFlowHandled?.();
    try {
      // Mark daily prompt as shown for today even if skipped
      setLastDailyPromptDate(new Date().toISOString());
      try {
        maybeMarkDailyPromptForPeriod();
      } catch {}
      applyFirstCheckInCompletion();
      
      console.log('Daily prompt skipped, closing modal');
      dismissPrompt();
    } catch (error) {
      console.error('Error skipping prompt:', error);
      try {
        applyFirstCheckInCompletion();
        dismissPrompt();
      } catch (closeError) {
        console.error('Error closing modal after skip error:', closeError);
      }
    }
  };

  useEffect(() => {
    if (!__DEV__) return;
    console.log('[DailyPrompt] visibility', {
      visible: true,
      isClosing,
      backdropOpacityNative: 'route-native',
    });
  }, [isClosing]);

  return (
    <View style={styles.modalContainer} pointerEvents="box-none">
      {/* Bottom-sheet gradient (picked colour → neighbour) */}
      <LinearGradient
        colors={[bgColor, bgColor2]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {/* Grab handle */}
      <View style={styles.grabHandle} pointerEvents="none">
        <View
          style={[
            styles.grabBar,
            { backgroundColor: darkBg ? 'rgba(255,255,255,0.5)' : 'rgba(16,44,62,0.25)' },
          ]}
        />
      </View>
      <ViewShot
          ref={visibleShareRef}
          options={{ format: 'png', quality: 1, result: 'tmpfile' }}
          style={{ flex: 1, alignSelf: 'stretch' }}
        >
          <View style={styles.animatedContentContainer}>
          <Animated.View
            entering={FadeIn.duration(700).easing(ReanimatedEasing.out(ReanimatedEasing.quad))}
            style={styles.container}
          >
            <View style={{ paddingTop: Math.max(insets.top + 20, 60) }} />
            
            {/* Star button positioned at top right */}
            {!hideChrome && (
              <TouchableOpacity 
                style={styles.topRightStar} 
                onPress={toggleFavorite} 
                activeOpacity={0.8}
                hitSlop={getHitSlop()}
                accessibilityRole="button"
                accessibilityLabel={isFavorited ? "Remove from favorites" : "Add to favorites"}
              >
                <Star size={24} color={isFavorited ? COLORS.primary : fgIcon} fill={isFavorited ? COLORS.primary : 'transparent'} />
              </TouchableOpacity>
            )}
            {/* Share button near top right */}
            {!hideChrome && (
              <TouchableOpacity 
                style={styles.topRightShare} 
                onPress={handleShare} 
                activeOpacity={0.8} 
                disabled={isSharing}
                hitSlop={getHitSlop()}
                accessibilityRole="button"
                accessibilityLabel="Share quote"
              >
                <ShareIcon size={22} color={fgIcon} />
              </TouchableOpacity>
            )}
            
            {/* Added confirmation message */}
            {showAddedMessage && !hideChrome && (
              <View style={styles.addedMessage}>
                <Check size={16} color={COLORS.white} />
                <Text style={styles.addedText}>Added to your quotes</Text>
              </View>
            )}

            {/* Removed hidden share composition view; capture the visible prompt instead */}

            {!hideChrome ? (
              <KeyboardAwareScrollView
                style={styles.dailyPromptScroll}
                contentContainerStyle={[
                  styles.dailyPromptScrollContent,
                  { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 },
                ]}
                extraScrollHeight={20}
                enableOnAndroid
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                showsVerticalScrollIndicator={false}
              >
                <View style={[styles.quoteContainer]}>
                  <Text style={[styles.messageText, { color: fgPrimary }]}>{currentQuote.quote}</Text>
                  {currentQuote.author &&
                  currentQuote.author.toLowerCase() !== 'anonymous' &&
                  currentQuote.author.toLowerCase() !== 'unknown' &&
                  currentQuote.author.toLowerCase() !== 'anon' &&
                  currentQuote.author.toLowerCase() !== 'unknown author' ? (
                    <Text style={[styles.authorText, { color: fgSecondary }]}>{currentQuote.author}</Text>
                  ) : null}
                </View>

                <RNAnimated.View
                  style={[
                    styles.moodSection,
                    {
                      opacity: moodSectionOpacity,
                      transform: [{ translateY: moodSectionTranslateY }],
                    },
                  ]}
                  pointerEvents={isClosing ? 'none' : 'auto'}
                >
                  <Text style={[styles.moodTitle, { color: fgPrimary }]}>{greeting}</Text>
                  <MoodScale
                    value={selectedMood}
                    onValueChange={setSelectedMood}
                    darkBg={darkBg}
                    disabled={isClosing}
                  />
                  {noteInputFocused ? (
                    <View style={styles.noteInputSpacer} />
                  ) : (
                    <TextInput
                      style={[
                        styles.noteInput,
                        period === 'evening' && styles.noteInputEvening,
                      ]}
                      placeholder="Add a note (optional)"
                      placeholderTextColor={
                        period === 'evening'
                          ? 'rgba(255, 255, 255, 0.75)'
                          : COLORS.textSecondary
                      }
                      value={note}
                      onChangeText={setNote}
                      multiline
                      numberOfLines={3}
                      textAlignVertical="top"
                      editable={!isClosing}
                      onFocus={() => {
                        if (!isClosing) setNoteInputFocused(true);
                      }}
                      accessibilityLabel="Optional note"
                    />
                  )}
                  <TouchableOpacity
                    style={[
                      styles.saveButton,
                      styles.dailyPromptSaveButton,
                      darkBg ? styles.saveButtonOnDark : styles.saveButtonOnLight,
                    ]}
                    onPress={handleSaveMood}
                    activeOpacity={0.85}
                    disabled={isClosing}
                    accessibilityRole="button"
                    accessibilityLabel="Save check-in"
                  >
                    <Text
                      style={[
                        styles.saveButtonText,
                        darkBg ? styles.saveButtonTextOnDark : styles.saveButtonTextOnLight,
                      ]}
                    >
                      Save check-in
                    </Text>
                  </TouchableOpacity>
                </RNAnimated.View>
              </KeyboardAwareScrollView>
            ) : (
              <View style={[styles.mainContent, styles.mainContentShare]}>
                <View style={[styles.quoteContainer, styles.quoteContainerShare]}>
                  <Text style={[styles.messageText, { color: fgPrimary }]}>{currentQuote.quote}</Text>
                  {currentQuote.author &&
                  currentQuote.author.toLowerCase() !== 'anonymous' &&
                  currentQuote.author.toLowerCase() !== 'unknown' &&
                  currentQuote.author.toLowerCase() !== 'anon' &&
                  currentQuote.author.toLowerCase() !== 'unknown author' ? (
                    <Text style={[styles.authorText, { color: fgSecondary }]}>{currentQuote.author}</Text>
                  ) : null}
                </View>
              </View>
            )}
            {hideChrome && logoReady && (
              <View style={[styles.shareFooter]}>
                <Image source={SHARE_LOGO} style={styles.shareAppIcon} resizeMode="contain" onLoad={() => setLogoMounted(true)} />
              </View>
            )}
            {noteInputFocused && !hideChrome && (
              <View
                style={[
                  styles.noteExpandedPanel,
                  {
                    bottom:
                      20 +
                      (keyboardHeight > 0 ? keyboardHeight : insets.bottom),
                  },
                ]}
              >
                <View style={styles.noteExpandedInner}>
                  <View style={styles.noteExpandedToolbar}>
                    <TouchableOpacity
                      onPress={dismissNoteExpanded}
                      hitSlop={getHitSlop()}
                      accessibilityRole="button"
                      accessibilityLabel="Done editing note"
                    >
                      <Text style={styles.noteExpandedDoneText}>Done</Text>
                    </TouchableOpacity>
                  </View>
                  <TextInput
                    style={styles.noteExpandedTextInput}
                    placeholder="Add a note (optional)"
                    placeholderTextColor={COLORS.textSecondary}
                    value={note}
                    onChangeText={setNote}
                    multiline
                    numberOfLines={5}
                    textAlignVertical="top"
                    editable={!isClosing}
                    autoFocus
                    onBlur={() => setNoteInputFocused(false)}
                    accessibilityLabel="Optional note"
                  />
                </View>
              </View>
            )}
          </Animated.View>
        </View>
        </ViewShot>
      {/* Share Preview Modal */}
      {sharePreviewUri && (
        <Modal
          visible={!!sharePreviewUri}
          animationType="fade"
          transparent={true}
          onRequestClose={handleShareCancel}
        >
          <View style={styles.sharePreviewContainer}>
            <View style={styles.sharePreviewBackdrop} />
            <View style={styles.sharePreviewContent}>
              <Text style={styles.sharePreviewTitle}>Share Quote</Text>
              <Image source={{ uri: sharePreviewUri }} style={styles.sharePreviewImage} />
              <View style={styles.sharePreviewButtons}>
                <TouchableOpacity 
                  style={styles.shareCancelButton} 
                  onPress={handleShareCancel}
                  accessibilityRole="button"
                  accessibilityLabel="Cancel share"
                >
                  <Text style={styles.shareCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.shareConfirmButton} 
                  onPress={handleShareConfirm}
                  accessibilityRole="button"
                  accessibilityLabel="Share quote"
                >
                  <Text style={styles.shareConfirmText}>Share</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
  },
  grabHandle: {
    position: 'absolute',
    top: 8,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 20,
  },
  grabBar: {
    width: 40,
    height: 5,
    borderRadius: 3,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  animatedContentContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  closeButton: {
    padding: 8,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: COLORS.text,
    marginLeft: 8,
  },
  placeholder: {
    width: 40,
  },
  mainContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingTop: 120,
  },
  dailyPromptScroll: {
    flex: 1,
    alignSelf: 'stretch',
  },
  dailyPromptScrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  mainContentShare: {
    paddingTop: 0,
  },
  quoteContainer: {
    alignItems: 'center',
    marginBottom: 48,
    maxWidth: 320,
  },
  quoteContainerShare: {
    marginBottom: 0,
    maxWidth: 480,
  },
  topRightStar: {
    position: 'absolute',
    top: 60,
    right: 20,
    padding: 12,
    zIndex: 10,
    minWidth: MIN_TAP_TARGET,
    minHeight: MIN_TAP_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topRightShare: {
    position: 'absolute',
    top: 62,
    right: 62,
    padding: 12,
    zIndex: 10,
    minWidth: MIN_TAP_TARGET,
    minHeight: MIN_TAP_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addedMessage: {
    position: 'absolute',
    top: 110,
    right: 20,
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    zIndex: 10,
  },
  addedText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '500',
  },
  shareCardWrapper: {
    position: 'absolute',
    width: 1080,
    height: 1350,
    opacity: 0.01,
    left: 0,
    top: 0,
    zIndex: -1,
  },
  shareCard: {
    flex: 1,
    paddingHorizontal: 120,
    paddingTop: 240,
    paddingBottom: 160,
    justifyContent: 'space-between',
  },
  shareCardContent: {
    alignItems: 'center',
  },
  shareQuoteText: {
    fontSize: 60,
    lineHeight: 88,
    textAlign: 'center',
    fontStyle: 'italic',
    color: COLORS.text,
  },
  shareAuthorText: {
    fontSize: 36,
    marginTop: 24,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  shareEveningText: {
    color: COLORS.white,
  },
  shareFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 80,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  shareFooterOverlay: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    marginHorizontal: 40,
  },
  shareAppIcon: {
    width: 200,
    height: 200,
    borderRadius: 12,
  },
  shareBrand: {
    fontSize: 40,
    fontWeight: '700',
    color: COLORS.text,
  },
  sharePreviewContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sharePreviewBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  sharePreviewContent: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: 20,
    padding: 20,
    margin: 20,
    alignItems: 'center',
    maxWidth: '90%',
  },
  sharePreviewTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 16,
  },
  sharePreviewImage: {
    width: 200,
    height: 250,
    borderRadius: 12,
    marginBottom: 20,
  },
  sharePreviewButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  shareCancelButton: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
    minHeight: MIN_TAP_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shareCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  shareConfirmButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
    minHeight: MIN_TAP_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shareConfirmText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
  },
  messageText: {
    fontFamily: APP_FONTS.serifItalic,
    fontSize: 24,
    color: COLORS.text,
    lineHeight: 35,
    textAlign: "center",
    marginBottom: 12,
  },
  authorText: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  moodSection: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 340,
  },
  moodTitle: {
    fontFamily: APP_FONTS.serif,
    fontSize: 24,
    color: COLORS.text,
    lineHeight: 30,
    marginBottom: 26,
    textAlign: "center",
  },
  moodSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "center",
    marginBottom: 20,
  },
  noteInput: {
    alignSelf: 'stretch',
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(16, 44, 62, 0.08)',
    borderRadius: 14,
    padding: 16,
    marginTop: 24,
    marginBottom: 4,
    minHeight: 74,
    width: '100%',
    maxWidth: 340,
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 15,
    color: COLORS.text,
  },
  noteInputEvening: {
    color: COLORS.white,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  noteInputSpacer: {
    alignSelf: 'stretch',
    minHeight: 80,
    marginTop: 16,
    marginBottom: 4,
    width: '100%',
    maxWidth: 320,
  },
  noteExpandedPanel: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 1000,
    elevation: 12,
  },
  noteExpandedInner: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 18,
    minHeight: 200,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
  },
  noteExpandedToolbar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 10,
  },
  noteExpandedDoneText: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.primary,
  },
  noteExpandedTextInput: {
    minHeight: 140,
    fontSize: 16,
    color: COLORS.text,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 14,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dailyPromptSaveButton: {
    alignSelf: 'stretch',
    width: '100%',
    maxWidth: 340,
    marginTop: 18,
    flex: 0,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    backgroundColor: COLORS.background,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  buttons: {
    flexDirection: "row",
    gap: 12,
  },
  skipButton: {
    flex: 1,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    minHeight: MIN_TAP_TARGET,
    justifyContent: 'center',
  },
  skipButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  saveButton: {
    flex: 2,
    borderRadius: APP_RADIUS.control,
    height: 54,
    paddingHorizontal: 16,
    alignItems: "center",
    minHeight: MIN_TAP_TARGET,
    justifyContent: 'center',
    boxShadow: '0 12px 26px -10px rgba(16, 44, 62, 0.45)',
  },
  saveButtonOnLight: {
    backgroundColor: APP_COLORS.teal,
  },
  saveButtonOnDark: {
    backgroundColor: APP_COLORS.cream,
  },
  saveButtonText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 16,
  },
  saveButtonTextOnLight: {
    color: APP_COLORS.cream,
  },
  saveButtonTextOnDark: {
    color: APP_COLORS.teal,
  },
});