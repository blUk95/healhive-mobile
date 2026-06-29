import "react-native-gesture-handler";
import "react-native-reanimated";
import { useFonts } from "expo-font";
import {
  Newsreader_400Regular,
  Newsreader_500Medium,
  Newsreader_500Medium_Italic,
  Newsreader_600SemiBold,
} from "@expo-google-fonts/newsreader";
import {
  HankenGrotesk_400Regular,
  HankenGrotesk_500Medium,
  HankenGrotesk_600SemiBold,
  HankenGrotesk_700Bold,
  HankenGrotesk_800ExtraBold,
} from "@expo-google-fonts/hanken-grotesk";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import React from "react";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "@/utils/keyboardControllerCompat";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { RatingPrompt } from "@/components/RatingPrompt";
import { useRatingPrompt } from "@/hooks/useRatingPrompt";
import { useAppFocus } from "@/hooks/useAppFocus";
import { useOnboardingMusic } from "@/hooks/useOnboardingMusic"; // Add this
import { useStore } from "@/store";
import * as Notifications from 'expo-notifications';
import { useEffect as useEffectNotifications } from 'react';
import { wireNotificationListeners } from '@/utils/notifications';
import { RatingPromptHost } from '../components/RatingPromptController';
import { DailyPromptHost } from '../components/DailyPromptController';
import { logger } from '@/utils/logger';
import { prefetchArticles } from '@/utils/articlesDataLoader';
import { TourRefProvider, useTourRefs } from '@/components/TourRefRegistry';
import GlobalTourOverlay from '@/components/GlobalTourOverlay';
import { PostHogProvider, usePostHog, type PostHogOptions } from 'posthog-react-native';
import { useScreenTracking } from '@/hooks/useScreenTracking';

const POSTHOG_KEY = process.env.EXPO_PUBLIC_POSTHOG_KEY ?? '';

export const unstable_settings = {
  initialRouteName: "index",
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // Mount notification tap listener once
  useEffectNotifications(() => {
    const dispose = wireNotificationListeners();
    return dispose;
  }, []);
  const [loaded, error] = useFonts({
    Newsreader_400Regular,
    Newsreader_500Medium,
    Newsreader_500Medium_Italic,
    Newsreader_600SemiBold,
    HankenGrotesk_400Regular,
    HankenGrotesk_500Medium,
    HankenGrotesk_600SemiBold,
    HankenGrotesk_700Bold,
    HankenGrotesk_800ExtraBold,
  });
  const colorScheme = useColorScheme();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (error) {
      logger.error('Root font load error', String(error));
    }
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
      
      // Prefetch articles in background for instant display
      prefetchArticles().catch(err => {
        logger.warn('Articles prefetch failed', String(err));
      });
      
      setTimeout(() => {
        setIsReady(true);
      }, 100);
    }
  }, [loaded]);

  if (!loaded || !isReady) {
    return null;
  }

  return (
    <KeyboardProvider>
      <TourRefProvider>
        <PostHogProvider
          apiKey={POSTHOG_KEY}
          options={{
            host: 'https://eu.i.posthog.com',
            disabled: !POSTHOG_KEY,
            disableGeoip: true,
            captureAppLifecycleEvents: false,
            captureDeepLinks: false,
          } as PostHogOptions}
        >
          <RootLayoutNav />
        </PostHogProvider>
      </TourRefProvider>
    </KeyboardProvider>
  );
}

function RootLayoutNav() {
  useScreenTracking();
  const analyticsEnabled = useStore((s) => s.analyticsEnabled);
  const posthog = usePostHog();
  useEffect(() => {
    if (analyticsEnabled) posthog.optIn();
    else posthog.optOut();
  }, [analyticsEnabled]);
  const { showRatingPrompt, closeRatingPrompt } = useRatingPrompt();
  const isOnboardingComplete = useStore((s) => s.isOnboardingComplete);
  const isTourVisible = useStore((s) => s.isTourVisible);
  const isTourActuallyRendering = useStore((s) => s.isTourActuallyRendering);
  const { refs } = useTourRefs();
  const tourRefs = refs.current;
  
  // Start onboarding music (hook handles conditional logic internally)
  useOnboardingMusic();
  
  useAppFocus();

  React.useEffect(() => {
    if (!__DEV__) return;
    console.log('[RootLayoutNav] tab bar / tour', {
      isTourVisible,
      isTourActuallyRendering,
    });
  }, [isTourVisible, isTourActuallyRendering]);
  
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <StatusBar style="auto" />
          <Stack>
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen 
              name="onboarding" 
              options={{ 
                headerShown: false,
                animation: "slide_from_right"
              }} 
            />
 
            <Stack.Screen 
              name="(tabs)" 
              redirect={!isOnboardingComplete}
              options={{ 
                headerShown: false,
                animation: "fade"
              }} 
            />
            {/* Standalone milestones screen (moved out of tabs) */}
            <Stack.Screen 
              name="milestones" 
              options={{ 
                headerShown: false,
                animation: "slide_from_right"
              }} 
            />
            {/* Inward minutes-active trends screen */}
            <Stack.Screen
              name="minutes-active"
              options={{
                headerShown: false,
                animation: "slide_from_right"
              }}
            />
            {/* Inward ROM (range of motion) tracker screen */}
            <Stack.Screen
              name="rom-log"
              options={{ headerShown: false, animation: "slide_from_right" }}
            />
            {/* Inward exercise log screen */}
            <Stack.Screen
              name="exercise-log"
              options={{ headerShown: false, animation: "slide_from_right" }}
            />
            <Stack.Screen
              name="add-milestone"
              options={{
                headerShown: false,
                presentation: "transparentModal",
                animation: "fade"
              }}
            />
            <Stack.Screen 
              name="share" 
              options={{ 
                headerShown: false,
                presentation: "modal"
              }} 
            />
            <Stack.Screen 
              name="legal" 
              options={{ 
                headerShown: false,
                presentation: "modal"
              }} 
            />
            <Stack.Screen
              name="article/[id]"
              options={{ headerShown: false, presentation: "modal" }}
            />
            {/* Profile/Settings — full-screen slide-up modal, opened from the
                Home header avatar via router.push('/settings'). */}
            <Stack.Screen
              name="settings"
              options={{
                headerShown: false,
                presentation: "fullScreenModal",
                animation: "slide_from_bottom"
              }}
            />
            <Stack.Screen
              name="bookmarks"
              options={{ headerShown: false, presentation: "modal" }}
            />
            <Stack.Screen
              name="daily-prompt"
              options={{ headerShown: false, presentation: "modal" }}
            />
            <Stack.Screen
              name="low-mood-prompt"
              options={{ headerShown: false, presentation: "modal" }}
            />
            <Stack.Screen 
              name="your-quotes" 
              options={{ 
                headerShown: false,
                animation: "slide_from_right"
              }} 
            />
            <Stack.Screen
              name="journal/index"
              options={{
                headerShown: false,
                animation: "slide_from_right"
              }}
            />
            <Stack.Screen
              name="journal/[id]"
              options={{
                headerShown: false,
                animation: "slide_from_right"
              }}
            />
            <Stack.Screen 
              name="meditation" 
              options={{ 
                headerShown: false,
                animation: "slide_from_right"
              }} 
            />
            <Stack.Screen 
              name="breathing" 
              options={{ 
                headerShown: false,
                animation: "slide_from_right"
              }} 
            />
            <Stack.Screen
              name="profile-edit"
              options={{
                headerShown: false,
                animation: "slide_from_right",
              }}
            />
          </Stack>
          {isOnboardingComplete && (
            <>
              <RatingPromptHost />
              <DailyPromptHost />
            </>
          )}
          {showRatingPrompt && (
            <RatingPrompt 
              visible={showRatingPrompt} 
              onClose={closeRatingPrompt} 
            />
          )}
          {/* Root-level tour overlay - blocks all touches including tab bar */}
          {isOnboardingComplete && (
            <GlobalTourOverlay
              targetButtonRef={tourRefs.targetButtonRef}
              greetingRef={tourRefs.greetingRef}
              summaryRef={tourRefs.summaryRef}
              greetingAndSummaryRef={tourRefs.greetingAndSummaryRef}
              moodTabRef={tourRefs.moodTabRef}
              moodChartRef={tourRefs.moodChartRef}
              moodDistributionRef={tourRefs.moodDistributionRef}
              communityRef={tourRefs.communityRef}
                      milestonesWidgetRef={tourRefs.milestonesWidgetRef}
                      breathingRef={tourRefs.breathingRef}
                      calmKitRef={tourRefs.calmKitRef}
                      insightsRef={tourRefs.insightsRef}
              profileRef={tourRefs.profileRef}
              getStartedRef={tourRefs.getStartedRef}
            />
          )}
        </GestureHandlerRootView>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}