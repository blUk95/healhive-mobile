import { useEffect, useRef } from "react";
import { StyleSheet, Text, View, Animated, Easing, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  GestureHandlerRootView,
  GestureDetector,
  Gesture,
} from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
import { UserRound, Smartphone, Shuffle } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import { ATMOSPHERIC } from "@/constants/onboardingColors";
import { ONBOARDING_FONTS } from "@/constants/onboardingFonts";
import { AtmosphericBackground } from "@/components/onboarding/AtmosphericBackground";
import { OnboardingButton } from "@/components/onboarding/OnboardingButton";
import { StepDots } from "@/components/onboarding/StepDots";
import { getOnboardingProgress } from "@/constants/onboardingFlow";

const CARDS: { Icon: LucideIcon; title: string; subtitle: string }[] = [
  {
    Icon: UserRound,
    title: "No account needed",
    subtitle: "Start without creating a profile.",
  },
  {
    Icon: Smartphone,
    title: "Stored on your device",
    subtitle: "Your recovery details stay local.",
  },
  {
    Icon: Shuffle,
    title: "Skip what you want",
    subtitle: "You control what you track.",
  },
];

export default function OnboardingPrivacyReassuranceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const panGesture = Gesture.Pan()
    .onEnd((event) => {
      if (event.translationX > 100) {
        runOnJS(router.back)();
      }
    })
    .activeOffsetX([-10, 10])
    .failOffsetY([-5, 5]);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const handleNext = () => {
    router.push("/onboarding/step4");
  };

  return (
    <GestureHandlerRootView style={styles.root}>
      <GestureDetector gesture={panGesture}>
        <View collapsable={false} style={styles.root}>
          <AtmosphericBackground variant="teal">
            <View style={[styles.dots, { top: insets.top + 10 }]}>
              <StepDots
                {...getOnboardingProgress("step3-privacy")}
                activeColor={ATMOSPHERIC.apricot}
                inactiveColor="rgba(251,239,221,0.28)"
              />
            </View>

            <ScrollView
              contentContainerStyle={[
                styles.scroll,
                { paddingTop: insets.top + 90, paddingBottom: insets.bottom + 110 },
              ]}
              showsVerticalScrollIndicator={false}
            >
              <Animated.View
                style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
              >
                <Text style={styles.headline}>
                  Private <Text style={styles.headlineAccent}>by design.</Text>
                </Text>
                <Text style={styles.body}>
                  HealHive works without an account in this version. Your notes,
                  check-ins, and recovery details stay on your device.
                </Text>

                <View style={styles.cards}>
                  {CARDS.map(({ Icon, title, subtitle }) => (
                    <View key={title} style={styles.card}>
                      <View style={styles.iconCircle}>
                        <Icon size={23} color={ATMOSPHERIC.sage} strokeWidth={2} />
                      </View>
                      <View style={styles.cardText}>
                        <Text style={styles.cardTitle}>{title}</Text>
                        <Text style={styles.cardSubtitle}>{subtitle}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </Animated.View>
            </ScrollView>

            <View style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}>
              <OnboardingButton label="Continue" variant="apricot" onPress={handleNext} />
            </View>
          </AtmosphericBackground>
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  dots: {
    position: "absolute",
    left: 30,
    zIndex: 5,
  },
  scroll: {
    paddingHorizontal: 30,
  },
  headline: {
    fontFamily: ONBOARDING_FONTS.serif,
    fontSize: 34,
    lineHeight: 37,
    letterSpacing: -0.5,
    color: ATMOSPHERIC.cream,
  },
  headlineAccent: {
    fontFamily: ONBOARDING_FONTS.serifItalic,
    color: ATMOSPHERIC.sage,
  },
  body: {
    marginTop: 14,
    fontFamily: ONBOARDING_FONTS.sansMedium,
    fontSize: 15.5,
    lineHeight: 23,
    color: "rgba(251,239,221,0.72)",
  },
  cards: {
    marginTop: 26,
    gap: 12,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
    backgroundColor: "rgba(255,255,255,0.07)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    borderRadius: 22,
    padding: 17,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(137,204,185,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardText: {
    flex: 1,
  },
  cardTitle: {
    fontFamily: ONBOARDING_FONTS.sansBold,
    fontSize: 15.5,
    color: ATMOSPHERIC.cream,
  },
  cardSubtitle: {
    marginTop: 2,
    fontFamily: ONBOARDING_FONTS.sansMedium,
    fontSize: 13,
    color: "rgba(251,239,221,0.6)",
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 26,
  },
});
