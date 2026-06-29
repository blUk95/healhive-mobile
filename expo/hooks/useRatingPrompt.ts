import * as StoreReview from 'expo-store-review';
import { Platform, Linking } from 'react-native';
import { useState, useEffect, useRef, useMemo } from 'react';
import { useStore } from '@/store';
import { showRatingFallback } from '@/components/RatingPromptController';
import { logger } from '@/utils/logger';

export type TriggerType = 'milestone' | 'positive_mood' | 'streak' | 'export' | 'manual';

const COOLDOWN_DAYS_BASE = 90;
const MIN_DAYS_SINCE_INSTALL_BASE = 3;
const MIN_SESSIONS_BASE = 3;
const MAX_ATTEMPTS_YEAR = 3;
const POSITIVE_MOOD_THRESHOLD = 4;

const DEBUG_RATE = false; // set true for testing builds only
const COOLDOWN_DAYS = DEBUG_RATE ? 0 : COOLDOWN_DAYS_BASE;
const MIN_DAYS_SINCE_INSTALL = DEBUG_RATE ? 0 : MIN_DAYS_SINCE_INSTALL_BASE;
const MIN_SESSIONS = DEBUG_RATE ? 0 : MIN_SESSIONS_BASE;

function logEvent(name: string, params?: any) {
  try {
    logger.event(`[analytics] ${name}`, params || {});
  } catch {}
}

function openStoreListing() {
  const iosId = '6751166353'; // real Apple ID
  const androidPkg = 'com.yourcompany.healing-journey-tracker'; // from app.json
  if (Platform.OS === 'ios') {
    Linking.openURL(`itms-apps://itunes.apple.com/app/id${iosId}?action=write-review`);
  } else {
    Linking.openURL(`market://details?id=${androidPkg}`);
  }
}

function withinYear(date: Date) {
  const now = new Date();
  return now.getFullYear() === date.getFullYear();
}

function daysBetweenUTC(a: Date, b: Date): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.floor((utcA - utcB) / msPerDay);
}

let inFlight = false;
export async function maybePromptForRating(trigger: TriggerType, opts?: { moodValue?: number }) {
  if (inFlight) return false;
  inFlight = true;
  try {
    // Ensure installDate exists for older users
    const current = useStore.getState() as any;
    if (!current.installDate) {
      useStore.setState({ installDate: new Date().toISOString() } as any);
    }

    const state = useStore.getState();
    const setState = useStore.setState;

    const {
      installDate,
      sessionCount,
      rate_lastPromptAt,
      rate_promptCount = 0,
      rate_promptCountYear = 0,
      rate_neverAsk,
      lastCrashAt,
      lastPurchaseFailAt,
    } = (state as any);

    // Guardrails & analytics logs
    if (rate_neverAsk) { logEvent('rate_prompt_blocked_by_rules', { reason: 'never_ask' }); return false; }
    if (!installDate || daysBetweenUTC(new Date(), new Date(installDate)) < MIN_DAYS_SINCE_INSTALL) { logEvent('rate_prompt_blocked_by_rules', { reason: 'too_early_since_install' }); return false; }
    if ((sessionCount ?? 0) < MIN_SESSIONS) { logEvent('rate_prompt_blocked_by_rules', { reason: 'too_few_sessions' }); return false; }
    if (rate_lastPromptAt) {
      const since = daysBetweenUTC(new Date(), new Date(rate_lastPromptAt));
      if (since < COOLDOWN_DAYS) { logEvent('rate_prompt_blocked_by_rules', { reason: 'cooldown' }); return false; }
    }
    if (rate_promptCountYear >= MAX_ATTEMPTS_YEAR) { logEvent('rate_prompt_blocked_by_rules', { reason: 'annual_cap' }); return false; }
    const todayStr = new Date().toDateString();
    if (lastCrashAt && new Date(lastCrashAt).toDateString() === todayStr) { logEvent('rate_prompt_blocked_by_rules', { reason: 'crash_today' }); return false; }
    if (lastPurchaseFailAt && new Date(lastPurchaseFailAt).toDateString() === todayStr) { logEvent('rate_prompt_blocked_by_rules', { reason: 'purchase_fail_today' }); return false; }
    if (trigger === 'positive_mood' && (opts?.moodValue ?? 0) < POSITIVE_MOOD_THRESHOLD) { logEvent('rate_prompt_blocked_by_rules', { reason: 'mood_below_threshold' }); return false; }

    logEvent('rate_prompt_shown', { platform: Platform.OS, trigger_type: trigger, is_fallback: false });

    let shown = false;
    try {
      const isAvail = await StoreReview.isAvailableAsync();
      if (isAvail) {
        await StoreReview.requestReview();
        shown = true;
        logEvent('rate_prompt_api_result', { platform: Platform.OS, result: 'requested' });
      } else {
        logEvent('rate_prompt_api_result', { platform: Platform.OS, result: 'unavailable' });
      }
    } catch (e) {
      logEvent('rate_prompt_api_result', { platform: Platform.OS, result: 'error' });
    }

    if (!shown) {
      const choice = await showRatingFallback();
      if (choice === 'rate') {
        logEvent('rate_prompt_rate_clicked', { is_fallback: true });
        openStoreListing();
      } else if (choice === 'never') {
        setState({ rate_neverAsk: true } as any);
      } else {
        logEvent('rate_prompt_dismissed', { is_fallback: true });
      }
    }

    const now = new Date();
    const newYearCount = (rate_lastPromptAt && withinYear(new Date(rate_lastPromptAt))) ? (rate_promptCountYear + 1) : 1;
    setState({
      rate_lastPromptAt: now.toISOString(),
      rate_promptCount: rate_promptCount + 1,
      rate_promptCountYear: newYearCount,
      rate_lastTriggerType: trigger,
    } as any);

    return true;
  } finally {
    inFlight = false;
  }
}

export const useRatingPrompt = () => {
  const [showRatingPrompt, setShowRatingPrompt] = useState(false);
  const hasInitialized = useRef(false);
  
  // Create stable callback ref
  const closeRatingPromptRef = useRef(() => setShowRatingPrompt(false));
  closeRatingPromptRef.current = () => setShowRatingPrompt(false);

  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;
    
    // Get store state and call methods synchronously
    const store = useStore.getState();
    store.incrementAppOpenCount();
    store.startSession();
    
    return () => { 
      try {
        useStore.getState().endSession();
      } catch (e) {
        // Ignore errors during cleanup
      }
    };
  }, []); // Empty dependency array - only run once

  // Memoize the return object with stable function reference
  return useMemo(() => ({ 
    showRatingPrompt, 
    closeRatingPrompt: () => closeRatingPromptRef.current()
  }), [showRatingPrompt]);
};