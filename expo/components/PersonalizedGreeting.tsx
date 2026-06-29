import React, { useEffect, useMemo, useRef } from 'react';
import { Text, View, StyleSheet, Animated, Platform } from 'react-native';
import { useStore } from '@/store';
import { APP_COLORS, APP_FONTS } from '@/constants/appTheme';

interface PersonalizedGreetingProps {
  isFirstOpen?: boolean;
}

/** Render the greeting with the user's name as an italic deep-teal accent. */
function renderGreeting(greeting: string, userName?: string | null) {
  const name = userName?.trim();
  if (!name || !greeting.includes(name)) {
    return <Text style={styles.greetingText}>{greeting}</Text>;
  }
  const idx = greeting.indexOf(name);
  return (
    <Text style={styles.greetingText}>
      {greeting.slice(0, idx)}
      <Text style={styles.greetingName}>{name}</Text>
      {greeting.slice(idx + name.length)}
    </Text>
  );
}

/** Deterministic 0..1 and integer bucket from date + name (stable for the calendar day, no Math.random). */
function greetingEntropy(dateKey: string, userName: string): { unit: number; altIndex: number } {
  let h = 0;
  const seed = `${dateKey}|${userName}`;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const unit = (h % 10000) / 10000;
  const altIndex = Math.floor((h >>> 8) % 4);
  return { unit, altIndex };
}

const PersonalizedGreeting: React.FC<PersonalizedGreetingProps> = ({ isFirstOpen = false }) => {
  const userName = useStore((s) => s.userName);
  const sessionCount = useStore((s) => s.sessionCount);
  const isFirstOpenAfterOnboarding = useStore((s) => s.isFirstOpenAfterOnboarding);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(-20)).current;

  const getCurrentDate = () => {
    const now = new Date();
    const weekday = now.toLocaleDateString('en-US', { weekday: 'long' });
    const h = now.getHours();
    const daypart = h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
    return `${weekday} · ${daypart}`;
  };

  useEffect(() => {
    // Only animate on native platforms to avoid web performance issues
    if (Platform.OS !== 'web') {
      // Gentle fade-in and slide-up animation
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600, // Shorter duration
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 400, // Shorter duration
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // On web, just set the values directly
      fadeAnim.setValue(1);
      slideAnim.setValue(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty deps - only run once on mount

  const dateKey = new Date().toDateString();
  const hour = new Date().getHours();

  /** First landing after onboarding or first session(s) — never use "Welcome back". */
  const isFirstTimeLive =
    isFirstOpen ||
    (sessionCount ?? 0) <= 1 ||
    isFirstOpenAfterOnboarding;
  const firstTimeLockedRef = useRef<boolean | null>(null);
  if (firstTimeLockedRef.current === null) {
    firstTimeLockedRef.current = isFirstTimeLive;
  }
  const isFirstTime = firstTimeLockedRef.current;

  const greeting = useMemo(() => {
    if (!userName || userName.trim() === '') {
      return isFirstTime ? 'Welcome to HealHive' : 'Welcome back';
    }

    const { unit, altIndex } = greetingEntropy(dateKey, userName);
    const shouldShowAlternative = unit < 0.25;

    if (shouldShowAlternative) {
      if (isFirstTime) {
        const alternatives = [
          `Welcome to HealHive, ${userName}`,
          `Hi ${userName}, glad you're here`,
          `Hey ${userName}, welcome aboard`,
          `Hope you're doing okay today, ${userName}`,
        ];
        return alternatives[altIndex % alternatives.length];
      }
      const alternatives = [
        `Hey ${userName}, good to see you`,
        `Hope you're doing okay today, ${userName}`,
        `Hi ${userName}, you're doing great`,
        `Welcome back, ${userName}. One step at a time.`,
      ];
      return alternatives[altIndex % alternatives.length];
    }

    if (hour < 12) {
      return `Good morning, ${userName}`;
    }
    if (hour < 18) {
      return `Good afternoon, ${userName}`;
    }
    return `Good evening, ${userName}`;
  }, [
    userName,
    isFirstTime,
    dateKey,
    hour,
  ]);

  return (
    <Animated.View 
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}
    >
      <Text style={styles.dateText}>{getCurrentDate()}</Text>
      {renderGreeting(greeting, userName)}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 4,
    paddingHorizontal: 2,
  },
  dateText: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 12,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: APP_COLORS.inkMuted,
    marginBottom: 6,
  },
  greetingText: {
    fontFamily: APP_FONTS.serif,
    fontSize: 32,
    color: APP_COLORS.ink,
    lineHeight: 34,
    letterSpacing: -0.4,
  },
  greetingName: {
    fontFamily: APP_FONTS.serifItalic,
    color: APP_COLORS.tealDeep,
  },
});

export { PersonalizedGreeting };