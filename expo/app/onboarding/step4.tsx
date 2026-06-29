import { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Platform,
  Animated,
  Easing,
  ScrollView,
} from "react-native";
import {
  GestureHandlerRootView,
  GestureDetector,
  Gesture,
} from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Plus, Activity, Calendar, ChevronRight, Check } from "lucide-react-native";
import { ATMOSPHERIC } from "@/constants/onboardingColors";
import { ONBOARDING_FONTS } from "@/constants/onboardingFonts";
import { useStore } from "@/store";
import { formatDate } from "@/utils/date";
import { useAnalytics } from "@/utils/analytics";
import { ANALYTICS_EVENTS } from "@/utils/analyticsEvents";
import { AtmosphericBackground } from "@/components/onboarding/AtmosphericBackground";
import { OnboardingButton } from "@/components/onboarding/OnboardingButton";
import { StepDots } from "@/components/onboarding/StepDots";
import { getOnboardingProgress } from "@/constants/onboardingFlow";

type EntryType = "surgery" | "injury";

const ENTRY_LABEL: Record<EntryType, string> = {
  surgery: "Surgery",
  injury: "Injury",
};

function clampInjuryDate(entryType: EntryType, date: Date): Date {
  if (entryType !== "injury") return date;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const picked = new Date(date);
  picked.setHours(0, 0, 0, 0);
  return picked > today ? new Date() : date;
}

export default function OnboardingRecoveryType() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { capture } = useAnalytics();
  const { setOnboardingData, addInjury, updateInjury } = useStore();

  const [entryType, setEntryType] = useState<EntryType>("surgery");
  const [date, setDate] = useState<Date>(new Date());
  const [pickerOpen, setPickerOpen] = useState(false);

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

  const onDateChange = (event: { type: string }, selected?: Date) => {
    if (Platform.OS === "android") setPickerOpen(false);
    if (event.type !== "set" || !selected) return;
    setDate(clampInjuryDate(entryType, selected));
  };

  const selectType = (kind: EntryType) => {
    setEntryType(kind);
    setDate((prev) => clampInjuryDate(kind, prev));
  };

  const handleContinue = () => {
    const isoDate = date.toISOString().split("T")[0];
    const typeLabel = ENTRY_LABEL[entryType];

    const existingPrimary = useStore
      .getState()
      .injuries.find((i: { bodyPart: string }) => i.bodyPart === "Primary");

    const surgeryPayload = [
      { id: "1", date: isoDate, type: typeLabel, entryType },
    ];

    if (existingPrimary) {
      updateInjury(existingPrimary.id, { surgeries: surgeryPayload });
    } else {
      addInjury({ bodyPart: "Primary", dateOfInjury: null, surgeries: surgeryPayload });
    }

    capture(ANALYTICS_EVENTS.SURGERY_ADDED_ONBOARDING, { surgery_count: 1 });

    setOnboardingData({
      surgeryDate: date.toISOString(),
      surgeryType: entryType === "injury" ? "injury" : undefined,
    });
    router.push("/onboarding/step5");
  };

  return (
    <GestureHandlerRootView style={styles.root}>
      <GestureDetector gesture={panGesture}>
        <View collapsable={false} style={styles.root}>
          <AtmosphericBackground variant="warm">
            <View style={[styles.dots, { top: insets.top + 10 }]}>
              <StepDots
                {...getOnboardingProgress("step4")}
                activeColor={ATMOSPHERIC.ink}
                inactiveColor="rgba(16,44,62,0.2)"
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
                  What are you{" "}
                  <Text style={styles.headlineAccent}>recovering from?</Text>
                </Text>
                <Text style={styles.sub}>
                  This helps HealHive tailor your check-ins and milestones.
                </Text>

                {/* Surgery option */}
                <TouchableOpacity
                  style={[styles.typeRow, entryType === "surgery" && styles.typeRowSelected]}
                  onPress={() => selectType("surgery")}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityState={{ selected: entryType === "surgery" }}
                >
                  <View style={[styles.typeIcon, { backgroundColor: "#D6EFE8" }]}>
                    <Plus size={24} color={ATMOSPHERIC.tealAccent} strokeWidth={2.2} />
                  </View>
                  <Text style={styles.typeLabel}>Surgery</Text>
                  {entryType === "surgery" ? (
                    <View style={styles.checkCircle}>
                      <Check size={16} color="#fff" strokeWidth={2.6} />
                    </View>
                  ) : (
                    <View style={styles.emptyRing} />
                  )}
                </TouchableOpacity>

                {/* Injury option */}
                <TouchableOpacity
                  style={[styles.typeRow, entryType === "injury" && styles.typeRowSelected]}
                  onPress={() => selectType("injury")}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityState={{ selected: entryType === "injury" }}
                >
                  <View style={[styles.typeIcon, { backgroundColor: "#EBDCC2" }]}>
                    <Activity size={24} color="#9A8A6E" strokeWidth={2.2} />
                  </View>
                  <Text
                    style={[
                      styles.typeLabel,
                      entryType !== "injury" && styles.typeLabelMuted,
                    ]}
                  >
                    Injury
                  </Text>
                  {entryType === "injury" ? (
                    <View style={styles.checkCircle}>
                      <Check size={16} color="#fff" strokeWidth={2.6} />
                    </View>
                  ) : (
                    <View style={styles.emptyRing} />
                  )}
                </TouchableOpacity>

                <Text style={styles.dateLabel}>When did recovery start?</Text>
                <TouchableOpacity
                  style={styles.dateRow}
                  onPress={() => setPickerOpen((v) => !v)}
                  activeOpacity={0.85}
                >
                  <View style={styles.dateIcon}>
                    <Calendar size={19} color="#B07A38" strokeWidth={2} />
                  </View>
                  <Text style={styles.dateText}>{formatDate(date)}</Text>
                  <ChevronRight size={20} color="rgba(16,44,62,0.4)" strokeWidth={2.2} />
                </TouchableOpacity>

                {pickerOpen && Platform.OS === "ios" ? (
                  <View style={styles.pickerWrap}>
                    <DateTimePicker
                      value={date}
                      mode="date"
                      display="spinner"
                      onChange={onDateChange}
                      themeVariant="light"
                      textColor={ATMOSPHERIC.ink}
                      accentColor={ATMOSPHERIC.coral}
                      style={styles.picker}
                    />
                  </View>
                ) : null}
                {pickerOpen && Platform.OS === "android" ? (
                  <DateTimePicker
                    value={date}
                    mode="date"
                    display="default"
                    onChange={onDateChange}
                  />
                ) : null}

                <Text style={styles.helper}>
                  Use the date your recovery began, not necessarily today.
                </Text>
              </Animated.View>
            </ScrollView>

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
  scroll: {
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
    color: ATMOSPHERIC.tealAccent,
  },
  sub: {
    marginTop: 12,
    fontFamily: ONBOARDING_FONTS.sansMedium,
    fontSize: 15,
    lineHeight: 22,
    color: "rgba(16,44,62,0.68)",
  },
  typeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
    marginTop: 22,
    backgroundColor: "rgba(255,252,246,0.5)",
    borderRadius: 24,
    padding: 16,
    borderWidth: 2,
    borderColor: "transparent",
  },
  typeRowSelected: {
    backgroundColor: "rgba(255,252,246,0.82)",
    borderColor: ATMOSPHERIC.ink,
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.2,
    shadowRadius: 22,
    elevation: 4,
  },
  typeIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
  },
  typeLabel: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.serif,
    fontSize: 22,
    color: ATMOSPHERIC.ink,
  },
  typeLabelMuted: {
    color: "rgba(16,44,62,0.72)",
  },
  checkCircle: {
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: ATMOSPHERIC.coral,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyRing: {
    width: 25,
    height: 25,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: "rgba(16,44,62,0.24)",
  },
  dateLabel: {
    marginTop: 26,
    fontFamily: ONBOARDING_FONTS.sansBold,
    fontSize: 14,
    color: ATMOSPHERIC.ink,
    letterSpacing: 0.2,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    marginTop: 12,
    backgroundColor: "rgba(255,252,246,0.8)",
    borderRadius: 20,
    paddingHorizontal: 17,
    paddingVertical: 15,
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 3,
  },
  dateIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F6DEB6",
    alignItems: "center",
    justifyContent: "center",
  },
  dateText: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.serif,
    fontSize: 19,
    color: ATMOSPHERIC.ink,
  },
  pickerWrap: {
    marginTop: 12,
    backgroundColor: "rgba(255,252,246,0.9)",
    borderRadius: 20,
    overflow: "hidden",
  },
  picker: {
    height: 180,
    width: "100%",
  },
  helper: {
    marginTop: 10,
    marginHorizontal: 4,
    fontFamily: ONBOARDING_FONTS.sansMedium,
    fontSize: 13,
    color: "rgba(16,44,62,0.55)",
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 26,
  },
});
