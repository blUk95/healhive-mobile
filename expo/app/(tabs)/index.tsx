import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
  Text, 
  View, 
  ScrollView, 
  TouchableOpacity, 
  StyleSheet,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { Calendar, Heart, Gift, Sprout, Footprints, Brain, Trophy, Plus, Sun, Sunset, Activity, ChevronRight, User, BarChart2, BookOpen, Wind, Sparkles, MessageCircle } from 'lucide-react-native';
import { DiscordMarkIcon } from '@/components/DiscordMarkIcon';
import { SPACING } from '@/src/ui/spacing';
import { TYPOGRAPHY } from '@/src/ui/typography';

import { useStore } from '@/store';
import { getDaysSinceSurgery, getTimeSinceSurgeryMessage } from '@/utils/date';
import { getPersonalisedSummary } from '@/utils/messages';
import { ActivityModal } from '@/components/ActivityModal';
import { PersonalizedGreeting } from '@/components/PersonalizedGreeting';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { MilestoneCelebration } from '@/components/MilestoneCelebration';
import { HomeArticlesCarousel } from '@/components/HomeArticlesCarousel';
import { AppBackground } from '@/components/app/AppBackground';
import { ProgressNodes } from '@/components/app/ProgressNodes';
import { useTourRefs } from '@/components/TourRefRegistry';
import { Milestone } from '@/types';
import {
  getMostRecentSurgery,
  resolveEntryType,
} from '@/types/injuries';
import { logger } from '@/utils/logger';
import { COLORS } from '@/constants/colors';
import { APP_COLORS, APP_FONTS, APP_RADIUS } from '@/constants/appTheme';
import { withinWindow } from '@/components/DailyPromptController';

const hasValidRecoveryEventDate = (date: string | null | undefined): boolean => {
  if (!date) return false;
  return !Number.isNaN(new Date(date).getTime());
};

const HomeScreen = () => {

  const router = useRouter();
  const isTourVisible = useStore((s) => s.isTourVisible);
  const currentTourStepStore = useStore((s) => s.currentTourStep);
  const isFirstOpenAfterOnboarding = useStore((s) => s.isFirstOpenAfterOnboarding);
  const injuries = useStore((s) => s.injuries);

  const { 
    surgeryDate,
    surgeryType,
    isOnboardingComplete, 
    milestones,
    dailyActivityCount,
    incrementDailyActivityCount,
    resetDailyActivityCount,
    userName,
    onboardingData,
    surgeryPromptDismissed,
    setSurgeryPromptDismissed,
    hasCompletedFirstCheckIn,
    setHasCompletedFirstCheckIn,
    setIsFirstOpenAfterOnboarding,
    markDailyPromptShown,
    dailyShuffleCount,
    lastShuffleResetDate,
    currentDailyTask,
    shuffleDailyTask,
    resetDailyShuffleCount,
    hasSeenAppTour,
    setIsTourVisible,
  } = useStore();

  const [isLoading, setIsLoading] = useState(true);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [celebrationData, setCelebrationData] = useState<{
    visible: boolean;
    milestone: Milestone | null;
    daysSinceSurgery: number;
  }>({ visible: false, milestone: null, daysSinceSurgery: 0 });

  useEffect(() => {
    if (__DEV__) console.log('[HomeScreen] mounted');
    return () => {
      if (__DEV__) console.log('[HomeScreen] unmounted');
    };
  }, []);

  useEffect(() => {
    if (!__DEV__) return;
    console.log('[HomeScreen] snapshot', {
      isLoading,
      showActivityModal,
      celebrationOpen: celebrationData.visible,
      hasCelebrationMilestone: !!celebrationData.milestone,
      isTourVisible,
      currentTourStepStore,
      hasCompletedFirstCheckIn,
      hasSeenAppTour,
      isFirstOpenAfterOnboarding,
    });
  }, [
    isLoading,
    showActivityModal,
    celebrationData.visible,
    celebrationData.milestone,
    isTourVisible,
    currentTourStepStore,
    hasCompletedFirstCheckIn,
    hasSeenAppTour,
    isFirstOpenAfterOnboarding,
  ]);

  const { setRefs } = useTourRefs();
  const homeScrollRef = useRef<ScrollView>(null);
  // Vertical offset of the milestones card within the scroll content, captured via
  // onLayout so the tour can scroll it into view without measureLayout (which needs
  // a native ref under the new architecture).
  const milestonesYRef = useRef(0);
  const activityButtonRef = useRef<React.ElementRef<typeof TouchableOpacity>>(null);
  const greetingRef = useRef<React.ElementRef<typeof View>>(null);
  const summaryRef = useRef<React.ElementRef<typeof View>>(null);
  const greetingAndSummaryRef = useRef<React.ElementRef<typeof View>>(null);
  const moodTabRef = useRef<React.ElementRef<typeof TouchableOpacity>>(null);
  const communityRef = useRef<React.ElementRef<typeof TouchableOpacity>>(null);
  const milestonesWidgetRef = useRef<React.ElementRef<typeof View>>(null);
  const breathingRef = useRef<React.ElementRef<typeof TouchableOpacity>>(null);
  const insightsRef = useRef<React.ElementRef<typeof View>>(null);
  const profileRef = useRef<React.ElementRef<typeof TouchableOpacity>>(null);
  const getStartedRef = useRef<React.ElementRef<typeof TouchableOpacity>>(null);

  // Reset / position the home scroll for tour steps that live on the home screen.
  // The retries fire BEFORE the overlay's ~200ms one-shot measure so the target
  // is settled when it measures, and because the step can coincide with a tab
  // navigation + relayout.
  useEffect(() => {
    if (!isTourVisible) return;
    const step = currentTourStepStore;
    const sv = homeScrollRef.current as any;
    const retry = (fn: () => void) => {
      const timers = [0, 60, 130, 210].map((d) => setTimeout(fn, d));
      return () => timers.forEach(clearTimeout);
    };
    // Step 0 (welcome) is at the very top — reset scroll so it isn't cut off when
    // the tour is started from a scrolled-down screen (e.g. the profile page).
    if (step === 0) {
      return retry(() => sv?.scrollTo?.({ y: 0, animated: false }));
    }
    // Step 2 (recovery timeline / milestones) sits low on the home screen — scroll
    // the widget into view using its onLayout-captured offset (with headroom).
    if (step === 2) {
      return retry(() => sv?.scrollTo?.({ y: Math.max(0, milestonesYRef.current - 110), animated: false }));
    }
    // Step 3 (community) is the last item, below the fold.
    if (step === 3) {
      return retry(() => sv?.scrollToEnd?.({ animated: false }));
    }
  }, [isTourVisible, currentTourStepStore]);

  // When the tour finishes (or is skipped), return the home screen to the top.
  const wasTourVisibleRef = useRef(false);
  useEffect(() => {
    if (wasTourVisibleRef.current && !isTourVisible) {
      homeScrollRef.current?.scrollTo({ y: 0, animated: true });
    }
    wasTourVisibleRef.current = isTourVisible;
  }, [isTourVisible]);

  // Register refs with tour registry
  useEffect(() => {
    setRefs({
      targetButtonRef: activityButtonRef,
      greetingRef,
      summaryRef,
      greetingAndSummaryRef,
      moodTabRef,
      communityRef,
      milestonesWidgetRef,
      breathingRef,
      insightsRef,
      profileRef,
      getStartedRef,
    });
  }, [setRefs]);
  
  const mostRecentSurgery = useMemo(
    () => getMostRecentSurgery(injuries),
    [injuries]
  );
  const effectiveSurgeryDate = mostRecentSurgery?.date ?? surgeryDate;

  const recoveryEntryType = useMemo(() => {
    if (mostRecentSurgery) return resolveEntryType(mostRecentSurgery);
    if (surgeryType?.startsWith('injury')) return 'injury' as const;
    return 'surgery' as const;
  }, [mostRecentSurgery, surgeryType]);

  const recoveryDays = useMemo(() => {
    if (!effectiveSurgeryDate) return null;
    try {
      return getDaysSinceSurgery(effectiveSurgeryDate);
    } catch (error) {
      logger.error('Error calculating recovery days', error as any);
      return null;
    }
  }, [effectiveSurgeryDate]);

  const daysSinceSurgery = recoveryDays ?? 0;

  const injuryCounters = useMemo(() => {
    const validEvents = injuries
      .flatMap((injury) => injury.surgeries)
      .filter((event) => hasValidRecoveryEventDate(event.date))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    if (validEvents.length > 0) {
      const event = validEvents[0];
      const entryType = resolveEntryType(event);
      return [{
        id: event.id,
        bodyPart: entryType === 'injury' ? 'Injury' : 'Surgery',
        message: getTimeSinceSurgeryMessage(event.date, entryType),
      }];
    }

    if (effectiveSurgeryDate) {
      return [{
        id: 'legacy',
        bodyPart: recoveryEntryType === 'injury' ? 'Injury' : 'Surgery',
        message: getTimeSinceSurgeryMessage(effectiveSurgeryDate, recoveryEntryType),
      }];
    }

    return [];
  }, [injuries, effectiveSurgeryDate, recoveryEntryType]);

  // Personalized summary for the greeting
  const personalizedSummary = useMemo(() => {
    try {
      const name = userName || onboardingData?.userName || onboardingData?.name || '';
      return getPersonalisedSummary(name, recoveryDays, recoveryEntryType);
    } catch (error) {
      logger.error('Error getting personalized summary', error as any);
      return {
        message: 'Welcome back',
        icon: 'Heart',
        color: COLORS.primary,
        accessibilityLabel: 'Welcome back'
      };
    }
  }, [userName, onboardingData?.userName, onboardingData?.name, recoveryDays, recoveryEntryType]);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 100);
    return () => clearTimeout(timer);
  }, []);

  // Reset daily activity count and shuffle count at midnight
  useEffect(() => {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const timeToMidnight = midnight.getTime() - now.getTime();

    const timer = setTimeout(() => {
      resetDailyActivityCount();
      resetDailyShuffleCount();
    }, timeToMidnight);

    return () => clearTimeout(timer);
  }, [resetDailyActivityCount, resetDailyShuffleCount]);

  // Initialize daily task on first load
  useEffect(() => {
    if (isOnboardingComplete && !currentDailyTask) {
      shuffleDailyTask();
    }
  }, [isOnboardingComplete, currentDailyTask, shuffleDailyTask]);

  // Show tour only after first check-in closes and home regains focus after modal dismissal.
  useFocusEffect(
    useCallback(() => {
    if (__DEV__) console.log('tour focus effect fired');
    const willSchedule =
      isOnboardingComplete &&
      !hasSeenAppTour &&
      !isLoading &&
      hasCompletedFirstCheckIn &&
      !isTourVisible;
    if (!willSchedule) {
      return () => {
        if (__DEV__) console.log('tour focus effect cleanup');
      };
    }

    const timer = setTimeout(() => {
      setIsTourVisible(true);
    }, 3000);

    return () => {
      if (__DEV__) console.log('tour focus effect cleanup');
      clearTimeout(timer);
    };
    }, [
      isOnboardingComplete,
      hasSeenAppTour,
      isLoading,
      hasCompletedFirstCheckIn,
      isTourVisible,
      setIsTourVisible,
    ])
  );

  const handleSurgeryPromptDismiss = useCallback(() => {
    setSurgeryPromptDismissed(true);
  }, [setSurgeryPromptDismissed]);

  const handleShuffleTask = useCallback(() => {
    shuffleDailyTask();
  }, [shuffleDailyTask]);

  const handleShowActivity = useCallback(() => {
    if (!currentDailyTask) {
      shuffleDailyTask();
    }
    setShowActivityModal(true);
  }, [currentDailyTask, shuffleDailyTask]);

  const handleCloseActivityModal = useCallback(() => {
    setShowActivityModal(false);
  }, []);

  const handleMilestoneCompleted = useCallback((milestone: Milestone, daysSinceSurgery: number) => {
    logger.info('Milestone completed handler called', { 
      milestoneId: milestone.id, 
      milestoneTitle: milestone.title,
      daysSinceSurgery,
      surgeryDate 
    });
    setCelebrationData({
      visible: true,
      milestone,
      daysSinceSurgery
    });
  }, [effectiveSurgeryDate]);

  const handleCloseCelebration = useCallback(() => {
    setCelebrationData({ visible: false, milestone: null, daysSinceSurgery: 0 });
  }, []);

  // Debug celebration data changes
  useEffect(() => {
    if (celebrationData.milestone) {
      logger.info('Celebration data updated', { 
        visible: celebrationData.visible,
        milestoneId: celebrationData.milestone.id,
        milestoneTitle: celebrationData.milestone.title,
        daysSinceSurgery: celebrationData.daysSinceSurgery
      });
    }
  }, [celebrationData]);

  const handleJoinDiscord = useCallback(async () => {
    try {
      const url = 'https://discord.gg/Qq8pTJRqd9';
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        logger.error('Cannot open Discord URL');
      }
    } catch (error) {
      logger.error('Error opening Discord URL', error as any);
    }
  }, []);

  const showFirstCheckInCard =
    isFirstOpenAfterOnboarding && !hasCompletedFirstCheckIn;

  const handleFirstCheckInLogMood = useCallback(() => {
    const win = withinWindow(new Date());
    router.push({
      pathname: '/daily-prompt',
      params: {
        period: win ?? 'morning',
        firstCheckInFlow: '1',
      },
    });
  }, [router]);

  const handleFirstCheckInDismiss = useCallback(() => {
    const period = withinWindow(new Date());
    if (period === 'morning' || period === 'evening') {
      markDailyPromptShown(period);
    }
    setHasCompletedFirstCheckIn(true);
    setIsFirstOpenAfterOnboarding(false);
  }, [
    markDailyPromptShown,
    setHasCompletedFirstCheckIn,
    setIsFirstOpenAfterOnboarding,
  ]);

  // Reset the daily shuffle count when a new day has started. The in-store
  // reset only runs inside shuffleDailyTask, which never fires while the
  // "Something else" button is disabled — so without this the button stays
  // stuck at "0 left" across days once the count reaches 3.
  useEffect(() => {
    const today = new Date().toDateString();
    if (lastShuffleResetDate !== today) {
      resetDailyShuffleCount();
    }
  }, [lastShuffleResetDate]);

  const canShuffle = dailyShuffleCount < 3;
  const shufflesRemaining = 3 - dailyShuffleCount;
  const hour = new Date().getHours();
  const isMorning = hour < 17;

  const summaryIcon = useMemo(() => {
    const c = APP_COLORS.tealDeep;
    switch (personalizedSummary.icon) {
      case 'Sprout':
        return <Sprout size={17} color={c} strokeWidth={2} />;
      case 'Footprints':
        return <Footprints size={17} color={c} strokeWidth={2} />;
      case 'Calendar':
        return <Calendar size={17} color={c} strokeWidth={2} />;
      case 'Brain':
        return <Brain size={17} color={c} strokeWidth={2} />;
      case 'Trophy':
        return <Trophy size={17} color={c} strokeWidth={2} />;
      default:
        return <Activity size={17} color={c} strokeWidth={2} />;
    }
  }, [personalizedSummary.icon]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <SafeAreaView style={styles.container} edges={['top']}>
        <AppBackground glow={{ cx: 300, cy: 150, rx: 260, ry: 160 }}>
          <ScrollView
            ref={homeScrollRef}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Personalized Greeting and Summary Container */}
            <View ref={greetingAndSummaryRef}>
            {/* Personalized Greeting */}
            <View ref={greetingRef}>
              <View style={styles.greetingRow}>
                <View style={styles.greetingTextWrap}>
                  <PersonalizedGreeting />
                </View>
                <TouchableOpacity
                  style={styles.profileButton}
                  onPress={() => router.push('/settings')}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Open profile"
                >
                  <User size={20} color={APP_COLORS.tealDeep} strokeWidth={2} />
                </TouchableOpacity>
              </View>
              {injuryCounters.length > 0 && (
                <View style={styles.injuryCounters}>
                  {injuryCounters.map(counter => (
                    <View key={counter!.id} style={styles.daysBadge}>
                      {isMorning
                        ? <Sun size={14} color={APP_COLORS.terracotta} strokeWidth={2} />
                        : <Sunset size={14} color={APP_COLORS.terracotta} strokeWidth={2} />
                      }
                      <Text style={styles.daysBadgeText}>
                        {counter!.bodyPart && counter!.bodyPart !== 'Primary'
                          ? `${counter!.bodyPart} · ${counter!.message}`
                          : counter!.message
                        }
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* First check-in HERO (first run only) */}
            {showFirstCheckInCard && (
              <View style={styles.heroCheckInCard}>
                <Text style={styles.heroCheckInTitle}>How are you feeling today?</Text>
                <Text style={styles.heroCheckInBody}>
                  Start with a quick check-in so HealHive can support you better.
                </Text>
                <View style={styles.heroCheckInActions}>
                  <TouchableOpacity
                    style={styles.heroCheckInPrimaryButton}
                    onPress={handleFirstCheckInLogMood}
                    accessibilityRole="button"
                    accessibilityLabel="Log mood"
                  >
                    <Text style={styles.heroCheckInPrimaryButtonText}>Log mood</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.heroCheckInSecondaryButton}
                    onPress={handleFirstCheckInDismiss}
                    accessibilityRole="button"
                    accessibilityLabel="Not now"
                  >
                    <Text style={styles.heroCheckInSecondaryButtonText}>Not now</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Personalized Summary — recovery focus */}
            <View ref={summaryRef} key={`summary-${effectiveSurgeryDate}`}>
              <LinearGradient
                colors={['#DAF0EC', '#C9E7E0']}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
                style={styles.summaryContainer}
              >
                <View style={styles.summaryHeaderRow}>
                  <View style={styles.summaryIconWrap}>{summaryIcon}</View>
                  <Text style={styles.summaryTitle}>Your recovery focus</Text>
                </View>
                <Text style={styles.summaryText}>{personalizedSummary.message}</Text>
              </LinearGradient>
            </View>
            </View>

            {/* Surgery Date Missing Prompt */}
            {!effectiveSurgeryDate && !surgeryPromptDismissed && (
              <View style={styles.surgeryPrompt}>
                <Text style={styles.surgeryPromptText}>
                  {recoveryEntryType === 'injury'
                    ? 'To get personalized recovery tracking, please set your injury date in profile.'
                    : 'To get personalized recovery tracking, please set your surgery date in profile.'}
                </Text>
                <TouchableOpacity
                  style={styles.dismissButton}
                  onPress={handleSurgeryPromptDismiss}
                  accessibilityRole="button"
                  accessibilityLabel={
                    recoveryEntryType === 'injury'
                      ? 'Dismiss injury date reminder'
                      : 'Dismiss surgery date reminder'
                  }
                >
                  <Text style={styles.dismissButtonText}>Dismiss</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Feature grid — primary Home navigation (2x3) */}
            <View style={styles.featureGrid}>
              {/* Row 1: Tracking | Articles */}
              <TouchableOpacity
                style={styles.gridCell}
                onPress={() => router.push('/mood')}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Tracking"
              >
                <BarChart2 size={32} color={APP_COLORS.tealDeep} strokeWidth={2} style={styles.gridIcon} />
                <Text style={styles.gridLabel}>Tracking</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.gridCell}
                onPress={() => router.push('/articles')}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Articles"
              >
                <BookOpen size={32} color={APP_COLORS.terracotta} strokeWidth={2} style={styles.gridIcon} />
                <Text style={styles.gridLabel}>Articles</Text>
              </TouchableOpacity>

              {/* Row 2: Calm Kit | Milestones */}
              <TouchableOpacity
                style={styles.gridCell}
                onPress={() => router.push('/calm-kit')}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Calm kit"
              >
                <Wind size={32} color={APP_COLORS.mint} strokeWidth={2} style={styles.gridIcon} />
                <Text style={styles.gridLabel}>Calm kit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.gridCell}
                onPress={() => router.push('/milestones')}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Milestones"
              >
                <Trophy size={32} color={APP_COLORS.orange} strokeWidth={2} style={styles.gridIcon} />
                <Text style={styles.gridLabel}>Milestones</Text>
              </TouchableOpacity>

              {/* Row 3: Something to do | Community */}
              <TouchableOpacity
                ref={activityButtonRef}
                style={styles.gridCell}
                onPress={handleShowActivity}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Something to do"
              >
                <Sparkles size={32} color={APP_COLORS.coral} strokeWidth={2} style={styles.gridIcon} />
                <Text style={styles.gridLabel}>Surprise box</Text>
              </TouchableOpacity>

              <TouchableOpacity
                ref={communityRef}
                style={styles.gridCell}
                onPress={handleJoinDiscord}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Community"
              >
                {/* mellow purple — scoped mood/community accent literal (no APP_COLORS token) */}
                <MessageCircle size={32} color={'#996478'} strokeWidth={2} style={styles.gridIcon} />
                <Text style={styles.gridLabel}>Community</Text>
              </TouchableOpacity>
            </View>




          </ScrollView>
        </AppBackground>

        {/* Hidden Tab References for Tour */}
        <TouchableOpacity
          ref={moodTabRef}
          style={styles.hiddenMoodTab}
          onPress={() => router.push('/mood')}
        />
        
        <TouchableOpacity
          ref={breathingRef}
          style={styles.hiddenBreathingTab}
          onPress={() => router.push('/breathing')}
        />
        
        <TouchableOpacity
          ref={insightsRef}
          style={styles.hiddenInsightsTab}
          onPress={() => router.push('/articles')}
        />
        
        <TouchableOpacity
          ref={profileRef}
          style={styles.hiddenProfileTab}
          onPress={() => router.push('/settings')}
        />

        {/* Hidden host for tour step 9 ("You're All Set") target. The
            feedback button that previously hosted getStartedRef moved to
            Settings; step 9 uses a full-screen overlay and does not read this
            ref's layout, so a hidden host preserves the tour wiring. */}
        <TouchableOpacity
          ref={getStartedRef}
          style={styles.hiddenGetStartedTab}
          onPress={() => {}}
        />

        {/* Hidden host for the recovery-timeline tour step. The milestones card
            moved into the feature grid, so this off-screen View keeps
            milestonesWidgetRef / milestonesYRef wired for the tour overlay. */}
        <View
          ref={milestonesWidgetRef}
          style={styles.hiddenMilestonesHost}
          onLayout={(e) => { milestonesYRef.current = e.nativeEvent.layout.y; }}
          pointerEvents="none"
        />



        {/* Activity Modal */}
        <ActivityModal
          visible={showActivityModal}
          activity={currentDailyTask}
          onClose={handleCloseActivityModal}
          onShuffle={handleShuffleTask}
          canShuffle={canShuffle}
          shufflesRemaining={shufflesRemaining}
        />

        {/* Milestone Celebration */}
        {celebrationData.milestone && (
          <MilestoneCelebration
            visible={celebrationData.visible}
            milestone={celebrationData.milestone}
            daysSinceSurgery={celebrationData.daysSinceSurgery}
            surgeryDate={effectiveSurgeryDate || new Date().toISOString()}
            entryType={recoveryEntryType}
            onClose={handleCloseCelebration}
          />
        )}

      </SafeAreaView>
    </ErrorBoundary>
  );
};

const FIRST_CHECKIN_CARD_COLORS = {
  background: APP_COLORS.paper,
  border: APP_COLORS.hairline,
  shadow: '#102C3E',
  title: APP_COLORS.ink,
  body: APP_COLORS.inkMuted,
  cta: APP_COLORS.teal,
  ctaText: APP_COLORS.cream,
  secondary: APP_COLORS.inkMuted,
} as const;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: APP_COLORS.cream,
  },
  scrollContent: {
    paddingTop: SPACING.MD,
    paddingHorizontal: 22,
    paddingBottom: 100,
    gap: 14,
  },
  greetingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  greetingTextWrap: {
    flex: 1,
  },
  profileButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    boxShadow: '0 6px 16px -10px rgba(16, 44, 62, 0.3)',
  },
  injuryCounters: {
    flexDirection: 'column',
    gap: 6,
  },
  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 24,
    marginBottom: 16,
  },
  gridCell: {
    width: '47%',
    backgroundColor: APP_COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    alignItems: 'center',
    paddingVertical: 20,
    shadowColor: APP_COLORS.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  gridIcon: {
    marginBottom: 10,
  },
  gridLabel: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 14,
    color: APP_COLORS.ink,
    textAlign: 'center',
  },
  daysBadge: {
    marginTop: 11,
    alignSelf: 'flex-start',
    borderRadius: APP_RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: APP_COLORS.whiteT60,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  daysBadgeText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 12.5,
    color: APP_COLORS.inkSecondary,
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 12,
  },
  summaryIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_COLORS.whiteT60,
  },
  summaryTitle: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 12.5,
    letterSpacing: 0.3,
    color: APP_COLORS.tealDeep,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: APP_COLORS.cream,
  },
  loadingText: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 16,
    color: APP_COLORS.inkMuted,
  },
  heroCheckInCard: {
    backgroundColor: FIRST_CHECKIN_CARD_COLORS.background,
    borderRadius: APP_RADIUS.card,
    padding: SPACING.LG,
    marginTop: 14,
    borderWidth: 1,
    borderColor: FIRST_CHECKIN_CARD_COLORS.border,
    shadowColor: FIRST_CHECKIN_CARD_COLORS.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 6,
  },
  heroCheckInTitle: {
    fontFamily: APP_FONTS.serif,
    fontSize: TYPOGRAPHY.h2,
    color: FIRST_CHECKIN_CARD_COLORS.title,
    marginBottom: SPACING.XS,
  },
  heroCheckInBody: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: TYPOGRAPHY.caption,
    color: FIRST_CHECKIN_CARD_COLORS.body,
    lineHeight: 21,
    marginBottom: SPACING.MD,
  },
  heroCheckInActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroCheckInPrimaryButton: {
    flex: 1,
    backgroundColor: FIRST_CHECKIN_CARD_COLORS.cta,
    paddingVertical: 16,
    borderRadius: APP_RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCheckInPrimaryButtonText: {
    fontFamily: APP_FONTS.sansBold,
    color: FIRST_CHECKIN_CARD_COLORS.ctaText,
    fontSize: TYPOGRAPHY.body,
  },
  heroCheckInSecondaryButton: {
    paddingHorizontal: 12,
    paddingVertical: 16,
  },
  heroCheckInSecondaryButtonText: {
    fontFamily: APP_FONTS.sansMedium,
    color: FIRST_CHECKIN_CARD_COLORS.secondary,
    fontSize: TYPOGRAPHY.caption,
  },
  surgeryPrompt: {
    backgroundColor: APP_COLORS.coralSoft,
    borderWidth: 1,
    borderColor: APP_COLORS.coralBorder,
    padding: 16,
    borderRadius: APP_RADIUS.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  surgeryPromptText: {
    flex: 1,
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 14,
    color: APP_COLORS.ink,
    marginRight: 12,
  },
  dismissButton: {
    backgroundColor: APP_COLORS.teal,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: APP_RADIUS.controlSm,
  },
  dismissButtonText: {
    fontFamily: APP_FONTS.sansSemiBold,
    color: APP_COLORS.cream,
    fontSize: 14,
  },
  summaryContainer: {
    borderRadius: APP_RADIUS.card,
    padding: 18,
    boxShadow: '0 10px 26px -14px rgba(16, 44, 62, 0.28)',
    overflow: 'hidden',
  },
  summaryText: {
    fontFamily: APP_FONTS.serifRegular,
    fontSize: 20,
    color: APP_COLORS.ink,
    lineHeight: 27,
  },
  milestonesCard: {
    backgroundColor: APP_COLORS.white,
    borderRadius: APP_RADIUS.card,
    padding: 17,
    boxShadow: '0 10px 26px -16px rgba(16, 44, 62, 0.24)',
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
  },
  milestonesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  milestonesTitle: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 15,
    color: APP_COLORS.ink,
  },
  addMilestoneButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: APP_COLORS.teal,
    justifyContent: 'center',
    alignItems: 'center',
  },
  milestonesEmpty: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 14,
    color: APP_COLORS.inkMuted,
  },
  viewAllButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: APP_RADIUS.controlSm,
    padding: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  viewAllText: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 14,
    color: APP_COLORS.tealDeep,
  },
  activityButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: APP_RADIUS.control,
    padding: 15,
    boxShadow: '0 6px 16px -10px rgba(16, 44, 62, 0.3)',
  },
  activityIconTile: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: APP_COLORS.yellowTile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityTextWrap: {
    flex: 1,
  },
  activityButtonText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 15,
    color: APP_COLORS.ink,
  },
  activityButtonCaption: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 12.5,
    color: APP_COLORS.inkMuted,
    marginTop: 1,
  },
  discordButton: {
    backgroundColor: 'transparent',
    borderRadius: APP_RADIUS.controlSm,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
  },
  discordButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  iconContainer: {
    position: 'relative',
    marginRight: 12,
  },
  discordButtonText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: TYPOGRAPHY.body,
    color: APP_COLORS.ink,
  },
  communityMeta: {
    marginTop: 2,
    fontFamily: APP_FONTS.sansMedium,
    fontSize: TYPOGRAPHY.small,
    color: APP_COLORS.inkMuted,
  },
  hiddenMoodTab: {
    position: 'absolute',
    bottom: 50, // Moved further down the page (closer to bottom)
    left: '25%', // Mood tab is the second tab (25% from left)
    width: 60,
    height: 60,
    backgroundColor: 'transparent',
    zIndex: -1,
  },
  hiddenBreathingTab: {
    position: 'absolute',
    bottom: 50, // Position where the breathing tab would be in the tab bar
    left: '50%', // Breathing tab is the third tab (50% from left)
    width: 60,
    height: 60,
    backgroundColor: 'transparent',
    zIndex: -1,
  },
  hiddenInsightsTab: {
    position: 'absolute',
    bottom: 50, // Position where the insights tab would be in the tab bar
    left: '75%', // Insights tab is the fourth tab (75% from left)
    width: 60,
    height: 60,
    backgroundColor: 'transparent',
    zIndex: -1,
  },
  hiddenProfileTab: {
    position: 'absolute',
    bottom: 50, // Position where the profile tab would be in the tab bar
    left: '100%', // Profile tab is the fifth tab (100% from left)
    width: 60,
    height: 60,
    backgroundColor: 'transparent',
    zIndex: -1,
  },
  hiddenGetStartedTab: {
    position: 'absolute',
    bottom: 50,
    left: '50%',
    width: 60,
    height: 60,
    backgroundColor: 'transparent',
    zIndex: -1,
  },
  hiddenMilestonesHost: {
    position: 'absolute',
    bottom: 50,
    left: '50%',
    width: 60,
    height: 60,
    opacity: 0,
    zIndex: -1,
  },
});

export default HomeScreen;