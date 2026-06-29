import React, { useEffect, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, RadialGradient, Stop, Ellipse } from "react-native-svg";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Heart } from "lucide-react-native";
import { APP_COLORS, APP_FONTS } from "@/constants/appTheme";
import { MIN_TAP_TARGET, getHitSlop } from "@/src/ui/layout";
import { useAnalytics } from "@/utils/analytics";

// Soft mellow-purple wash — the wayfinding accent for the mood area only.
const WASH_GRADIENT = ["#F3EAE6", "#EFE0DD", "#E8D6DC"] as const;

function parseMoodValue(raw: string | string[] | undefined): number {
  const s = Array.isArray(raw) ? raw[0] : raw;
  const n = Number.parseInt(String(s ?? ""), 10);
  if (!Number.isFinite(n)) return 0;
  return n;
}

function parseSource(
  raw: string | string[] | undefined
): "daily_prompt" | "mood_tab" | null {
  const s = Array.isArray(raw) ? raw[0] : raw;
  if (s === "daily_prompt" || s === "mood_tab") return s;
  return null;
}

export const LowMoodPrompt: React.FC = () => {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    mood_value?: string;
    source?: string;
  }>();
  const { capture, EVENTS } = useAnalytics();

  const moodValue = useMemo(
    () => parseMoodValue(params.mood_value),
    [params.mood_value]
  );
  const source = useMemo(() => parseSource(params.source), [params.source]);

  useEffect(() => {
    if (!source || moodValue < 1) return;
    capture(EVENTS.LOW_MOOD_PROMPT_SHOWN, {
      source,
    });
  }, [capture, EVENTS, moodValue, source]);

  const onOpenCalmKit = () => {
    capture(EVENTS.LOW_MOOD_PROMPT_ACTION, { action: "open_calm_kit" });
    router.replace("/(tabs)/calm-kit");
  };

  const onDismiss = () => {
    capture(EVENTS.LOW_MOOD_PROMPT_ACTION, { action: "dismiss" });
    if (router.canGoBack()) {
      router.back();
    } else {
      router.dismissAll();
    }
  };

  return (
    <LinearGradient
      colors={[...WASH_GRADIENT]}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={styles.gradient}
    >
      {/* Soft mellow-purple glow behind the card */}
      <Svg
        style={StyleSheet.absoluteFillObject}
        viewBox="0 0 393 852"
        preserveAspectRatio="none"
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id="lowMoodGlow" cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor="#D5A0B4" stopOpacity="0.35" />
            <Stop offset="1" stopColor="#D5A0B4" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Ellipse cx="196" cy="360" rx="260" ry="220" fill="url(#lowMoodGlow)" />
      </Svg>

      <View
        style={[
          styles.screen,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
        ]}
        accessibilityViewIsModal
        importantForAccessibility={
          Platform.OS === "android" ? "yes" : "auto"
        }
      >
        <View style={styles.card}>
          <View style={styles.iconWrap} accessibilityElementsHidden>
            <Heart size={30} color="#C68FA4" fill="#C68FA4" strokeWidth={1.6} />
          </View>
          <Text style={styles.heading} accessibilityRole="header">
            Tough day.
          </Text>
          <Text style={styles.body}>
            Some days are heavier than others. There’s no need to push through it.
          </Text>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={onOpenCalmKit}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Open Calm Kit"
          >
            <Text style={styles.primaryButtonText}>Open Calm Kit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={onDismiss}
            activeOpacity={0.85}
            hitSlop={getHitSlop()}
            accessibilityRole="button"
            accessibilityLabel="Not right now, dismiss"
          >
            <Text style={styles.secondaryButtonText}>Not right now</Text>
          </TouchableOpacity>
        </View>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  screen: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  card: {
    backgroundColor: "rgba(254,250,245,0.82)",
    borderRadius: 28,
    paddingVertical: 30,
    paddingHorizontal: 26,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.7)",
    width: "100%",
    maxWidth: 360,
    alignSelf: "center",
    alignItems: "center",
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 22 },
    shadowOpacity: 0.3,
    shadowRadius: 38,
    elevation: 8,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#F2E1E8",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  heading: {
    fontFamily: APP_FONTS.serif,
    fontSize: 30,
    letterSpacing: -0.4,
    color: APP_COLORS.ink,
    textAlign: "center",
  },
  body: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 16,
    lineHeight: 24,
    color: "#5E534D",
    textAlign: "center",
    maxWidth: 280,
    marginTop: 12,
    marginBottom: 26,
  },
  primaryButton: {
    backgroundColor: APP_COLORS.teal,
    borderRadius: 16,
    height: 54,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    minHeight: MIN_TAP_TARGET,
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 6,
  },
  primaryButtonText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 16,
    color: APP_COLORS.cream,
  },
  secondaryButton: {
    backgroundColor: "rgba(16,44,62,0.06)",
    borderRadius: 16,
    height: 50,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    minHeight: MIN_TAP_TARGET,
    marginTop: 11,
  },
  secondaryButtonText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 15,
    color: APP_COLORS.inkMuted,
  },
});
