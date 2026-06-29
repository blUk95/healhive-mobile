import { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Animated,
  Easing,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  GestureHandlerRootView,
  GestureDetector,
  Gesture,
} from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
import { ATMOSPHERIC } from "@/constants/onboardingColors";
import { ONBOARDING_FONTS } from "@/constants/onboardingFonts";
import { useStore } from "@/store";
import { AtmosphericBackground } from "@/components/onboarding/AtmosphericBackground";
import { OnboardingButton } from "@/components/onboarding/OnboardingButton";
import { StepDots } from "@/components/onboarding/StepDots";
import { getOnboardingProgress } from "@/constants/onboardingFlow";

export default function OnboardingName() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setOnboardingData, setUserName } = useStore();

  const [name, setName] = useState("");
  const [isValid, setIsValid] = useState(false);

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

  useEffect(() => {
    const trimmed = name.trim();
    setIsValid(trimmed.length > 0 && trimmed.length <= 20);
  }, [name]);

  const handleNext = () => {
    if (!isValid) return;
    const trimmed = name.trim();
    setOnboardingData({ userName: trimmed });
    setUserName(trimmed);
    router.push("/onboarding/step7");
  };

  const handleSkip = () => {
    router.push("/onboarding/step7");
  };

  return (
    <GestureHandlerRootView style={styles.root}>
      <GestureDetector gesture={panGesture}>
        <View collapsable={false} style={styles.root}>
          <AtmosphericBackground variant="warm">
            <View style={[styles.dots, { top: insets.top + 10 }]}>
              <StepDots
                {...getOnboardingProgress("step5")}
                activeColor={ATMOSPHERIC.ink}
                inactiveColor="rgba(16,44,62,0.2)"
              />
            </View>

            <KeyboardAvoidingView
              style={styles.flex}
              behavior={Platform.OS === "ios" ? "padding" : "height"}
              keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
            >
              <Animated.View
                style={[
                  styles.content,
                  {
                    paddingTop: insets.top + 90,
                    opacity: fadeAnim,
                    transform: [{ translateY: slideAnim }],
                  },
                ]}
              >
                <Text style={styles.headline}>
                  What should we{" "}
                  <Text style={styles.headlineAccent}>call you?</Text>
                </Text>
                <Text style={styles.sub}>This is only used inside HealHive.</Text>

                <View style={styles.inputCard}>
                  <TextInput
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    placeholder="First name"
                    placeholderTextColor="rgba(16,44,62,0.4)"
                    maxLength={20}
                    autoCapitalize="words"
                    autoCorrect={false}
                    returnKeyType="done"
                    onSubmitEditing={handleNext}
                    selectionColor={ATMOSPHERIC.tealAccent}
                  />
                </View>
                <Text style={styles.helper}>You can change this later.</Text>
              </Animated.View>

              <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
                <OnboardingButton
                  label="Continue"
                  variant="dark"
                  onPress={handleNext}
                  disabled={!isValid}
                />
                <TouchableOpacity
                  style={styles.skip}
                  onPress={handleSkip}
                  activeOpacity={0.7}
                >
                  <Text style={styles.skipText}>Skip for now</Text>
                </TouchableOpacity>
              </View>
            </KeyboardAvoidingView>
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
  flex: {
    flex: 1,
  },
  dots: {
    position: "absolute",
    left: 30,
    zIndex: 5,
  },
  content: {
    flex: 1,
    paddingHorizontal: 32,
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
    color: ATMOSPHERIC.tealAccent,
  },
  sub: {
    marginTop: 14,
    fontFamily: ONBOARDING_FONTS.sansMedium,
    fontSize: 16,
    lineHeight: 23,
    color: "rgba(16,44,62,0.7)",
  },
  inputCard: {
    marginTop: 26,
    backgroundColor: "rgba(255,252,246,0.8)",
    borderRadius: 22,
    paddingHorizontal: 20,
    paddingVertical: 20,
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.16,
    shadowRadius: 26,
    elevation: 4,
  },
  input: {
    fontFamily: ONBOARDING_FONTS.serif,
    fontSize: 21,
    color: ATMOSPHERIC.ink,
    padding: 0,
  },
  helper: {
    marginTop: 12,
    marginHorizontal: 4,
    fontFamily: ONBOARDING_FONTS.sansMedium,
    fontSize: 13,
    color: "rgba(16,44,62,0.55)",
  },
  footer: {
    paddingHorizontal: 26,
  },
  skip: {
    marginTop: 18,
    alignItems: "center",
    paddingVertical: 6,
  },
  skipText: {
    fontFamily: ONBOARDING_FONTS.sansBold,
    fontSize: 15,
    color: ATMOSPHERIC.tealAccent,
  },
});
