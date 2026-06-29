import React, { useEffect, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SPACING } from '@/src/ui/spacing';
import { TYPOGRAPHY } from '@/src/ui/typography';
import { router } from 'expo-router';
import { COLORS } from '@/constants/colors';
import { LinearGradient } from 'expo-linear-gradient';
import { Activity, BookOpen, Bookmark, Moon, Play, Wind } from 'lucide-react-native';
import { useTourRefs } from '@/components/TourRefRegistry';
import { useStore } from '@/store';

type DayPart = 'morning' | 'midday' | 'afternoon' | 'evening' | 'night';

type FeaturedContent = {
  title: string;
  contextLabel: string;
  action: () => void;
  gradient: readonly [string, string];
};

const getDayPart = (): DayPart => {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 14) return 'midday';
  if (hour >= 14 && hour < 18) return 'afternoon';
  if (hour >= 18 && hour < 21) return 'evening';
  return 'night';
};

const getGreetingForDayPart = (dayPart: DayPart): string => {
  if (dayPart === 'morning') return 'Good morning';
  if (dayPart === 'midday') return 'Good afternoon';
  if (dayPart === 'afternoon') return 'Good afternoon';
  if (dayPart === 'evening') return 'Good evening';
  return 'Good night';
};

const getDailyIndex = (arrayLength: number): number => {
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
  );
  return dayOfYear % arrayLength;
};

const getFeaturedContent = (dayPart: DayPart): FeaturedContent => {
  const morningLabels = [
    'Good morning, start here',
    'A gentle way to begin',
    'Wake up slowly, breathe first',
    'Morning is yours',
    'Set the tone for today',
  ];
  const middayLabels = [
    'A midday reset for you',
    'Pause. Just for a moment.',
    'Halfway through, breathe',
    'A few minutes, just for you',
    'Clear your head',
  ];
  const afternoonLabels = [
    'For this afternoon',
    'Let the day soften a little',
    "Release what's built up",
    'A quiet moment before evening',
    "You've earned a reset",
  ];
  const eveningLabels = [
    'Wind down this evening',
    'The day is done. Rest now',
    'Settle in for the evening',
    'Let go of today',
    'Evening is for you',
  ];
  const nightLabels = [
    'Time to rest',
    'Let sleep come gently',
    'The night is quiet. Follow it',
    'Ease into rest',
    'Nothing more to do today',
  ];

  if (dayPart === 'morning') return {
    title: 'Alert Breathing',
    contextLabel: morningLabels[getDailyIndex(morningLabels.length)],
    action: () =>
      router.push({
        pathname: '/breathing',
        params: { videoId: 'alert-breathing', source: 'calm_kit_featured' },
      }),
    gradient: ['#FDF3C8', '#FAE89A'] as const,
  };
  if (dayPart === 'midday') return {
    title: 'Focus Breathing',
    contextLabel: middayLabels[getDailyIndex(middayLabels.length)],
    action: () =>
      router.push({
        pathname: '/breathing',
        params: { videoId: 'focus-breathing', source: 'calm_kit_featured' },
      }),
    gradient: ['#D4EDD4', '#B8DFB8'] as const,
  };
  if (dayPart === 'afternoon') return {
    title: 'Destress Breathing',
    contextLabel: afternoonLabels[getDailyIndex(afternoonLabels.length)],
    action: () =>
      router.push({
        pathname: '/breathing',
        params: { videoId: 'destress-breathing', source: 'calm_kit_featured' },
      }),
    gradient: ['#F9DECA', '#F5C4A8'] as const,
  };
  if (dayPart === 'evening') return {
    title: 'Unwind Meditation',
    contextLabel: eveningLabels[getDailyIndex(eveningLabels.length)],
    action: () =>
      router.push({
        pathname: '/meditation',
        params: { trackId: 'dark-ambient', minutes: '20', source: 'calm_kit_featured' },
      }),
    gradient: ['#E0D4F0', '#C8B8E8'] as const,
  };
  return {
    title: 'Sleep Breathing',
    contextLabel: nightLabels[getDailyIndex(nightLabels.length)],
    action: () =>
      router.push({
        pathname: '/breathing',
        params: { videoId: 'sleep-breathing', source: 'calm_kit_featured' },
      }),
    gradient: ['#C8D8F0', '#A8BEE8'] as const,
  };
};

export default function CalmKitScreen() {
  const { setRefs } = useTourRefs();
  const { userName } = useStore();
  const calmKitRef = useRef<React.ElementRef<typeof View>>(null);
  const dayPart = useMemo(() => getDayPart(), []);
  const greeting = useMemo(() => getGreetingForDayPart(dayPart), [dayPart]);
  const featured = useMemo(() => getFeaturedContent(dayPart), [dayPart]);

  // Register refs with tour registry
  useEffect(() => {
    setRefs({ calmKitRef });
  }, [setRefs]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: COLORS.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View ref={calmKitRef} style={styles.fullContent}>
          <View style={styles.header}>
            <Text style={[styles.greeting, { color: COLORS.text }]}>
              {userName && userName.trim() !== '' ? `${greeting}, ${userName}` : greeting}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.featuredCard}
            onPress={featured.action}
            activeOpacity={0.9}
          >
            <LinearGradient colors={[...featured.gradient]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.featuredGradient}>
              <View style={styles.featuredTextWrap}>
                <Text style={[styles.featuredTitle, { color: COLORS.text }]}>{featured.title}</Text>
                <Text style={[styles.featuredContextLabel, { color: COLORS.text }]}>{featured.contextLabel}</Text>
              </View>
              <View style={styles.playButton}>
                <Play size={20} color={COLORS.text} />
              </View>
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: COLORS.text }]}>Practices</Text>
            <View style={styles.practiceGrid}>
              <TouchableOpacity
                style={styles.practiceCard}
                onPress={() =>
                  router.push({ pathname: '/breathing', params: { source: 'calm_kit_practice' } })
                }
                activeOpacity={0.9}
              >
                <LinearGradient colors={['#DDECF4', '#CFE1F5']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.practiceGradient}>
                  <Wind size={22} color={COLORS.text} />
                  <Text style={[styles.practiceTitle, { color: COLORS.text }]}>Breathe</Text>
                  <Text style={[styles.practiceDescription, { color: COLORS.text }]}>Steady your breath in a few guided minutes.</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.practiceCard}
                onPress={() =>
                  router.push({ pathname: '/meditation', params: { source: 'calm_kit_practice' } })
                }
                activeOpacity={0.9}
              >
                <LinearGradient colors={['#E7DCF4', '#D6C9EC']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.practiceGradient}>
                  <Moon size={22} color={COLORS.text} />
                  <Text style={[styles.practiceTitle, { color: COLORS.text }]}>Meditate</Text>
                  <Text style={[styles.practiceDescription, { color: COLORS.text }]}>Quiet the mind with calming guided audio.</Text>
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.practiceCard}
                onPress={() => router.push('/journal')}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={['#F9DECA', '#F5C4A8']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.practiceGradient}
                >
                  <BookOpen size={22} color={COLORS.text} />
                  <Text style={[styles.practiceTitle, { color: COLORS.text }]}>Journal</Text>
                  <Text style={[styles.practiceDescription, { color: COLORS.text }]}>
                    Write freely. Notes, thoughts, what helped.
                  </Text>
                </LinearGradient>
              </TouchableOpacity>

              {__DEV__ ? (
                <View style={styles.practiceCard}>
                  <LinearGradient colors={['#E8E4DE', '#DDD6CC']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.practiceGradient}>
                    <Activity size={22} color={COLORS.text} />
                    <Text style={[styles.practiceTitle, { color: COLORS.text }]}>Yoga</Text>
                    <Text style={[styles.practiceDescription, { color: COLORS.text }]}>Coming soon.</Text>
                  </LinearGradient>
                </View>
              ) : null}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: COLORS.text }]}>Saved</Text>
            <TouchableOpacity
              style={styles.savedCard}
              onPress={() => router.push('/your-quotes')}
              activeOpacity={0.9}
            >
              <View style={styles.savedIconWrap}>
                <Bookmark size={18} color={COLORS.primary} />
              </View>
              <View style={styles.savedContent}>
                <Text style={[styles.savedTitle, { color: COLORS.text }]}>Your quotes</Text>
                <Text style={[styles.savedDescription, { color: COLORS.textSecondary }]}>Revisit your saved inspiration.</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    paddingHorizontal: SPACING.MD,
    paddingBottom: 112,
    gap: SPACING.LG,
  },
  fullContent: {
    gap: SPACING.LG,
  },
  header: {
    paddingTop: SPACING.MD,
    gap: SPACING.XS,
  },
  greeting: {
    fontSize: TYPOGRAPHY.h2,
    fontWeight: '700',
  },
  featuredCard: {
    minHeight: 180,
    borderRadius: 24,
    overflow: 'hidden',
    boxShadow: '0 8px 24px rgba(93, 78, 55, 0.14)',
  },
  featuredGradient: {
    minHeight: 180,
    paddingVertical: SPACING.LG,
    paddingHorizontal: SPACING.MD,
    justifyContent: 'space-between',
    gap: SPACING.MD,
  },
  featuredTextWrap: {
    gap: SPACING.SM,
    paddingRight: SPACING.XL,
  },
  featuredContextLabel: {
    fontSize: TYPOGRAPHY.body,
    fontWeight: '500',
  },
  featuredTitle: {
    fontSize: TYPOGRAPHY.h3,
    fontWeight: '700',
  },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  section: {
    gap: SPACING.SM,
  },
  sectionTitle: {
    fontSize: TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  practiceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.SM,
  },
  practiceCard: {
    width: '48%',
    minHeight: 140,
    borderRadius: 18,
    overflow: 'hidden',
    boxShadow: '0 6px 16px rgba(93, 78, 55, 0.10)',
  },
  practiceGradient: {
    minHeight: 140,
    padding: SPACING.MD,
    gap: SPACING.SM,
    justifyContent: 'center',
  },
  practiceTitle: {
    fontSize: TYPOGRAPHY.body,
    fontWeight: '700',
  },
  practiceDescription: {
    fontSize: TYPOGRAPHY.small,
    fontWeight: '500',
  },
  savedCard: {
    minHeight: 60,
    borderRadius: 16,
    backgroundColor: COLORS.cardBackground,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.MD,
    paddingVertical: SPACING.SM,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.SM,
    boxShadow: '0 4px 10px rgba(93, 78, 55, 0.08)',
  },
  savedIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.backgroundLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedContent: {
    flex: 1,
    gap: 2,
  },
  savedTitle: {
    fontSize: TYPOGRAPHY.body,
    fontWeight: '700',
  },
  savedDescription: {
    fontSize: TYPOGRAPHY.small,
    fontWeight: '500',
  },
});


