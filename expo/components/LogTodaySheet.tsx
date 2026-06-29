import React, { useEffect, useRef, useCallback, useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Animated,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { X, Heart, Timer, Ruler, Dumbbell, ChevronLeft, Check } from "lucide-react-native";
import { APP_COLORS, APP_FONTS, APP_RADIUS } from "@/constants/appTheme";
import { SPACING } from "@/src/ui/spacing";
import { getHitSlop } from "@/src/ui/layout";
import { MoodScale } from "@/components/app/MoodScale";
import { useStore } from "@/store";

const SCREEN_HEIGHT = Dimensions.get("window").height;
const SHEET_HEIGHT = Math.round(SCREEN_HEIGHT * 0.58);

// Deliberate mood-only colour from the design system (mellow purple). It is a
// scoped literal, not a general APP_COLORS token — see the colour-system rules.
const MOOD_PURPLE = "#996478";

type SheetStep = "grid" | "mood" | "minutes" | "done";

// Emoji is persisted as mood data (Mood.moodEmoji) only — never shown in UI
// (the picker is MoodScale: colour + word). Mirrors the local MOOD_OPTIONS in
// app/(tabs)/mood.tsx, which is not exported.
const MOOD_OPTIONS = [
  { value: 1, emoji: "😭" },
  { value: 2, emoji: "😢" },
  { value: 3, emoji: "😐" },
  { value: 4, emoji: "😄" },
  { value: 5, emoji: "🤩" },
] as const;

interface LogTodaySheetProps {
  visible: boolean;
  onClose: () => void;
}

type LogOption = {
  key: string;
  label: string;
  Icon: typeof Heart;
  color: string;
  log: string;
};

const OPTIONS: readonly LogOption[] = [
  // Mood → router.push('/mood-log') once that route exists. Stubbed for now.
  { key: "mood", label: "Mood", Icon: Heart, color: MOOD_PURPLE, log: "open mood log" },
  { key: "minutes", label: "Minutes active", Icon: Timer, color: APP_COLORS.tealDeep, log: "open minutes log" },
  { key: "rom", label: "ROM", Icon: Ruler, color: APP_COLORS.terracotta, log: "open ROM log" },
  { key: "exercise", label: "Exercise", Icon: Dumbbell, color: APP_COLORS.coral, log: "open exercise log" },
];

export const LogTodaySheet: React.FC<LogTodaySheetProps> = ({ visible, onClose }) => {
  // Start off-screen so the first mounted frame is already below the fold (no flash).
  const translateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  const [step, setStep] = useState<SheetStep>("grid");
  const [selectedMood, setSelectedMood] = useState<number>(3);
  const [value, setValue] = useState("");

  const router = useRouter();
  const addMood = useStore((s) => s.addMood);
  const addOrUpdateTodaysWalk = useStore((s) => s.addOrUpdateTodaysWalk);

  useEffect(() => {
    if (visible) {
      translateY.setValue(SCREEN_HEIGHT);
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 4,
        speed: 12,
      }).start();
    }
  }, [visible, translateY]);

  // Reset to the grid (and clear inputs) whenever the sheet is hidden, so a
  // re-open never shows a stale step.
  useEffect(() => {
    if (!visible) {
      setStep("grid");
      setSelectedMood(3);
      setValue("");
    }
  }, [visible]);

  // Slide the sheet back down, then notify the parent (and run any follow-up).
  const animateOut = useCallback(
    (after?: () => void) => {
      Animated.timing(translateY, {
        toValue: SCREEN_HEIGHT,
        duration: 220,
        useNativeDriver: true,
      }).start(() => {
        onClose();
        after?.();
      });
    },
    [onClose, translateY]
  );

  // Auto-dismiss the confirmation after a short beat.
  useEffect(() => {
    if (step !== "done") return;
    const t = setTimeout(() => animateOut(), 1000);
    return () => clearTimeout(t);
  }, [step, animateOut]);

  const handleSelect = useCallback(
    (option: LogOption) => {
      if (option.key === "mood") return setStep("mood");
      if (option.key === "minutes") return setStep("minutes");
      // ROM dismisses the sheet, then pushes the inward ROM tracker.
      if (option.key === "rom") return animateOut(() => router.push("/rom-log"));
      if (option.key === "exercise") return animateOut(() => router.push("/exercise-log"));
      animateOut(() => console.log(option.log));
    },
    [animateOut, router]
  );

  const handleSaveMood = useCallback(() => {
    addMood({
      moodValue: selectedMood,
      moodEmoji: MOOD_OPTIONS.find((o) => o.value === selectedMood)?.emoji ?? "",
      note: null,
      createdAt: new Date().toISOString(),
    });
    setStep("done");
  }, [addMood, selectedMood]);

  const handleSaveMinutes = useCallback(() => {
    const mins = parseInt(value, 10);
    if (!Number.isNaN(mins) && mins > 0) {
      addOrUpdateTodaysWalk(mins);
      setStep("done");
    }
  }, [addOrUpdateTodaysWalk, value]);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={() => animateOut()}>
      <View style={styles.root}>
        <TouchableWithoutFeedback onPress={() => animateOut()} accessibilityLabel="Dismiss">
          <View style={styles.overlay} />
        </TouchableWithoutFeedback>

        <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
          <SafeAreaView edges={["bottom"]} style={styles.sheetInner}>
            {/* Decorative drag handle */}
            <View style={styles.handle} />

            {step === "grid" && (
              <>
                <View style={styles.header}>
                  <Text style={styles.title}>Log today</Text>
                  <TouchableOpacity
                    style={styles.closeBtn}
                    onPress={() => animateOut()}
                    hitSlop={getHitSlop()}
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                  >
                    <X size={20} color={APP_COLORS.inkMuted} strokeWidth={2.2} />
                  </TouchableOpacity>
                </View>

                <View style={styles.grid}>
                  {OPTIONS.map((option) => {
                    const { Icon } = option;
                    return (
                      <TouchableOpacity
                        key={option.key}
                        style={styles.card}
                        activeOpacity={0.85}
                        onPress={() => handleSelect(option)}
                        accessibilityRole="button"
                        accessibilityLabel={option.label}
                      >
                        <View style={styles.cardIconTile}>
                          <Icon size={22} color={option.color} strokeWidth={2} />
                        </View>
                        <Text style={styles.cardLabel}>{option.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            {step === "mood" && (
              <>
                <View style={styles.header}>
                  <View style={styles.headerLeft}>
                    <TouchableOpacity
                      style={styles.backBtn}
                      onPress={() => setStep("grid")}
                      hitSlop={getHitSlop()}
                      accessibilityRole="button"
                      accessibilityLabel="Back"
                    >
                      <ChevronLeft size={22} color={APP_COLORS.ink} strokeWidth={2.2} />
                    </TouchableOpacity>
                    <Text style={styles.title}>How are you feeling?</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.closeBtn}
                    onPress={() => animateOut()}
                    hitSlop={getHitSlop()}
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                  >
                    <X size={20} color={APP_COLORS.inkMuted} strokeWidth={2.2} />
                  </TouchableOpacity>
                </View>

                <View style={styles.stepBody}>
                  <MoodScale value={selectedMood} onValueChange={setSelectedMood} />
                  <TouchableOpacity
                    style={styles.saveButton}
                    onPress={handleSaveMood}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel="Save mood"
                  >
                    <Text style={styles.saveButtonText}>Save</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {step === "minutes" && (
              <>
                <View style={styles.header}>
                  <View style={styles.headerLeft}>
                    <TouchableOpacity
                      style={styles.backBtn}
                      onPress={() => setStep("grid")}
                      hitSlop={getHitSlop()}
                      accessibilityRole="button"
                      accessibilityLabel="Back"
                    >
                      <ChevronLeft size={22} color={APP_COLORS.ink} strokeWidth={2.2} />
                    </TouchableOpacity>
                    <Text style={styles.title}>Minutes active today</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.closeBtn}
                    onPress={() => animateOut()}
                    hitSlop={getHitSlop()}
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                  >
                    <X size={20} color={APP_COLORS.inkMuted} strokeWidth={2.2} />
                  </TouchableOpacity>
                </View>

                <View style={styles.stepBody}>
                  <TextInput
                    style={styles.minutesInput}
                    placeholder="e.g. 20"
                    placeholderTextColor={APP_COLORS.inkFaint}
                    keyboardType="number-pad"
                    value={value}
                    onChangeText={(text) => setValue(text.replace(/[^0-9]/g, ""))}
                    maxLength={4}
                    returnKeyType="done"
                    accessibilityLabel="Minutes active today"
                  />
                  <TouchableOpacity
                    style={styles.saveButton}
                    onPress={handleSaveMinutes}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel="Save minutes active"
                  >
                    <Text style={styles.saveButtonText}>Save</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {step === "done" && (
              <View style={styles.doneWrap}>
                <View style={styles.doneIcon}>
                  <Check size={32} color={APP_COLORS.tealDeep} strokeWidth={2.4} />
                </View>
                <Text style={styles.title}>Logged!</Text>
              </View>
            )}
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "flex-end",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(16,44,62,0.35)",
  },
  sheet: {
    height: SHEET_HEIGHT,
    backgroundColor: APP_COLORS.cream,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    shadowColor: APP_COLORS.ink,
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.18,
    shadowRadius: 28,
    elevation: 16,
  },
  sheetInner: {
    flex: 1,
    paddingHorizontal: SPACING.LG,
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 5,
    borderRadius: APP_RADIUS.pill,
    backgroundColor: APP_COLORS.hairline,
    marginTop: SPACING.SM,
    marginBottom: SPACING.MD,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.LG,
  },
  title: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 20,
    color: APP_COLORS.ink,
    letterSpacing: -0.2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: APP_COLORS.whiteT60,
    alignItems: "center",
    justifyContent: "center",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.SM,
    flexShrink: 1,
  },
  backBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: APP_COLORS.whiteT60,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBody: {
    gap: SPACING.LG,
  },
  saveButton: {
    backgroundColor: APP_COLORS.tealDeep,
    borderRadius: APP_RADIUS.pill,
    paddingVertical: SPACING.MD,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 16,
    color: APP_COLORS.white,
  },
  minutesInput: {
    backgroundColor: APP_COLORS.creamWarm,
    borderRadius: APP_RADIUS.control,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    paddingHorizontal: SPACING.MD,
    paddingVertical: SPACING.MD,
    fontFamily: APP_FONTS.sansBold,
    fontSize: 22,
    color: APP_COLORS.ink,
  },
  doneWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.MD,
    paddingBottom: SPACING.XXL,
  },
  doneIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: APP_COLORS.mintWash,
    alignItems: "center",
    justifyContent: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: SPACING.MD,
  },
  card: {
    width: "48%",
    minHeight: 108,
    backgroundColor: APP_COLORS.white,
    borderRadius: APP_RADIUS.card,
    padding: SPACING.MD,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    shadowColor: APP_COLORS.ink,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 4,
    justifyContent: "space-between",
  },
  cardIconTile: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: APP_COLORS.creamSunken,
    alignItems: "center",
    justifyContent: "center",
  },
  cardLabel: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 15,
    color: APP_COLORS.ink,
    marginTop: SPACING.MD,
  },
});
