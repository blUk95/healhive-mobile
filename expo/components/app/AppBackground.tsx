import type { ReactNode } from "react";
import { View, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, RadialGradient, Stop, Ellipse } from "react-native-svg";
import { APP_COLORS, APP_CREAM_GRADIENT } from "@/constants/appTheme";

type Props = {
  children: ReactNode;
  /** Soft mint pebble glow centre, in the 393×852 design frame. */
  glow?: { cx: number; cy: number; rx: number; ry: number };
  /**
   * Glow colour. Defaults to mint. Scoped override for the Mood area, which
   * uses the mellow-purple wayfinding accent — keep it out of other screens.
   */
  glowColor?: string;
  /** Peak glow opacity (0–1). */
  glowOpacity?: number;
};

/**
 * Cream foundation for the in-app screens: vertical warm gradient + one soft
 * mint "pebble" glow. Film grain from the mock is omitted (renders unreliably
 * in react-native-svg). The glow SVG uses the design's 393×852 frame stretched
 * with preserveAspectRatio="none" so it lands the same on any device.
 */
export function AppBackground({
  children,
  glow = { cx: 300, cy: 150, rx: 260, ry: 160 },
  glowColor = APP_COLORS.mint,
  glowOpacity = 0.24,
}: Props) {
  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[...APP_CREAM_GRADIENT]}
        style={StyleSheet.absoluteFillObject}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />
      <Svg
        style={StyleSheet.absoluteFillObject}
        viewBox="0 0 393 852"
        preserveAspectRatio="none"
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id="appGlow" cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={glowColor} stopOpacity={String(glowOpacity)} />
            <Stop offset="1" stopColor={glowColor} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Ellipse
          cx={glow.cx}
          cy={glow.cy}
          rx={glow.rx}
          ry={glow.ry}
          fill="url(#appGlow)"
        />
      </Svg>
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: APP_COLORS.cream,
  },
  content: {
    flex: 1,
  },
});
