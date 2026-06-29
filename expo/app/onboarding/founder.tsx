import { useEffect, useRef } from "react";
import { StyleSheet, Text, View, Animated, Easing } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  GestureHandlerRootView,
  GestureDetector,
  Gesture,
} from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
import { ATMOSPHERIC, ONBOARDING_COLORS } from "@/constants/onboardingColors";
import { ONBOARDING_FONTS } from "@/constants/onboardingFonts";
import { AtmosphericBackground } from "@/components/onboarding/AtmosphericBackground";
import { OnboardingButton } from "@/components/onboarding/OnboardingButton";
import { StepDots } from "@/components/onboarding/StepDots";
import { getOnboardingProgress } from "@/constants/onboardingFlow";

export default function OnboardingFounderScreen() {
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
        duration: 800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const handleContinue = () => {
    router.push("/onboarding/step3-privacy");
  };

  return (
    <GestureHandlerRootView style={styles.root}>
      <GestureDetector gesture={panGesture}>
        <View collapsable={false} style={styles.root}>
          <AtmosphericBackground variant="warm">
            <View style={[styles.dots, { top: insets.top + 10 }]}>
              <StepDots
                {...getOnboardingProgress("founder")}
                activeColor={ATMOSPHERIC.ink}
                inactiveColor="rgba(16,44,62,0.2)"
              />
            </View>

            <Animated.View
              style={[
                styles.content,
                { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
              ]}
            >
              <View style={{ paddingTop: insets.top + 90 }}>
                <Text style={styles.headline}>
                  A note from{"\n"}
                  <Text style={styles.headlineAccent}>the founder.</Text>
                </Text>

                <View style={styles.card}>
                  <Text style={styles.cardBody}>
                    Recovery is tough. Don’t do it alone.
                  </Text>
                  <Text style={[styles.cardBody, styles.cardBodySpace]}>
                    I tore my ACL a few years back. The surgery was the easy bit.
                    Months later was the hardest.
                  </Text>
                  <Text style={[styles.cardBody, styles.cardBodySpace]}>
                    HealHive is what I wish I’d had back then. Somewhere to come
                    back to when recovery feels harder than it already is.
                  </Text>
                  <View style={styles.divider} />
                  <Text style={styles.signature}>the Founder</Text>
                </View>
              </View>
            </Animated.View>

            <View style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}>
              <OnboardingButton label="Continue" variant="dark" onPress={handleContinue} />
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
  content: {
    flex: 1,
    paddingHorizontal: 30,
  },
  headline: {
    fontFamily: ONBOARDING_FONTS.serif,
    fontSize: 34,
    lineHeight: 37,
    letterSpacing: -0.5,
    color: ATMOSPHERIC.ink,
  },
  headlineAccent: {
    fontFamily: ONBOARDING_FONTS.serifItalic,
    color: ONBOARDING_COLORS.semanticSuccess,
  },
  card: {
    marginTop: 26,
    backgroundColor: ATMOSPHERIC.cardWarm,
    borderRadius: 28,
    padding: 24,
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.18,
    shadowRadius: 30,
    elevation: 6,
  },
  cardBody: {
    fontFamily: ONBOARDING_FONTS.sansMedium,
    fontSize: 16,
    lineHeight: 25,
    color: "rgba(16,44,62,0.86)",
  },
  cardBodySpace: {
    marginTop: 15,
  },
  divider: {
    marginTop: 20,
    marginBottom: 14,
    height: 2,
    width: 36,
    borderRadius: 2,
    backgroundColor: "#D08C60",
  },
  signature: {
    fontFamily: ONBOARDING_FONTS.serifItalic,
    fontSize: 18,
    color: ONBOARDING_COLORS.semanticSuccess,
  },
  footer: {
    paddingHorizontal: 26,
  },
});
