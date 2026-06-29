import { useEffect, useState, useRef, useCallback, type ReactNode } from "react";
import { StyleSheet, Text, View, Animated } from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import Svg, { Path, Circle } from "react-native-svg";
import { useStore } from "@/store";
import { ATMOSPHERIC } from "@/constants/onboardingColors";
import { ONBOARDING_FONTS } from "@/constants/onboardingFonts";
import { OnboardingButton } from "@/components/onboarding/OnboardingButton";

const DUNE_IMAGE = require("@/assets/onboarding/dune-welcome.webp");

/**
 * Legibility scrim between the dune photo and the cream content — keeps text
 * and CTA readable while the dune shows through the middle/bottom.
 * 180deg vertical gradient (verbatim from the draft).
 */
const SCRIM_COLORS = [
  "rgba(11,44,62,0.82)",
  "rgba(11,44,62,0.56)",
  "rgba(11,44,62,0.24)",
  "rgba(13,40,52,0.5)",
  "rgba(11,44,62,0.74)",
] as const satisfies readonly [string, string, ...string[]];

const SCRIM_LOCATIONS = [0, 0.3, 0.56, 0.8, 1] as const satisfies readonly [
  number,
  number,
  ...number[],
];

/**
 * Full-bleed dune photo, anchored to the bottom (object-position: center
 * bottom), with the legibility scrim on top. The photo + scrim are the whole
 * atmosphere for Welcome — no decorative blobs/gradient.
 */
function DuneBackground({ children }: { children: ReactNode }) {
  return (
    <View style={styles.root}>
      <Image
        source={DUNE_IMAGE}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        contentPosition="bottom"
        cachePolicy="memory-disk"
      />
      <LinearGradient
        colors={SCRIM_COLORS}
        locations={SCRIM_LOCATIONS}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}

function HealHiveMark() {
  return (
    <View style={styles.markCircle}>
      <Svg width={16} height={16} viewBox="0 0 24 24">
        <Path d="M12,3 C16,8 16,16 12,21 C8,16 8,8 12,3 Z" fill={ATMOSPHERIC.teal} />
        <Circle cx={12} cy={12.5} r={2.2} fill={ATMOSPHERIC.gold} />
      </Svg>
    </View>
  );
}

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [isNavigating, setIsNavigating] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  const contentAnim = useRef(new Animated.Value(0)).current;
  const hasMountedRef = useRef(false);

  // Hydration effect for Zustand
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    const unsub = useStore.persist.onFinishHydration(() => {
      setHydrated(true);
    });
    if (useStore.persist.hasHydrated()) {
      setHydrated(true);
    }

    const fallbackTimer = setTimeout(() => {
      if (!hydrated) {
        setHydrated(true);
      }
    }, 2000);

    return () => {
      unsub();
      clearTimeout(fallbackTimer);
    };
  }, [hydrated]);

  const isOnboardingComplete = useStore((state) => state.isOnboardingComplete);
  const surgeryDate = useStore((state) => state.surgeryDate);

  useEffect(() => {
    if (!hydrated) return;

    const checkTimeout = setTimeout(() => {
      setIsChecking(false);

      if (isOnboardingComplete && !isNavigating) {
        setIsNavigating(true);
        router.replace("/(tabs)");
      }
    }, 200);

    return () => clearTimeout(checkTimeout);
  }, [hydrated, isOnboardingComplete, surgeryDate, router, isNavigating]);

  useEffect(() => {
    if (!hydrated || isChecking) return;

    Animated.timing(contentAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, [hydrated, isChecking, contentAnim]);

  useFocusEffect(
    useCallback(() => {
      setIsNavigating(false);
      if (hasMountedRef.current) {
        contentAnim.setValue(1);
      } else {
        hasMountedRef.current = true;
      }
    }, [contentAnim])
  );

  const handleGetStarted = () => {
    if (isNavigating) return;
    setIsNavigating(true);
    Animated.timing(contentAnim, {
      toValue: 0,
      duration: 400,
      useNativeDriver: true,
    }).start(() => {
      router.push("/onboarding/founder");
    });
  };

  if (!hydrated || isChecking || isOnboardingComplete) {
    return (
      <DuneBackground>
        <StatusBar style="light" />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>
            {isOnboardingComplete ? "Loading your recovery journey…" : "Loading…"}
          </Text>
        </View>
      </DuneBackground>
    );
  }

  return (
    <DuneBackground>
      <StatusBar style="light" />
      <View style={[styles.brandRow, { top: insets.top + 14 }]}>
        <HealHiveMark />
        <Text style={styles.brand}>HealHive</Text>
      </View>

      <Animated.View
        style={[styles.content, { opacity: contentAnim, paddingTop: insets.top + 72 }]}
      >
        <View style={styles.textBlock}>
          <Text style={styles.headline}>
            Support for recovery,{"\n"}
            <Text style={styles.headlineAccent}>without the noise.</Text>
          </Text>
          <Text style={styles.body}>
            Track how you&apos;re doing after surgery or injury with check-ins,
            milestones, breathing tools, and simple progress over time.
          </Text>
        </View>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}>
          <OnboardingButton
            label="Let's begin"
            variant="apricot"
            onPress={handleGetStarted}
            disabled={isNavigating}
          />
        </View>
      </Animated.View>
    </DuneBackground>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: ATMOSPHERIC.tealDeep,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontFamily: ONBOARDING_FONTS.sansMedium,
    fontSize: 16,
    color: "rgba(251,239,221,0.75)",
  },
  brandRow: {
    position: "absolute",
    left: 26,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    zIndex: 5,
  },
  markCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: ATMOSPHERIC.sage,
    alignItems: "center",
    justifyContent: "center",
  },
  brand: {
    fontFamily: ONBOARDING_FONTS.sansExtraBold,
    fontSize: 18,
    color: ATMOSPHERIC.cream,
    letterSpacing: -0.3,
  },
  content: {
    flex: 1,
    justifyContent: "space-between",
  },
  textBlock: {
    paddingHorizontal: 32,
  },
  headline: {
    fontFamily: ONBOARDING_FONTS.serif,
    fontSize: 44,
    lineHeight: 46,
    letterSpacing: -0.8,
    color: ATMOSPHERIC.cream,
  },
  headlineAccent: {
    fontFamily: ONBOARDING_FONTS.serifItalic,
    color: ATMOSPHERIC.apricot,
  },
  body: {
    marginTop: 22,
    fontFamily: ONBOARDING_FONTS.sansMedium,
    fontSize: 16,
    lineHeight: 24,
    color: "rgba(251,239,221,0.74)",
    maxWidth: 312,
  },
  footer: {
    paddingHorizontal: 26,
  },
});
