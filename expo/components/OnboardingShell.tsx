import type { ReactNode } from "react";
import { View, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  ONBOARDING_COLORS,
  ONBOARDING_GRADIENT,
} from "@/constants/onboardingColors";

export type OnboardingShellProps = {
  children: ReactNode;
  gradientColors?: readonly [string, string, ...string[]];
};

export function OnboardingShell({
  children,
  gradientColors = ONBOARDING_GRADIENT,
}: OnboardingShellProps) {
  return (
    <View collapsable={false} style={styles.outer}>
      <LinearGradient
        colors={[...gradientColors]}
        style={StyleSheet.absoluteFillObject}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      <View style={styles.inner}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.cream,
  },
  inner: {
    flex: 1,
  },
});
