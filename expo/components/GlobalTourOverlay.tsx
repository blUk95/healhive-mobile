import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
  Platform,
  Modal,
  Dimensions,
} from 'react-native';

import { useRouter, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/store';
import { COLORS } from '@/constants/colors';
import { APP_COLORS, APP_FONTS } from '@/constants/appTheme';

import { useResponsive } from '@/utils/responsive';

/** Expo Router often reports the home tab as /(tabs)/index — include all variants used in pathname checks. */
function isHomePath(pathname: string): boolean {
  return (
    pathname === '/' ||
    pathname === '/(tabs)' ||
    pathname === '/(tabs)/' ||
    pathname === '/(tabs)/index'
  );
}

function isSettingsPath(pathname: string): boolean {
  return (
    pathname === '/settings' ||
    pathname === '/(tabs)/settings' ||
    pathname.startsWith('/(tabs)/settings/')
  );
}

// Tour step configuration
const TOUR_STEPS = [
  {
    id: 'summary',
    title: 'Your personalized welcome',
    description: 'This is your daily greeting and summary. It adapts to your recovery and shows where you are.',
    targetRef: 'greetingAndSummaryRef',
    screen: 'home',
  },
  {
    id: 'activity',
    title: 'A small step when you need one',
    description: 'Feeling stuck? This button gives you a doable activity to keep moving forward.',
    targetRef: 'activityRef',
    screen: 'home',
  },
  {
    id: 'milestones-widget',
    title: 'Your recovery timeline',
    description: 'Mark each milestone as you reach it. The line fills in as you go, so progress is easy to see.',
    targetRef: 'milestonesWidgetRef',
    screen: 'home',
  },
  {
    id: 'community',
    title: 'Join our community',
    description: 'Connect with others recovering too. Share experiences and find support when you want it.',
    targetRef: 'communityRef',
    screen: 'home',
  },
  {
    id: 'mood-navigation',
    title: 'Check in with us',
    description: 'Tap the Mood tab to log how you feel and look back over your check-ins.',
    targetRef: 'moodTabRef',
    screen: 'mood',
  },
  {
    id: 'mood-tracking',
    title: 'Your mood over time',
    description: 'See your check-ins as a calm trend, so patterns in how you feel are easy to notice.',
    targetRef: 'moodChartRef',
    screen: 'mood',
  },
  {
    id: 'calm-kit',
    title: 'Calm Kit',
    description: 'Breathing, meditation, and your saved quotes — tools for steadier moments, whenever you need them.',
    targetRef: 'calmKitRef',
    screen: 'calm-kit',
  },
  {
    id: 'insights',
    title: 'Insights for your recovery',
    description: 'Check back here for articles and insights suited to where you are in recovery.',
    targetRef: 'insightsRef',
    screen: 'articles',
  },
  {
    id: 'profile',
    title: 'Your recovery profile',
    description: 'Manage your name, recovery dates, mantra, and settings here.',
    targetRef: 'profileRef',
    screen: 'settings',
  },
  {
    id: 'get-started',
    title: "You're all set",
    description: 'That’s everything you need to start tracking your recovery.',
    targetRef: 'getStartedRef',
    screen: 'home',
  },
];

interface GlobalTourOverlayProps {
  targetButtonRef?: React.RefObject<React.ElementRef<typeof TouchableOpacity> | null>;
  greetingRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  summaryRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  greetingAndSummaryRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  moodTabRef?: React.RefObject<React.ElementRef<typeof TouchableOpacity> | null>;
  moodChartRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  moodDistributionRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  communityRef?: React.RefObject<React.ElementRef<typeof TouchableOpacity> | null>;
  milestonesWidgetRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  breathingRef?: React.RefObject<React.ElementRef<typeof TouchableOpacity> | null>;
  calmKitRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  insightsRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  profileRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  getStartedRef?: React.RefObject<React.ElementRef<typeof TouchableOpacity> | null>;
}

const GlobalTourOverlay: React.FC<GlobalTourOverlayProps> = ({
  targetButtonRef,
  greetingRef,
  summaryRef,
  greetingAndSummaryRef,
  moodTabRef,
  moodChartRef,
  moodDistributionRef,
  communityRef,
  milestonesWidgetRef,
  breathingRef,
  calmKitRef,
  insightsRef,
  profileRef,
  getStartedRef,
}) => {
  const { 
    isTourVisible, 
    currentTourStep, 
    nextTourStep, 
    skipTour,
    setIsTourActuallyRendering,
  } = useStore();


  const router = useRouter();
  const pathname = usePathname();
  const lastNavStepRef = useRef<number | null>(null);
  const { height: screenHeight } = useResponsive();
  const screenWidth = Dimensions.get('window').width;
  const insets = useSafeAreaInsets();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  // Per-step tooltip reveal — eases the tooltip in at its measured position
  // instead of snapping, so step transitions read smoothly.
  const tooltipOpacity = useRef(new Animated.Value(0)).current;
  const [targetLayout, setTargetLayout] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);

  /** When false, the Modal root uses pointerEvents="none" so touches pass through to the app (fixes invisible full-screen touch eaters on iOS with opacity + native driver). */
  const [tourOverlayCaptureTouches, setTourOverlayCaptureTouches] = useState(false);

  const tourModalSuppressed =
    isTourVisible && currentTourStep === 8 && !isSettingsPath(pathname);

  const isTourModalTreeMounted = isTourVisible && !tourModalSuppressed;

  useEffect(() => {
    setIsTourActuallyRendering(isTourModalTreeMounted);
  }, [
    isTourModalTreeMounted,
    isTourVisible,
    tourModalSuppressed,
    pathname,
    currentTourStep,
    setIsTourActuallyRendering,
  ]);

  useEffect(() => {
    return () => {
      setIsTourActuallyRendering(false);
    };
  }, [setIsTourActuallyRendering]);

  // Get current step configuration
  const currentStepConfig = TOUR_STEPS[currentTourStep];
  const isLastStep = currentTourStep === TOUR_STEPS.length - 1;

  // Get the appropriate ref for current step
  const getCurrentTargetRef = useCallback(() => {
    if (currentTourStep === 0) return greetingAndSummaryRef;
    if (currentTourStep === 1) return targetButtonRef;
    if (currentTourStep === 2) return milestonesWidgetRef;
    if (currentTourStep === 3) return communityRef;
    if (currentTourStep === 4) return moodTabRef;
    if (currentTourStep === 5) return moodChartRef;
    if (currentTourStep === 6) return calmKitRef;
    if (currentTourStep === 7) return insightsRef;
    if (currentTourStep === 8) return profileRef;
    if (currentTourStep === 9) return getStartedRef;
    return targetButtonRef;
  }, [currentTourStep, greetingAndSummaryRef, targetButtonRef, communityRef, milestonesWidgetRef, moodTabRef, moodChartRef, breathingRef, calmKitRef, insightsRef, profileRef, getStartedRef]);

  // Navigate to appropriate screen for current step
  const navigateToScreen = useCallback(() => {
    if (!isTourVisible) return;
    if (lastNavStepRef.current === currentTourStep) return;

    const step = TOUR_STEPS[currentTourStep];
    let targetPath: string | null = null;
    if (step.screen === 'mood' && currentTourStep === 4) targetPath = '/(tabs)/mood';
    else if (step.screen === 'calm-kit' && currentTourStep === 6) targetPath = '/(tabs)/calm-kit';
    else if (step.screen === 'articles' && currentTourStep === 7) targetPath = '/(tabs)/articles';
    else if (step.screen === 'settings' && currentTourStep === 8) targetPath = '/(tabs)/settings';
    else if (step.screen === 'home' && currentTourStep === 9) targetPath = '/';

    // Check if we're already on the target path (handle both /calm-kit and /(tabs)/calm-kit formats)
    const isOnTargetPath = targetPath && (
      pathname === targetPath ||
      (targetPath === '/' && isHomePath(pathname)) ||
      pathname === targetPath.replace('/', '/(tabs)/') ||
      pathname === targetPath.replace('/(tabs)/', '/')
    );

    if (targetPath && !isOnTargetPath) {
      router.push(targetPath as any);
      // Reset lastNavStepRef to allow remeasurement after navigation
      lastNavStepRef.current = null;
    } else {
      // Mark that we handled navigation for this step to avoid repeats
      lastNavStepRef.current = currentTourStep;
    }
  }, [isTourVisible, currentTourStep, pathname, router]);

  useEffect(() => {
    navigateToScreen();
  }, [navigateToScreen]);

  // Reset lastNavStepRef when tour closes
  useEffect(() => {
    if (!isTourVisible) {
      lastNavStepRef.current = null;
    }
  }, [isTourVisible]);

  // Measure target position
  useEffect(() => {
    if (isTourVisible) {
      const currentRef = getCurrentTargetRef();
      const step = TOUR_STEPS[currentTourStep];
      
      // Check if we're on the correct screen before measuring
      let isOnCorrectScreen = true;
      if (step.screen === 'mood' && currentTourStep === 4) {
        isOnCorrectScreen = pathname === '/mood' || pathname === '/(tabs)/mood';
      } else if (step.screen === 'calm-kit' && currentTourStep === 6) {
        isOnCorrectScreen = pathname === '/calm-kit' || pathname === '/(tabs)/calm-kit';
      } else if (step.screen === 'articles' && currentTourStep === 7) {
        isOnCorrectScreen = pathname === '/articles' || pathname === '/(tabs)/articles';
      } else if (step.screen === 'settings' && currentTourStep === 8) {
        isOnCorrectScreen = isSettingsPath(pathname);
      } else if (step.screen === 'home') {
        isOnCorrectScreen = isHomePath(pathname);
      }

      if (isOnCorrectScreen && currentRef?.current) {
        // Increase timeout for insights step, community step, calm kit step, and profile step to ensure measurements are accurate
        // Calm Kit (step 6) gets a longer settle so it eases in rather than
        // flashing up and collapsing as the tab + content lay out.
        const delay = currentTourStep === 6 ? 450 : currentTourStep === 7 ? 300 : currentTourStep === 2 ? 320 : currentTourStep === 3 ? 280 : currentTourStep === 8 ? 400 : 100;
        const timeout = setTimeout(() => {
          // Use measureInWindow for components inside ScrollView (like ProfileHeader)
          if (currentTourStep === 8) {
            // Try multiple times to ensure measurement works
            const tryMeasure = (attempts = 0) => {
              if (attempts < 3 && currentRef.current) {
                currentRef.current.measureInWindow((x: number, y: number, width: number, height: number) => {
                  if (width > 0 && height > 0) {
                    setTargetLayout({
                      x,
                      y,
                      width,
                      height,
                    });
                  } else if (attempts < 2) {
                    // Retry after a short delay
                    setTimeout(() => tryMeasure(attempts + 1), 50);
                  }
                });
              }
            };
            tryMeasure();
          } else {
            currentRef.current?.measure((x: number, y: number, width: number, height: number, pageX: number, pageY: number) => {
              setTargetLayout({
                x: pageX,
                y: pageY,
                width,
                height,
              });
            });
          }
        }, delay);

        return () => clearTimeout(timeout);
      } else {
        // For steps without refs or wrong screen, clear target layout
        setTargetLayout(null);
      }
    } else {
      // Clear target layout when tour is not visible
      setTargetLayout(null);
    }
  }, [isTourVisible, currentTourStep, pathname, getCurrentTargetRef]);

  // Animation effects — only claim touches after fade-in completes (see tourOverlayCaptureTouches).
  useEffect(() => {
    if (!isTourVisible) {
      setTourOverlayCaptureTouches(false);
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
      return;
    }

    if (tourModalSuppressed) {
      setTourOverlayCaptureTouches(false);
      return;
    }

    setTourOverlayCaptureTouches(false);
    // Gentle, bounce-free fade of the scrim (no spring).
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 280,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setTourOverlayCaptureTouches(true);
      }
    });
  }, [isTourVisible, tourModalSuppressed, fadeAnim]);

  // Hide the tooltip on each step change / re-measure, then ease it back in once
  // the target position has settled — so the tooltip appears at its new spot
  // rather than visibly jumping there.
  useEffect(() => {
    if (!isTourVisible) {
      tooltipOpacity.setValue(0);
      return;
    }
    tooltipOpacity.setValue(0);
    const t = setTimeout(() => {
      Animated.timing(tooltipOpacity, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    }, 130);
    return () => clearTimeout(t);
  }, [isTourVisible, currentTourStep, targetLayout, tooltipOpacity]);

  useEffect(() => {
    if (!__DEV__) return;
    if (!isTourVisible) {
      console.log('[GlobalTour] isTourVisible=false (no modal tree)');
      return;
    }
    if (tourModalSuppressed) {
      console.log('[GlobalTour] modal suppressed (step 8, waiting for settings route)', {
        pathname,
        currentTourStep,
      });
      return;
    }
    console.log('[GlobalTour] modal should mount', {
      pathname,
      currentTourStep,
      tourOverlayCaptureTouches,
    });
  }, [isTourVisible, tourModalSuppressed, pathname, currentTourStep, tourOverlayCaptureTouches]);

  const handleSkip = () => {
    skipTour();
  };

  const handleNext = () => {
    if (isLastStep) {
      skipTour();
      // Navigate back to home page when finishing the tour
      router.push('/');
    } else {
      nextTourStep();
    }
  };



  // Removed handleOverlayPress to prevent clicking outside to exit tour

  // Calculate tooltip position
  const getTooltipPosition = () => {
    if (!targetLayout) {
      return {
        top: screenHeight * 0.3,
        left: 20,
        right: 20,
      };
    }

    const tooltipHeight = 200; // Approximate tooltip height
    const margin = 20;
    const arrowHeight = 12;
    const bottomSafeArea = insets.bottom + 20; // Account for bottom safe area + extra margin

    // Special handling for community step (now step 3) - position tooltip above
    // the target, but clamp to the viewport so it can never run off the bottom
    // when the community card sits low on the home screen.
    if (currentTourStep === 3) {
      const tooltipHeight = 200;
      const arrowHeight = 16;
      const spacing = 10; // Reduced spacing to move tooltip down (closer to button)

      const top = targetLayout.y - tooltipHeight - arrowHeight - spacing;
      const maxTop = screenHeight - tooltipHeight - bottomSafeArea;
      const adjustedTop = Math.max(margin, Math.min(top, maxTop));

      return {
        top: adjustedTop,
        left: margin,
        right: margin,
      };
    }

    // Special handling for milestones widget step (now step 2) - ensure tooltip is visible
    if (currentTourStep === 2) {
      const top = targetLayout.y + targetLayout.height + arrowHeight + margin;
      const maxTop = screenHeight - tooltipHeight - bottomSafeArea;
      const adjustedTop = Math.max(margin, Math.min(top, maxTop));
      
      // If tooltip would be too low, position it above the target instead
      if (adjustedTop > screenHeight - tooltipHeight - 100) {
        const topAbove = targetLayout.y - tooltipHeight - arrowHeight - margin;
        return {
          top: Math.max(margin, topAbove),
          left: margin,
          right: margin,
        };
      }
      
      return {
        top: adjustedTop,
        left: margin,
        right: margin,
      };
    }

    // Special handling for mood navigation step (step 4) - ensure tooltip is visible
    if (currentTourStep === 4) {
      // Force tooltip to appear lower on screen
      const top = screenHeight * 0.65; // Position at 70% down the screen
      
      return {
        top: top,
        left: margin,
        right: margin,
      };
    }

    // Special handling for mood tracking step (step 5) - ensure tooltip is visible
    if (currentTourStep === 5) {
      const top = targetLayout.y + targetLayout.height + arrowHeight + margin;
      const maxTop = screenHeight - tooltipHeight - bottomSafeArea;
      const adjustedTop = Math.max(margin, Math.min(top, maxTop));
      
      // If tooltip would be too low, position it above the target instead
      if (adjustedTop > screenHeight - tooltipHeight - 100) {
        const topAbove = targetLayout.y - tooltipHeight - arrowHeight - margin;
        return {
          top: Math.max(margin, topAbove),
          left: margin,
          right: margin,
        };
      }
      
      return {
        top: adjustedTop,
        left: margin,
        right: margin,
      };
    }

    // Special handling for calm kit step (step 6) - position tooltip below content, closer to target
    if (currentTourStep === 6) {
      if (targetLayout) {
        // Position tooltip below the calm kit content with reduced spacing
        const spacing = 8; // Reduced spacing to bring tooltip closer
        const top = targetLayout.y + targetLayout.height + arrowHeight + spacing;
        const maxTop = screenHeight - tooltipHeight - bottomSafeArea;
        const adjustedTop = Math.max(margin, Math.min(top, maxTop));
        return {
          top: adjustedTop,
          left: margin,
          right: margin,
        };
      }
      // Fallback if no target layout - position near center
      return {
        top: screenHeight * 0.4,
        left: margin,
        right: margin,
      };
    }

    // Special handling for insights step (step 7) - position tooltip at top of screen
    // Only position on articles page
    if (currentTourStep === 7 && (pathname === '/articles' || pathname === '/(tabs)/articles')) {
      // Position tooltip at the top of the screen, higher up
      return {
        top: Math.max(10, insets.top), // Very top of screen with minimal margin
        left: margin,
        right: margin,
      };
    }

    // Special handling for profile step (step 8) - position tooltip below ProfileHeader
    // Only position on settings page
    if (currentTourStep === 8 && isSettingsPath(pathname)) {
      // Position tooltip right below ProfileHeader section
      const estimatedHeaderHeight = 250;
      const estimatedHeaderY = insets.top + 20; // Safe area + padding
      
      if (targetLayout && targetLayout.height > 0) {
        // Use measured ProfileHeader position
        const top = targetLayout.y + targetLayout.height + arrowHeight + 10; // Small gap between header and tooltip
        const maxTop = screenHeight - tooltipHeight - bottomSafeArea;
        const adjustedTop = Math.max(margin, Math.min(top, maxTop));
        return {
          top: adjustedTop,
          left: margin,
          right: margin,
        };
      }
      // Fallback: position tooltip below estimated ProfileHeader position
      const fallbackTop = estimatedHeaderY + estimatedHeaderHeight + arrowHeight + 10;
      return {
        top: fallbackTop,
        left: margin,
        right: margin,
      };
    }
    
    // Fallback for profile step on wrong screen
    if (currentTourStep === 8) {
      return {
        top: screenHeight * 0.4,
        left: margin,
        right: margin,
      };
    }

    // Special handling for "You're All Set" step (step 9) - ensure tooltip is well above footer
    if (currentTourStep === 9) {
      return {
        top: screenHeight * 0.3, // Position higher on screen to avoid footer
        left: margin,
        right: margin,
      };
    }



    // Default positioning - tooltip below the target
    const top = targetLayout.y + targetLayout.height + arrowHeight + margin;
    
    // Ensure tooltip stays within screen bounds and above bottom toolbar
    const maxTop = screenHeight - tooltipHeight - bottomSafeArea;
    const adjustedTop = Math.max(margin, Math.min(top, maxTop));
    
    return {
      top: adjustedTop,
      left: margin,
      right: margin,
    };
  };

  const tooltipPosition = getTooltipPosition();

  if (!isTourVisible) {
    return null;
  }

  // Don't show overlay at all if step 8 is active but not on settings page - let navigation happen
  if (tourModalSuppressed) {
    return null;
  }

  return (
    <Modal
      visible={isTourVisible}
      transparent={true}
      animationType="none"
      statusBarTranslucent={true}
      onRequestClose={() => {}}
    >
      <Animated.View
        style={[
          styles.overlay,
          {
            opacity: fadeAnim,
          },
        ]}
        accessible={true}
        accessibilityRole="alert"
        accessibilityLabel="Welcome tour overlay"
        pointerEvents={tourOverlayCaptureTouches ? 'box-none' : 'none'}
      >
      {/* Full screen blocking overlay - covers everything */}
      <View
        style={StyleSheet.absoluteFill}
        accessible={false}
        pointerEvents="auto"
      />
      
      {/* Dark overlay with spotlight cutout */}
      <View
        style={styles.overlayBackground}
        accessible={false}
        pointerEvents="box-none"
      >
        {(targetLayout && currentTourStep !== 3 && currentTourStep !== 4 && currentTourStep !== 7 && currentTourStep !== 8 && currentTourStep !== 9) ? (
          <>
            {/* Top overlay */}
            <View
              style={[
                styles.overlaySection,
                {
                  top: 0,
                  left: 0,
                  right: 0,
                  height: targetLayout.y - 10,
                },
              ]}
              pointerEvents="auto"
            />
            
            {/* Left overlay */}
            <View
              style={[
                styles.overlaySection,
                {
                  top: targetLayout.y - 10,
                  left: 0,
                  width: targetLayout.x - 10,
                  height: targetLayout.height + 20,
                },
              ]}
              pointerEvents="auto"
            />
            
            {/* Right overlay */}
            <View
              style={[
                styles.overlaySection,
                {
                  top: targetLayout.y - 10,
                  left: targetLayout.x + targetLayout.width + 10,
                  right: 0,
                  height: targetLayout.height + 20,
                },
              ]}
              pointerEvents="auto"
            />
            
            {/* Bottom overlay */}
            <View
              style={[
                styles.overlaySection,
                {
                  top: targetLayout.y + targetLayout.height + 10,
                  left: 0,
                  right: 0,
                  bottom: 0,
                },
              ]}
              pointerEvents="auto"
            />
            
            {/* Spotlight ring around target */}
            <View
              style={[
                styles.spotlightRing,
                {
                  left: targetLayout.x - 8,
                  top: targetLayout.y - 8,
                  width: targetLayout.width + 16,
                  height: targetLayout.height + 16,
                  borderRadius: 12,
                },
              ]}
              pointerEvents="none"
            />
          </>
        ) : currentTourStep === 3 ? (
          // For community step, show cutout overlay highlighting the button
          targetLayout ? (
            <>
              {/* Top overlay */}
              <View
                style={[
                  styles.overlaySection,
                  {
                    top: 0,
                    left: 0,
                    right: 0,
                    height: targetLayout.y - 12,
                  },
                ]}
                pointerEvents="auto"
              />
              
              {/* Left overlay */}
              <View
                style={[
                  styles.overlaySection,
                  {
                    top: targetLayout.y - 12,
                    left: 0,
                    width: targetLayout.x - 12,
                    height: targetLayout.height + 24,
                  },
                ]}
                pointerEvents="auto"
              />
              
              {/* Right overlay */}
              <View
                style={[
                  styles.overlaySection,
                  {
                    top: targetLayout.y - 12,
                    left: targetLayout.x + targetLayout.width + 12,
                    right: 0,
                    height: targetLayout.height + 24,
                  },
                ]}
                pointerEvents="auto"
              />
              
              {/* Bottom overlay */}
              <View
                style={[
                  styles.overlaySection,
                  {
                    top: targetLayout.y + targetLayout.height + 12,
                    left: 0,
                    right: 0,
                    bottom: 0,
                  },
                ]}
                pointerEvents="auto"
              />
              
              {/* Spotlight ring around button - matches button's borderRadius of 16 */}
              <View
                style={[
                  styles.spotlightRing,
                  {
                    left: targetLayout.x - 12,
                    top: targetLayout.y - 12,
                    width: targetLayout.width + 24,
                    height: targetLayout.height + 24,
                    borderRadius: 24,
                  },
                ]}
                pointerEvents="none"
              />
            </>
          ) : (
            // Fallback: show full dark overlay if targetLayout not yet measured
            <View style={styles.darkOverlay} pointerEvents="auto" />
          )
        ) : currentTourStep === 4 ? (
          // For mood navigation step, always show dark overlay with spotlight
          <>
            <View style={styles.darkOverlay} pointerEvents="auto" />
            {targetLayout && (
              <View
                style={[
                  styles.spotlightRing,
                  {
                    left: targetLayout.x - 8,
                    top: targetLayout.y - 8,
                    width: targetLayout.width + 16,
                    height: targetLayout.height + 16,
                    borderRadius: 20,
                  },
                ]}
                pointerEvents="none"
              />
            )}
          </>
        ) : currentTourStep === 5 ? (
          // For mood tracking step, show full dark overlay (no spotlight)
          <View style={styles.darkOverlay} pointerEvents="auto" />
        ) : currentTourStep === 6 ? (
          // For calm kit step, show cutout overlay highlighting the calm kit features
          targetLayout ? (
            <>
              {/* Top overlay */}
              <View
                style={[
                  styles.overlaySection,
                  {
                    top: 0,
                    left: 0,
                    right: 0,
                    height: targetLayout.y - 10,
                  },
                ]}
                pointerEvents="auto"
              />
              
              {/* Left overlay */}
              <View
                style={[
                  styles.overlaySection,
                  {
                    top: targetLayout.y - 10,
                    left: 0,
                    width: targetLayout.x - 10,
                    height: targetLayout.height + 20,
                  },
                ]}
                pointerEvents="auto"
              />
              
              {/* Right overlay */}
              <View
                style={[
                  styles.overlaySection,
                  {
                    top: targetLayout.y - 10,
                    left: targetLayout.x + targetLayout.width + 10,
                    right: 0,
                    height: targetLayout.height + 20,
                  },
                ]}
                pointerEvents="auto"
              />
              
              {/* Bottom overlay */}
              <View
                style={[
                  styles.overlaySection,
                  {
                    top: targetLayout.y + targetLayout.height + 10,
                    left: 0,
                    right: 0,
                    bottom: 0,
                  },
                ]}
                pointerEvents="auto"
              />
              
              {/* Spotlight ring around calm kit content */}
              <View
                style={[
                  styles.spotlightRing,
                  {
                    left: targetLayout.x - 8,
                    top: targetLayout.y - 8,
                    width: targetLayout.width + 16,
                    height: targetLayout.height + 16,
                    borderRadius: 24,
                  },
                ]}
                pointerEvents="none"
              />
            </>
          ) : (
            // Fallback: show full dark overlay if targetLayout not yet measured
            <View style={styles.darkOverlay} pointerEvents="auto" />
          )
        ) : currentTourStep === 7 && (pathname === '/articles' || pathname === '/(tabs)/articles') ? (
          // For insights step, show cutout overlay highlighting the articles list area
          // Only show on articles page
          // Position articles area starting below the tooltip (which is at top)
          (() => {
            const tooltipAreaHeight = 200; // Approximate tooltip height
            // Start articles area higher (lower Y value) to move dark overlay up and reveal "Trending Now"
            const articlesStartY = Math.max(insets.top + tooltipAreaHeight + 10, 80);
            const articlesAreaWidth = screenWidth - 40; // Full width minus margins
            const articlesAreaLeft = 20; // Left margin
            
            return (
              <>
                {/* Top overlay - above articles area */}
                <View
                  style={[
                    styles.overlaySection,
                    {
                      top: 0,
                      left: 0,
                      right: 0,
                      height: articlesStartY - 10,
                    },
                  ]}
                  pointerEvents="auto"
                />
                
                {/* Left overlay - left of articles area */}
                <View
                  style={[
                    styles.overlaySection,
                    {
                      top: articlesStartY - 10,
                      left: 0,
                      width: articlesAreaLeft - 10,
                      bottom: 0,
                    },
                  ]}
                  pointerEvents="auto"
                />
                
                {/* Right overlay - right of articles area */}
                <View
                  style={[
                    styles.overlaySection,
                    {
                      top: articlesStartY - 10,
                      left: articlesAreaLeft + articlesAreaWidth + 10,
                      right: 0,
                      bottom: 0,
                    },
                  ]}
                  pointerEvents="auto"
                />
                
                {/* Spotlight ring around articles list area */}
                <View
                  style={[
                    styles.spotlightRing,
                    {
                      left: articlesAreaLeft - 8,
                      top: articlesStartY - 8,
                      width: articlesAreaWidth + 16,
                      height: screenHeight - articlesStartY - insets.bottom + 16,
                      borderRadius: 20,
                    },
                  ]}
                  pointerEvents="none"
                />
              </>
            );
          })()
        ) : currentTourStep === 8 && isSettingsPath(pathname) ? (
          // For profile step on settings page, show cutout overlay highlighting the ProfileHeader section at top
          (() => {
            // ProfileHeader is at the very top, right below safe area
            // Approximate ProfileHeader height is around 200-250px
            const profileHeaderHeight = 250;
            // Start ProfileHeader right at the top (just below safe area + padding)
            const profileStartY = insets.top + 20; // Safe area + ScrollView paddingTop
            const profileAreaWidth = screenWidth - 40; // Full width minus margins (20px each side)
            const profileAreaLeft = 20; // Left margin
            
            // Use measured layout if available, otherwise use estimated position
            // ProfileHeader should be at the top, use measured position if available
            const headerY = targetLayout?.y && targetLayout.y > 0 ? targetLayout.y : profileStartY;
            const headerHeight = targetLayout?.height && targetLayout.height > 0 ? targetLayout.height : profileHeaderHeight;
            const headerX = targetLayout?.x && targetLayout.x > 0 ? targetLayout.x : profileAreaLeft;
            const headerWidth = targetLayout?.width && targetLayout.width > 0 ? targetLayout.width : profileAreaWidth;
            
            return (
              <>
                {/* Top overlay - above ProfileHeader */}
                <View
                  style={[
                    styles.overlaySection,
                    {
                      top: 0,
                      left: 0,
                      right: 0,
                      height: headerY - 10,
                    },
                  ]}
                  pointerEvents="auto"
                />
                
                {/* Left overlay - left of ProfileHeader */}
                <View
                  style={[
                    styles.overlaySection,
                    {
                      top: headerY - 10,
                      left: 0,
                      width: headerX - 10,
                      height: headerHeight + 20,
                    },
                  ]}
                  pointerEvents="auto"
                />
                
                {/* Right overlay - right of ProfileHeader */}
                <View
                  style={[
                    styles.overlaySection,
                    {
                      top: headerY - 10,
                      left: headerX + headerWidth + 10,
                      right: 0,
                      height: headerHeight + 20,
                    },
                  ]}
                  pointerEvents="auto"
                />
                
                {/* Bottom overlay - below ProfileHeader */}
                <View
                  style={[
                    styles.overlaySection,
                    {
                      top: headerY + headerHeight + 10,
                      left: 0,
                      right: 0,
                      bottom: 0,
                    },
                  ]}
                  pointerEvents="auto"
                />
                
                {/* Spotlight ring around ProfileHeader */}
                <View
                  style={[
                    styles.spotlightRing,
                    {
                      left: headerX - 8,
                      top: headerY - 8,
                      width: headerWidth + 16,
                      height: headerHeight + 16,
                      borderRadius: 20,
                    },
                  ]}
                  pointerEvents="none"
                />
              </>
            );
          })()
        ) : currentTourStep === 8 ? (
          // For profile step on wrong screen, don't show overlay - let navigation happen
          null
        ) : currentTourStep === 9 ? (
          // For "You're All Set" step, show full screen dark overlay that extends beyond screen edges
          <View style={styles.darkOverlayFullScreen} pointerEvents="auto" />
        ) : (
          <View style={styles.darkOverlay} pointerEvents="auto" />
        )}
      </View>

      {/* Tooltip - only show on correct screen for step 8 */}
      {(currentTourStep !== 8 || isSettingsPath(pathname)) && (
      <Animated.View
        style={[
          styles.tooltip,
          tooltipPosition,
          {
            opacity: tooltipOpacity,
            transform: [
              {
                scale: tooltipOpacity.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.97, 1],
                }),
              },
            ],
          },
          // Add extra prominence for step 5 (celebration step)
          currentTourStep === 5 && {
            shadowOpacity: 0.5,
            shadowRadius: 20,
            elevation: 12,
          },
        ]}
        accessible={true}
        accessibilityRole="alert"
        pointerEvents="box-none"
      >
        {/* Arrow pointing to target */}
        {currentTourStep !== 5 && currentTourStep !== 6 && currentTourStep !== 7 && currentTourStep !== 8 && currentTourStep !== 9 && (
          <View style={(currentTourStep === 2 || currentTourStep === 3 || currentTourStep === 4) ? styles.arrowDown : styles.arrowUp} />
        )}
        {/* Arrow for calm kit step (step 6) - points up to content */}
        {currentTourStep === 6 && targetLayout && (
          <View style={styles.arrowUp} />
        )}
        {/* Arrow for profile step (step 8) - points up to ProfileHeader */}
        {currentTourStep === 8 && targetLayout && isSettingsPath(pathname) && (
          <View style={styles.arrowUp} />
        )}
        
        <View style={styles.tooltipContent} pointerEvents="auto">
          <Text style={styles.tooltipTitle} accessible={true}>
            {currentStepConfig.title}
          </Text>
          
          <Text style={styles.tooltipDescription} accessible={true}>
            {currentStepConfig.description}
          </Text>
          
          <View style={styles.buttonContainer}>
            <View style={styles.dotsRow}>
              {TOUR_STEPS.map((step, i) => (
                <View
                  key={step.id}
                  style={[styles.dot, i === currentTourStep && styles.dotActive]}
                />
              ))}
            </View>

            <View style={styles.footerActions}>
              {!isLastStep && (
                <TouchableOpacity
                  style={styles.skipButton}
                  onPress={handleSkip}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Skip tour"
                  accessibilityHint="Skip the welcome tour"
                >
                  <Text style={styles.skipButtonText}>Skip</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.nextButton}
                onPress={handleNext}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={isLastStep ? "Finish tour" : "Next step"}
                accessibilityHint={isLastStep ? "Complete the welcome tour" : "Continue to next step of tour"}
              >
                <Text style={styles.nextButtonText}>{isLastStep ? "Begin" : "Next"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Animated.View>
      )}
    </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999999,
    elevation: 999999,
  },

  overlayBackground: {
    flex: 1,
  },
  darkOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 44, 62, 0.62)',
  },
  darkOverlayFullScreen: {
    position: 'absolute',
    top: -2000,
    left: -100,
    right: -100,
    bottom: -2000,
    backgroundColor: 'rgba(16, 44, 62, 0.62)',
  },
  overlaySection: {
    position: 'absolute',
    backgroundColor: 'rgba(16, 44, 62, 0.62)',
  },
  // Soft apricot spotlight ring lifting the highlighted card out of the scrim.
  spotlightRing: {
    position: 'absolute',
    borderWidth: 4,
    borderColor: 'rgba(242, 204, 143, 0.6)',
    backgroundColor: 'transparent',
    shadowColor: '#F2CC8F',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 16,
    elevation: 10,
  },
  tooltip: {
    position: 'absolute',
    backgroundColor: APP_COLORS.paper,
    borderRadius: 20,
    elevation: 8,
    shadowColor: '#102C3E',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.4,
    shadowRadius: 30,
    ...Platform.select({
      web: {
        boxShadow: '0 18px 44px rgba(16, 44, 62, 0.4)',
      },
    }),
  },
  arrowUp: {
    position: 'absolute',
    top: -12,
    left: '50%',
    marginLeft: -12,
    width: 0,
    height: 0,
    borderLeftWidth: 12,
    borderRightWidth: 12,
    borderBottomWidth: 12,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: APP_COLORS.paper,
    elevation: 8,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  arrowDown: {
    position: 'absolute',
    bottom: -16, // Extended to touch the mood icon
    left: '36%', // Moved arrow to the left
    marginLeft: -12,
    width: 0,
    height: 0,
    borderLeftWidth: 12,
    borderRightWidth: 12,
    borderTopWidth: 16, // Extended arrow height
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: APP_COLORS.paper,
    elevation: 8,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  tooltipContent: {
    padding: 20,
  },
  tooltipTitle: {
    fontFamily: APP_FONTS.serif,
    fontSize: 21,
    color: APP_COLORS.ink,
    marginBottom: 8,
  },
  tooltipDescription: {
    fontFamily: APP_FONTS.sans,
    fontSize: 14.5,
    color: APP_COLORS.inkSecondary,
    lineHeight: 22,
    marginBottom: 18,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(16, 44, 62, 0.18)',
  },
  dotActive: {
    width: 18,
    backgroundColor: APP_COLORS.terracotta,
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  skipButton: {
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  skipButtonText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 14,
    color: APP_COLORS.inkFaint,
  },
  nextButton: {
    backgroundColor: APP_COLORS.teal,
    paddingVertical: 11,
    paddingHorizontal: 22,
    borderRadius: 13,
  },
  nextButtonText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 14,
    color: APP_COLORS.cream,
  },
});

export default GlobalTourOverlay; 