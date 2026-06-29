import { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  Animated,
  Easing,
  Modal,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  GestureHandlerRootView,
  GestureDetector,
  Gesture,
} from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
import { Plus, Check, ChevronRight } from "lucide-react-native";
import { ATMOSPHERIC } from "@/constants/onboardingColors";
import { ONBOARDING_FONTS } from "@/constants/onboardingFonts";
import { useStore } from "@/store";
import { getDaysSinceSurgery } from "@/utils/date";
import { getMostRecentSurgery } from "@/types/injuries";
import { MILESTONE_OPTIONS } from "@/constants/milestones";
import { AtmosphericBackground } from "@/components/onboarding/AtmosphericBackground";
import { OnboardingButton } from "@/components/onboarding/OnboardingButton";
import { StepDots } from "@/components/onboarding/StepDots";
import { getOnboardingProgress } from "@/constants/onboardingFlow";

type MilestoneOption = { text: string; emoji: string; category: string };

const LIMITED_MILESTONE_OPTIONS = MILESTONE_OPTIONS.slice(0, 6) as MilestoneOption[];

const getForwardLookingMilestones = (daysSinceSurgery: number): MilestoneOption[] => {
  if (daysSinceSurgery >= 0 && daysSinceSurgery <= 3) {
    return [
      { text: "Make it through the first week, one day at a time", emoji: "📅", category: "recovery" },
      { text: "Manage pain and swelling effectively", emoji: "💊", category: "comfort" },
      { text: "Get comfortable rest and sleep", emoji: "😴", category: "comfort" },
    ];
  } else if (daysSinceSurgery >= 4 && daysSinceSurgery <= 7) {
    return [
      { text: "Sleep through the night comfortably", emoji: "😴", category: "comfort" },
      { text: "Eat regular meals without nausea", emoji: "🍽️", category: "recovery" },
      { text: "Manage pain and swelling effectively", emoji: "💊", category: "comfort" },
    ];
  } else if (daysSinceSurgery >= 8 && daysSinceSurgery <= 14) {
    return [
      { text: "Begin light physio or range-of-motion exercises", emoji: "🧘‍♀️", category: "fitness" },
      { text: "Regain confidence moving around the house", emoji: "🏠", category: "independence" },
      { text: "Reduce reliance on strong pain medication", emoji: "💊", category: "recovery" },
    ];
  } else if (daysSinceSurgery >= 15 && daysSinceSurgery <= 30) {
    return [
      { text: "Reduce pain medication", emoji: "💊", category: "recovery" },
      { text: "Start light household tasks", emoji: "🏠", category: "independence" },
      { text: "Begin light physio or range-of-motion exercises", emoji: "🧘‍♀️", category: "fitness" },
    ];
  }
  return [
    { text: "Return to work or daily routine", emoji: "💼", category: "lifestyle" },
    { text: "Exercise 2–3x per week with guidance", emoji: "🏋️‍♀️", category: "fitness" },
    { text: "Achieve full mobility in operated area", emoji: "🎯", category: "recovery" },
    { text: "Resume recreational activities and hobbies", emoji: "⚽", category: "adventure" },
  ];
};

const getPreSurgeryMilestones = (daysUntilSurgery: number): MilestoneOption[] => {
  if (daysUntilSurgery <= 7) {
    return [
      { text: "Complete final pre-surgery preparations", emoji: "✅", category: "prep" },
      { text: "Pack hospital bag with essentials", emoji: "🎒", category: "prep" },
      { text: "Confirm surgery time and location", emoji: "📅", category: "prep" },
      { text: "Practice stress management techniques", emoji: "🧘‍♀️", category: "mental" },
      { text: "Review post-surgery care instructions", emoji: "📋", category: "prep" },
      { text: "Arrange transportation to hospital", emoji: "🚗", category: "support" },
    ];
  } else if (daysUntilSurgery <= 30) {
    return [
      { text: "Improve core strength and flexibility", emoji: "🧘‍♀️", category: "physical" },
      { text: "Create detailed recovery plan", emoji: "📝", category: "prep" },
      { text: "Install safety equipment at home", emoji: "🛡️", category: "prep" },
      { text: "Practice stress management daily", emoji: "😌", category: "mental" },
      { text: "Coordinate meal delivery support", emoji: "🍽️", category: "support" },
      { text: "Research post-surgery exercises", emoji: "📖", category: "physical" },
    ];
  }
  return [
    { text: "Start pre-hab exercise program", emoji: "🏃‍♀️", category: "physical" },
    { text: "Begin home modification planning", emoji: "🏗️", category: "prep" },
    { text: "Build support network", emoji: "🤝", category: "support" },
    { text: "Learn about surgery and recovery", emoji: "🎓", category: "mental" },
    { text: "Practice healthy lifestyle habits", emoji: "🥗", category: "physical" },
    { text: "Set realistic expectations", emoji: "🎯", category: "mental" },
  ];
};

const getDaysUntilSurgery = (surgeryDate: string) => {
  const today = new Date();
  const surgery = new Date(surgeryDate);
  const diffDays = Math.ceil((surgery.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
};

export default function OnboardingMilestones() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setOnboardingData, surgeryDate, injuries, onboardingData } = useStore();

  const mostRecentSurgery = getMostRecentSurgery(injuries);
  const effectiveSurgeryDate = mostRecentSurgery?.date ?? surgeryDate;
  const hasSurgery = effectiveSurgeryDate || onboardingData.surgeryDate || undefined;
  const isPreSurgery = hasSurgery ? new Date(hasSurgery) > new Date() : false;
  const daysSinceSurgery = hasSurgery && !isPreSurgery ? getDaysSinceSurgery(hasSurgery) : 0;
  const daysUntilSurgery = hasSurgery && isPreSurgery ? getDaysUntilSurgery(hasSurgery) : 0;

  const milestoneOptions: MilestoneOption[] = !hasSurgery
    ? LIMITED_MILESTONE_OPTIONS
    : isPreSurgery
      ? getPreSurgeryMilestones(daysUntilSurgery).slice(0, 6)
      : getForwardLookingMilestones(daysSinceSurgery).slice(0, 6);

  const [selectedMilestones, setSelectedMilestones] = useState<string[]>([]);
  const [customMilestone, setCustomMilestone] = useState("");
  const [customModalVisible, setCustomModalVisible] = useState(false);
  const [customDraft, setCustomDraft] = useState("");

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

  const toggleMilestone = (text: string) => {
    setSelectedMilestones((prev) =>
      prev.includes(text) ? prev.filter((m) => m !== text) : [...prev, text]
    );
  };

  const openCustom = () => {
    setCustomDraft(customMilestone);
    setCustomModalVisible(true);
  };

  const addCustom = () => {
    const text = customDraft.trim();
    if (!text) return;
    setCustomMilestone(text);
    setCustomModalVisible(false);
    Keyboard.dismiss();
  };

  const selectedCount = selectedMilestones.length + (customMilestone.trim() ? 1 : 0);
  const hasAny = selectedCount > 0;

  const handleNext = () => {
    const all = [...selectedMilestones];
    if (customMilestone.trim()) all.push(customMilestone.trim());
    if (all.length > 0) {
      setOnboardingData({ selectedMilestones: all });
      router.push("/onboarding/step12");
    }
  };

  const handleSkip = () => {
    setOnboardingData({ selectedMilestones: [] });
    router.push("/onboarding/step12");
  };

  const renderRow = (option: MilestoneOption) => {
    const selected = selectedMilestones.includes(option.text);
    return (
      <TouchableOpacity
        key={option.text}
        style={[styles.row, selected && styles.rowSelected]}
        onPress={() => toggleMilestone(option.text)}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityState={{ selected }}
      >
        <View style={[styles.rowIcon, selected && styles.rowIconSelected]}>
          <Text style={styles.rowEmoji}>{option.emoji}</Text>
        </View>
        <Text style={styles.rowLabel} numberOfLines={2}>
          {option.text}
        </Text>
        {selected ? (
          <View style={styles.checkCircle}>
            <Check size={15} color="#fff" strokeWidth={2.6} />
          </View>
        ) : (
          <View style={styles.emptyRing} />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <GestureHandlerRootView style={styles.root}>
      <GestureDetector gesture={panGesture}>
        <View collapsable={false} style={styles.root}>
          <AtmosphericBackground variant="warm">
            <View style={[styles.dots, { top: insets.top + 10 }]}>
              <StepDots
                {...getOnboardingProgress("step7")}
                activeColor={ATMOSPHERIC.ink}
                inactiveColor="rgba(16,44,62,0.2)"
              />
            </View>

            <ScrollView
              contentContainerStyle={[
                styles.scroll,
                { paddingTop: insets.top + 90, paddingBottom: insets.bottom + 150 },
              ]}
              showsVerticalScrollIndicator={false}
            >
              <Animated.View
                style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
              >
                <Text style={styles.headline}>
                  Add a few <Text style={styles.headlineAccent}>milestones?</Text>
                </Text>
                <Text style={styles.sub}>
                  Track appointments, movement goals, medication changes, or
                  anything that matters to your recovery.
                </Text>

                <View style={styles.list}>
                  {milestoneOptions.map(renderRow)}

                  {/* Custom milestone */}
                  <TouchableOpacity
                    style={[styles.row, styles.customRow]}
                    onPress={openCustom}
                    activeOpacity={0.85}
                  >
                    <View style={[styles.rowIcon, { backgroundColor: "#D6EFE8" }]}>
                      <Plus size={20} color={ATMOSPHERIC.tealAccent} strokeWidth={2.2} />
                    </View>
                    <Text style={styles.rowLabel} numberOfLines={2}>
                      {customMilestone.trim() ? customMilestone.trim() : "Custom milestone"}
                    </Text>
                    {customMilestone.trim() ? (
                      <View style={styles.checkCircle}>
                        <Check size={15} color="#fff" strokeWidth={2.6} />
                      </View>
                    ) : (
                      <ChevronRight size={20} color="rgba(16,44,62,0.4)" strokeWidth={2.2} />
                    )}
                  </TouchableOpacity>
                </View>
              </Animated.View>
            </ScrollView>

            <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
              <OnboardingButton
                label={hasAny ? `Add ${selectedCount} milestone${selectedCount > 1 ? "s" : ""}` : "Add selected milestones"}
                variant="dark"
                onPress={handleNext}
                disabled={!hasAny}
              />
              <TouchableOpacity style={styles.skip} onPress={handleSkip} activeOpacity={0.7}>
                <Text style={styles.skipText}>Skip for now</Text>
              </TouchableOpacity>
            </View>
          </AtmosphericBackground>
        </View>
      </GestureDetector>

      <Modal
        visible={customModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => {
          Keyboard.dismiss();
          setCustomModalVisible(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Custom milestone</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Describe your personal milestone…"
                placeholderTextColor="rgba(16,44,62,0.45)"
                value={customDraft}
                onChangeText={setCustomDraft}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                autoFocus
                selectionColor={ATMOSPHERIC.tealAccent}
              />
              <TouchableOpacity
                style={[styles.modalAdd, !customDraft.trim() && styles.modalAddDisabled]}
                onPress={addCustom}
                disabled={!customDraft.trim()}
                activeOpacity={0.85}
              >
                <Text style={styles.modalAddText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    marginTop: 11,
    fontFamily: ONBOARDING_FONTS.sansMedium,
    fontSize: 14.5,
    lineHeight: 21,
    color: "rgba(16,44,62,0.68)",
  },
  list: {
    marginTop: 18,
    gap: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: "rgba(255,252,246,0.62)",
    borderRadius: 18,
    padding: 13,
    borderWidth: 2,
    borderColor: "transparent",
  },
  rowSelected: {
    backgroundColor: "rgba(224,122,95,0.14)",
    borderColor: ATMOSPHERIC.coral,
  },
  customRow: {
    backgroundColor: "rgba(255,252,246,0.42)",
    borderStyle: "dashed",
    borderColor: "rgba(16,44,62,0.26)",
    borderWidth: 1.5,
  },
  rowIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#EBDCC2",
    alignItems: "center",
    justifyContent: "center",
  },
  rowIconSelected: {
    backgroundColor: ATMOSPHERIC.coral,
  },
  rowEmoji: {
    fontSize: 20,
  },
  rowLabel: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.sansBold,
    fontSize: 16,
    color: ATMOSPHERIC.ink,
  },
  checkCircle: {
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: ATMOSPHERIC.coral,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyRing: {
    width: 25,
    height: 25,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: "rgba(16,44,62,0.22)",
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 26,
  },
  skip: {
    marginTop: 14,
    alignItems: "center",
    paddingVertical: 6,
  },
  skipText: {
    fontFamily: ONBOARDING_FONTS.sansBold,
    fontSize: 15,
    color: ATMOSPHERIC.tealAccent,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(11,35,48,0.5)",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    backgroundColor: ATMOSPHERIC.cardWarmSolid,
    borderRadius: 24,
    padding: 22,
  },
  modalTitle: {
    fontFamily: ONBOARDING_FONTS.serif,
    fontSize: 22,
    color: ATMOSPHERIC.ink,
    marginBottom: 14,
  },
  modalInput: {
    backgroundColor: "rgba(235,219,194,0.4)",
    borderRadius: 14,
    padding: 14,
    fontFamily: ONBOARDING_FONTS.sansMedium,
    fontSize: 16,
    color: ATMOSPHERIC.ink,
    minHeight: 96,
    textAlignVertical: "top",
    marginBottom: 16,
  },
  modalAdd: {
    backgroundColor: ATMOSPHERIC.ink,
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: "center",
  },
  modalAddDisabled: {
    opacity: 0.4,
  },
  modalAddText: {
    fontFamily: ONBOARDING_FONTS.sansBold,
    fontSize: 16,
    color: ATMOSPHERIC.cream,
  },
});
