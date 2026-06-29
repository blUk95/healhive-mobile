import type { ReactNode } from "react";
import { View, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, RadialGradient, Stop, Ellipse, Path } from "react-native-svg";
import {
  ATMOSPHERIC_TEAL_GRADIENT,
  ATMOSPHERIC_WARM_GRADIENT,
} from "@/constants/onboardingColors";

export type AtmosphericVariant = "teal" | "warm" | "payoff";

type Props = {
  variant: AtmosphericVariant;
  children: ReactNode;
};

/**
 * Full-screen atmospheric backdrop: warm/teal gradient + a soft radial glow
 * and an organic "pebble" shape, matching the HealHive Atmospheric onboarding
 * system. The SVG fills the screen via a 393×852 viewBox stretched with
 * `preserveAspectRatio="none"` (same reference frame as the source design),
 * so shapes land in the same relative positions on any device size. Film
 * grain from the source is intentionally omitted (renders unreliably in
 * react-native-svg).
 */
export function AtmosphericBackground({ variant, children }: Props) {
  const gradient =
    variant === "teal"
      ? ATMOSPHERIC_TEAL_GRADIENT
      : ATMOSPHERIC_WARM_GRADIENT;

  // Unique gradient ids per variant: in a Stack the previous screen stays
  // mounted, so two backdrops can coexist — shared ids would collide on Android.
  const glowId = `glow-${variant}`;
  const pebbleId = `pebble-${variant}`;

  return (
    <View collapsable={false} style={styles.root}>
      <LinearGradient
        colors={[...gradient]}
        style={StyleSheet.absoluteFillObject}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
      />
      <Svg
        style={StyleSheet.absoluteFillObject}
        viewBox="0 0 393 852"
        preserveAspectRatio="none"
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id={glowId} cx="0.55" cy="0.6" r="0.6">
            <Stop offset="0" stopColor={GLOW[variant]} stopOpacity={GLOW_OPACITY[variant]} />
            <Stop offset="1" stopColor={GLOW[variant]} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={pebbleId} cx="0.4" cy="0.4" r="0.7">
            <Stop offset="0" stopColor={PEBBLE[variant]} stopOpacity={PEBBLE_OPACITY[variant]} />
            <Stop offset="1" stopColor={PEBBLE[variant]} stopOpacity="0" />
          </RadialGradient>
        </Defs>

        {variant === "teal" ? (
          <>
            <Ellipse cx="220" cy="560" rx="320" ry="190" fill={`url(#${glowId})`} />
            <Path
              d="M30,560 C140,520 250,524 308,566 C360,604 330,664 240,672 C140,680 40,648 40,600 C40,580 18,568 30,560 Z"
              fill={`url(#${pebbleId})`}
            />
            <Path
              d="M-40,690 C90,640 250,652 400,632 L400,852 L-40,852 Z"
              fill="#0C2733"
              opacity="0.7"
            />
          </>
        ) : variant === "payoff" ? (
          <>
            <Ellipse cx="250" cy="470" rx="300" ry="150" fill={`url(#${glowId})`} />
            <Path
              d="M70,548 C150,520 250,520 300,556 C352,594 330,648 250,660 C150,675 60,640 60,596 C60,572 50,556 70,548 Z"
              fill={`url(#${pebbleId})`}
            />
            <Path
              d="M-30,690 C120,648 280,656 420,636 L420,852 L-30,852 Z"
              fill="#E2C896"
              opacity="0.46"
            />
          </>
        ) : (
          <>
            <Path
              d="M250,40 C340,20 410,70 400,150 C392,214 320,250 250,236 C188,224 150,150 175,96 C190,62 210,48 250,40 Z"
              fill={`url(#${pebbleId})`}
            />
            <Path
              d="M-30,724 C120,682 280,690 420,670 L420,852 L-30,852 Z"
              fill="#E3C295"
              opacity="0.5"
            />
          </>
        )}
      </Svg>

      <View style={styles.content}>{children}</View>
    </View>
  );
}

const GLOW: Record<AtmosphericVariant, string> = {
  teal: "#F2CC8F",
  warm: "#F7DDB0",
  payoff: "#F8DFB4",
};
const GLOW_OPACITY: Record<AtmosphericVariant, string> = {
  teal: "0.26",
  warm: "0.6",
  payoff: "0.85",
};
const PEBBLE: Record<AtmosphericVariant, string> = {
  teal: "#077070",
  warm: "#E8B57E",
  payoff: "#BCE3D8",
};
const PEBBLE_OPACITY: Record<AtmosphericVariant, string> = {
  teal: "0.55",
  warm: "0.7",
  payoff: "0.8",
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#102C3E",
  },
  content: {
    flex: 1,
  },
});
