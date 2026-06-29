import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ONBOARDING_COLORS } from '@/constants/onboardingColors';

interface OnboardingProgressBarProps {
  currentStep: number;
  totalSteps: number;
}

export const OnboardingProgressBar: React.FC<OnboardingProgressBarProps> = ({
  currentStep,
  totalSteps,
}) => {
  const insets = useSafeAreaInsets();
  const animatedWidth = useRef(new Animated.Value(0)).current;

  const progress = Math.min(currentStep / totalSteps, 1);

  useEffect(() => {
    Animated.timing(animatedWidth, {
      toValue: progress,
      duration: 700,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: false,
    }).start();
  }, [progress]);

  const animatedStyle = {
    width: animatedWidth.interpolate({
      inputRange: [0, 1],
      outputRange: ['0%', '100%'],
    }),
  };

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top + 16, 24) }]}>
      <View style={styles.progressTrack}>
        <Animated.View style={[styles.progressFill, animatedStyle]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
    marginHorizontal: 24,
  },
  progressTrack: {
    height: 6,
    backgroundColor: ONBOARDING_COLORS.progressTrack,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: ONBOARDING_COLORS.terracotta,
    borderRadius: 4,
  },
});
