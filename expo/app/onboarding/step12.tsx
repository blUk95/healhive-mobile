import { useState, useEffect, useRef } from "react";
import { StyleSheet, Text, View, Animated, Easing } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  GestureHandlerRootView,
  GestureDetector,
  Gesture,
} from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
import Svg, { Path, Circle } from "react-native-svg";
import { Activity, Calendar, Flag, Check } from "lucide-react-native";
import { ATMOSPHERIC } from "@/constants/onboardingColors";
import { ONBOARDING_FONTS } from "@/constants/onboardingFonts";
import { useStore } from "@/store";
import { formatDate } from "@/utils/date";
import { useAnalytics } from "@/utils/analytics";
import { AtmosphericBackground } from "@/components/onboarding/AtmosphericBackground";
import { OnboardingButton } from "@/components/onboarding/OnboardingButton";
import { StepDots } from "@/components/onboarding/StepDots";
import { getOnboardingProgress } from "@/constants/onboardingFlow";

const PHASES = ["Setup", "Check in", "Track", "Support"];

function safeFormat(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return formatDate(d);
}

export default function OnboardingPayoff() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { completeOnboarding, onboardingData } = useStore();
  const { capture, EVENTS } = useAnalytics();

  const [isCompleting, setIsCompleting] = useState(false);

  const displayName = onboardingData?.userName?.trim() || null;
  const isInjury = (onboardingData?.surgeryType ?? "").startsWith("injury");
  const typeLabel = isInjury ? "Injury" : "Surgery";
  const typeLower = isInjury ? "injury" : "surgery";
  const startDate = safeFormat(onboardingData?.surgeryDate);
  const milestonesCount = onboardingData?.selectedMilestones?.length ?? 0;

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

  const handleComplete = () => {
    if (isCompleting) return;
    setIsCompleting(true);
    try {
      completeOnboarding();
      capture(EVENTS.ONBOARDING_COMPLETED, {
        surgery_type_set: !!onboardingData?.surgeryType,
        milestones_count: milestonesCount,
      });
      router.replace("/(tabs)");
    } catch (error) {
      console.error("Error completing onboarding:", error);
      setIsCompleting(false);
    }
  };

  return (
    <GestureHandlerRootView style={styles.root}>
      <GestureDetector gesture={panGesture}>
        <View collapsable={false} style={styles.root}>
          <AtmosphericBackground variant="payoff">
            <View style={[styles.dots, { top: insets.top + 10 }]}>
              <StepDots
                {...getOnboardingProgress("step12")}
                activeColor={ATMOSPHERIC.coral}
                inactiveColor="rgba(16,44,62,0.2)"
              />
            </View>

            <Animated.View
              style={[
                styles.content,
                {
                  paddingTop: insets.top + 56,
                  paddingBottom: insets.bottom + 24,
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                },
              ]}
            >
              <View>
                <Text style={styles.headline}>
                  Your space{"\n"}is ready
                  {displayName ? (
                    <>
                      ,{"\n"}
                      <Text style={styles.headlineAccent}>{displayName}.</Text>
                    </>
                  ) : (
                    "."
                  )}
                </Text>
                <Text style={styles.body}>
                  We&apos;ll keep track of your{" "}
                  <Text style={styles.bodyStrong}>{typeLower}</Text> recovery
                  {startDate ? (
                    <>
                      {" "}
                      from <Text style={styles.bodyStrong}>{startDate}</Text>
                    </>
                  ) : null}{" "}
                  — check-ins, milestones, breathing, and notes over time.
                </Text>
              </View>

              <View style={styles.card}>
                <Text style={styles.cardEyebrow}>YOUR SPACE</Text>
                <View style={styles.cardRows}>
                  <SummaryRow
                    bg="#D6EFE8"
                    icon={<Activity size={22} color={ATMOSPHERIC.tealAccent} strokeWidth={2} />}
                    label="Recovering from"
                    value={typeLabel}
                  />
                  <SummaryRow
                    bg="#F6DEB6"
                    icon={<Calendar size={22} color="#B07A38" strokeWidth={2} />}
                    label="Started"
                    value={startDate ?? "Not set"}
                  />
                  <SummaryRow
                    bg="#F8DACE"
                    icon={<Flag size={22} color={ATMOSPHERIC.coral} strokeWidth={2} />}
                    label="Milestones"
                    value={`${milestonesCount} added`}
                    badge
                  />
                </View>
              </View>

              <View style={styles.connector}>
                <Svg width="100%" height={34} viewBox="0 0 333 34" preserveAspectRatio="none">
                  <Path
                    d="M14,20 C70,6 110,30 168,16 C220,4 260,28 319,14"
                    stroke="rgba(16,44,62,0.24)"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeDasharray="1 7"
                    fill="none"
                  />
                  <Circle cx={14} cy={20} r={8} fill={ATMOSPHERIC.tealAccent} />
                  <Circle cx={14} cy={20} r={11} fill="none" stroke={ATMOSPHERIC.coral} strokeOpacity={0.45} strokeWidth={2.5} />
                  <Circle cx={111} cy={22} r={6} fill="#F8EFDD" stroke="rgba(16,44,62,0.28)" strokeWidth={2.4} />
                  <Circle cx={214} cy={14} r={6} fill="#F8EFDD" stroke="rgba(16,44,62,0.28)" strokeWidth={2.4} />
                  <Circle cx={319} cy={14} r={6} fill="#F8EFDD" stroke="rgba(16,44,62,0.28)" strokeWidth={2.4} />
                </Svg>
                <View style={styles.phaseRow}>
                  {PHASES.map((p, i) => (
                    <Text key={p} style={[styles.phase, i === 0 && styles.phaseActive]}>
                      {p}
                    </Text>
                  ))}
                </View>
              </View>

              <View style={styles.footer}>
                <OnboardingButton
                  label={isCompleting ? "Getting things ready…" : "Enter HealHive"}
                  variant="dark"
                  onPress={handleComplete}
                  disabled={isCompleting}
                  showArrow={!isCompleting}
                />
              </View>
            </Animated.View>
          </AtmosphericBackground>
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

function SummaryRow({
  bg,
  icon,
  label,
  value,
  badge,
}: {
  bg: string;
  icon: React.ReactNode;
  label: string;
  value: string;
  badge?: boolean;
}) {
  return (
    <View style={styles.summaryRow}>
      <View style={[styles.summaryIcon, { backgroundColor: bg }]}>{icon}</View>
      <View style={styles.summaryText}>
        <Text style={styles.summaryLabel}>{label}</Text>
        <Text style={styles.summaryValue}>{value}</Text>
      </View>
      {badge ? (
        <View style={styles.savedBadge}>
          <View style={styles.savedCheck}>
            <Check size={11} color="#fff" strokeWidth={3} />
          </View>
          <Text style={styles.savedText}>Saved</Text>
        </View>
      ) : null}
    </View>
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
    justifyContent: "space-between",
  },
  headline: {
    fontFamily: ONBOARDING_FONTS.serifRegular,
    fontSize: 45,
    lineHeight: 46,
    letterSpacing: -0.8,
    color: ATMOSPHERIC.ink,
  },
  headlineAccent: {
    fontFamily: ONBOARDING_FONTS.serifItalic,
    color: ATMOSPHERIC.tealAccent,
  },
  body: {
    marginTop: 18,
    fontFamily: ONBOARDING_FONTS.sansMedium,
    fontSize: 16,
    lineHeight: 24,
    color: "rgba(16,44,62,0.7)",
    maxWidth: 300,
  },
  bodyStrong: {
    fontFamily: ONBOARDING_FONTS.sansBold,
    color: ATMOSPHERIC.ink,
  },
  card: {
    backgroundColor: "rgba(255,253,248,0.72)",
    borderRadius: 30,
    padding: 24,
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 22 },
    shadowOpacity: 0.22,
    shadowRadius: 34,
    elevation: 6,
  },
  cardEyebrow: {
    fontFamily: ONBOARDING_FONTS.sansBold,
    fontSize: 11,
    letterSpacing: 1.8,
    color: "rgba(16,44,62,0.5)",
  },
  cardRows: {
    marginTop: 16,
    gap: 18,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
  },
  summaryIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryText: {
    flex: 1,
  },
  summaryLabel: {
    fontFamily: ONBOARDING_FONTS.sansMedium,
    fontSize: 13,
    color: "rgba(16,44,62,0.55)",
  },
  summaryValue: {
    marginTop: 1,
    fontFamily: ONBOARDING_FONTS.serif,
    fontSize: 21,
    color: ATMOSPHERIC.ink,
  },
  savedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F8DACE",
    borderRadius: 20,
    paddingVertical: 6,
    paddingLeft: 8,
    paddingRight: 11,
  },
  savedCheck: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: ATMOSPHERIC.coral,
    alignItems: "center",
    justifyContent: "center",
  },
  savedText: {
    fontFamily: ONBOARDING_FONTS.sansBold,
    fontSize: 12,
    color: ATMOSPHERIC.coralDeep,
  },
  connector: {
    paddingHorizontal: 2,
  },
  phaseRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
    paddingHorizontal: 2,
  },
  phase: {
    fontFamily: ONBOARDING_FONTS.sansMedium,
    fontSize: 11,
    color: "rgba(16,44,62,0.48)",
  },
  phaseActive: {
    fontFamily: ONBOARDING_FONTS.sansBold,
    color: "rgba(16,44,62,0.74)",
  },
  footer: {},
});
