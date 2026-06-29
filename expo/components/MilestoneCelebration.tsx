import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Platform,
  Share,
  Alert,
  AccessibilityInfo,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, RadialGradient, Stop, Ellipse, G, Line, Circle, Path } from 'react-native-svg';
import { Share2 } from 'lucide-react-native';
import { APP_COLORS, APP_FONTS } from '@/constants/appTheme';
import { MIN_TAP_TARGET } from '@/src/ui/layout';
import { Milestone } from '@/types';
import type { RecoveryEntryType } from '@/utils/date';
import { getMilestoneRecoveryDay } from '@/utils/milestoneDate';
import { logger } from '@/utils/logger';
import * as Haptics from 'expo-haptics';
import { maybePromptForRating } from '@/hooks/useRatingPrompt';

interface MilestoneCelebrationProps {
  visible: boolean;
  milestone: Milestone;
  daysSinceSurgery: number;
  surgeryDate: string;
  entryType?: RecoveryEntryType;
  onClose: () => void;
}

/** Sun-disc / blooming-node emblem — a grounded "reached" mark, not confetti. */
function BloomEmblem() {
  const rays: [number, number, number, number][] = [
    [75, 20, 75, 4],
    [113, 37, 124, 26],
    [130, 75, 146, 75],
    [113, 113, 124, 124],
    [75, 130, 75, 146],
    [37, 113, 26, 124],
    [20, 75, 4, 75],
    [37, 37, 26, 26],
  ];
  return (
    <Svg width={150} height={150} viewBox="0 0 150 150" fill="none">
      <G stroke="#E2A877" strokeWidth={2} opacity={0.7}>
        {rays.map(([x1, y1, x2, y2], i) => (
          <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeLinecap="round" />
        ))}
      </G>
      <Circle cx={75} cy={75} r={56} fill="none" stroke="#F2CC8F" strokeWidth={2.5} />
      <Circle cx={75} cy={75} r={42} fill="#F6D9BC" />
      <Circle cx={75} cy={75} r={42} fill="none" stroke="#E07A5F" strokeWidth={2.5} />
      <Path
        d="M58 76l11 11 24-26"
        stroke="#C2553B"
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

export const MilestoneCelebration: React.FC<MilestoneCelebrationProps> = ({
  visible,
  milestone,
  daysSinceSurgery,
  surgeryDate,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const enter = useRef(new Animated.Value(0)).current;

  const dayNumber = getMilestoneRecoveryDay(milestone, surgeryDate) ?? daysSinceSurgery;

  useEffect(() => {
    let cancelled = false;
    if (!visible) {
      enter.setValue(0);
      return;
    }
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    // Gentle, bounce-free entrance; skip entirely under reduce-motion.
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) {
          enter.setValue(1);
        } else {
          Animated.timing(enter, {
            toValue: 1,
            duration: 420,
            useNativeDriver: true,
          }).start();
        }
      })
      .catch(() => enter.setValue(1));
    return () => {
      cancelled = true;
    };
  }, [visible, enter]);

  const handleDone = () => {
    onClose();
    try {
      maybePromptForRating('milestone');
    } catch {}
  };

  const handleShare = async () => {
    const message = `Milestone reached: ${milestone.title} — day ${dayNumber} of my recovery, tracked with HealHive.`;
    try {
      await Share.share({ message });
      try {
        maybePromptForRating('export');
      } catch {}
    } catch (error) {
      logger.error('Error sharing milestone', error as any);
      Alert.alert('Unable to share', 'Please try again.');
    }
  };

  // Milestone name with its final word italic + deep coral.
  const words = milestone.title.trim().replace(/[.]+$/, '').split(/\s+/);
  const lastWord = words.pop() ?? '';
  const headWords = words.join(' ');

  const animatedStyle = {
    opacity: enter,
    transform: [
      {
        scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }),
      },
    ],
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleDone}>
      <LinearGradient
        colors={['#FCEFD9', '#F8DFC0', '#F2C9A8']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.root}
      >
        <Svg
          style={StyleSheet.absoluteFillObject}
          viewBox="0 0 393 852"
          preserveAspectRatio="none"
          pointerEvents="none"
        >
          <Defs>
            <RadialGradient id="celebGlow" cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor="#FFF1D6" stopOpacity="0.9" />
              <Stop offset="1" stopColor="#FFF1D6" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Ellipse cx="196" cy="300" rx="280" ry="230" fill="url(#celebGlow)" />
        </Svg>

        <Animated.View style={[styles.content, animatedStyle]}>
          <BloomEmblem />
          <Text style={styles.eyebrow}>MILESTONE REACHED</Text>
          <Text style={styles.name}>
            {headWords ? `${headWords} ` : ''}
            <Text style={styles.nameAccent}>{lastWord}.</Text>
          </Text>
          <Text style={styles.body}>
            Reached on day {dayNumber} of your recovery. Worth marking.
          </Text>

          <View style={[styles.actions, { marginBottom: insets.bottom }]}>
            <TouchableOpacity
              style={styles.shareButton}
              onPress={handleShare}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Share this milestone"
            >
              <Share2 size={20} color="#C07A45" strokeWidth={2} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.doneButton}
              onPress={handleDone}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Done"
            >
              <Text style={styles.doneButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </LinearGradient>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 36,
    textAlign: 'center',
  },
  eyebrow: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 12,
    letterSpacing: 1.6,
    color: '#C07A45',
    marginTop: 28,
    textAlign: 'center',
  },
  name: {
    fontFamily: APP_FONTS.serif,
    fontSize: 38,
    lineHeight: 40,
    letterSpacing: -0.5,
    color: APP_COLORS.ink,
    marginTop: 12,
    textAlign: 'center',
  },
  nameAccent: {
    fontFamily: APP_FONTS.serifItalic,
    fontStyle: 'italic',
    color: '#C2553B',
  },
  body: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 16,
    lineHeight: 24,
    color: '#6E5A4A',
    maxWidth: 280,
    marginTop: 14,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 11,
    marginTop: 34,
    width: '100%',
    maxWidth: 300,
  },
  shareButton: {
    width: 54,
    height: 54,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: APP_COLORS.terracotta,
    backgroundColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButton: {
    flex: 1,
    height: 54,
    borderRadius: 16,
    backgroundColor: APP_COLORS.teal,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: MIN_TAP_TARGET,
    shadowColor: '#102C3E',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 6,
  },
  doneButtonText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 16,
    color: APP_COLORS.cream,
  },
});
