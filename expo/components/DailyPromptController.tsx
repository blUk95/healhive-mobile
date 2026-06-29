import React, { useEffect, useCallback, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useStore } from '@/store';

type Period = 'morning' | 'evening';

// Simple event bus for manual triggers
let subscribers: Array<(period: Period) => void> = [];

export function showDailyPrompt(period: Period) {
  try {
    subscribers.forEach((cb) => cb(period));
  } catch {}
}

function isToday(dateStr: string | null): boolean {
  if (!dateStr) return false;
  try {
    // morning/evening flags use toDateString()
    return dateStr === new Date().toDateString();
  } catch {
    return false;
  }
}

export function withinWindow(now: Date): Period | null {
  const hour = now.getHours();
  // Morning window: 5:00 - 12:00
  if (hour >= 5 && hour < 12) return 'morning';
  // Evening window: 18:00 - 23:59
  if (hour >= 18 && hour <= 23) return 'evening';
  return null;
}

export function DailyPromptHost() {
  const dailyPromptMorningDate = useStore((s) => s.dailyPromptMorningDate);
  const dailyPromptEveningDate = useStore((s) => s.dailyPromptEveningDate);
  const isOnboardingComplete = useStore((s) => s.isOnboardingComplete);
  const hasCompletedFirstCheckIn = useStore((s) => s.hasCompletedFirstCheckIn);
  const isFirstOpenAfterOnboarding = useStore((s) => s.isFirstOpenAfterOnboarding);
  const router = useRouter();
  const pathname = usePathname();
  const isPromptOpen = pathname === '/daily-prompt';

  const routerRef = useRef(router);
  const pathnameRef = useRef(pathname);
  routerRef.current = router;
  pathnameRef.current = pathname;

  const openPrompt = useCallback((period: Period, firstCheckInFlow: boolean) => {
    if (pathnameRef.current === '/daily-prompt') return;
    routerRef.current.push({
      pathname: '/daily-prompt',
      params: {
        period,
        firstCheckInFlow: firstCheckInFlow ? '1' : '0',
      },
    });
  }, []);

  const openPromptRef = useRef(openPrompt);
  openPromptRef.current = openPrompt;

  // Subscribe for manual triggers
  useEffect(() => {
    const open = (p: Period) => {
      openPromptRef.current(p, false);
    };
    subscribers.push(open);
    return () => {
      subscribers = subscribers.filter((s) => s !== open);
    };
  }, []);

  // Auto-scheduling on mount, route changes, and when app becomes active
  useEffect(() => {
    const evaluate = () => {
      if (pathname === '/' || pathname === '/index') {
        if (__DEV__) {
          console.log('[DailyPromptHost] evaluate: skip (on welcome/index route)', { pathname });
        }
        return;
      }

      if (!isOnboardingComplete) {
        if (__DEV__) console.log('[DailyPromptHost] evaluate: skip (onboarding incomplete)');
        return;
      }

      // First check-in after onboarding is optional on Home (see Home first-check-in card).
      if (isFirstOpenAfterOnboarding && !hasCompletedFirstCheckIn) {
        if (__DEV__) {
          console.log('[DailyPromptHost] evaluate: skip auto-open (first check-in card on Home)');
        }
        return;
      }

      if (!hasCompletedFirstCheckIn) {
        if (__DEV__) console.log('[DailyPromptHost] evaluate: skip (first check-in not done)');
        return;
      }

      const now = new Date();
      const win = withinWindow(now);
      if (win === 'morning' && !isToday(dailyPromptMorningDate)) {
        if (__DEV__) console.log('[DailyPromptHost] evaluate: OPEN morning');
        openPromptRef.current('morning', false);
      } else if (win === 'evening' && !isToday(dailyPromptEveningDate)) {
        if (__DEV__) console.log('[DailyPromptHost] evaluate: OPEN evening');
        openPromptRef.current('evening', false);
      } else {
        if (__DEV__) {
          console.log('[DailyPromptHost] evaluate: skip / not due', {
            win,
            morningToday: isToday(dailyPromptMorningDate),
            eveningToday: isToday(dailyPromptEveningDate),
          });
        }
      }
    };

    evaluate();

    const onAppStateChange = (state: AppStateStatus) => {
      if (state === 'active') {
        evaluate();
      }
    };
    const sub = AppState.addEventListener('change', onAppStateChange);
    return () => sub.remove();
  }, [
    pathname,
    dailyPromptMorningDate,
    dailyPromptEveningDate,
    isOnboardingComplete,
    hasCompletedFirstCheckIn,
    isFirstOpenAfterOnboarding,
  ]);

  useEffect(() => {
    if (!__DEV__) return;
    console.log('[DailyPromptHost] render branch', {
      isOnboardingComplete,
      hasCompletedFirstCheckIn,
      hostVisible: isPromptOpen,
    });
  }, [isOnboardingComplete, hasCompletedFirstCheckIn, isPromptOpen]);

  if (!isOnboardingComplete) return null;
  return null;
}
