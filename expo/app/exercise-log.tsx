import { useEffect, useRef, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, Check } from "lucide-react-native";

import { useStore } from "@/store";
import { APP_COLORS, APP_FONTS, APP_RADIUS } from "@/constants/appTheme";
import { SPACING } from "@/src/ui/spacing";
import { getHitSlop, MIN_TAP_TARGET } from "@/src/ui/layout";
import { AppBackground } from "@/components/app/AppBackground";
import { selectRecentExerciseEntries } from "@/store/slices/exerciseSlice";
import { getLocalDateKey } from "@/utils/date";
import type { ExerciseEntry } from "@/types";

const ITEM_HEIGHT = 44;
const VISIBLE_ITEMS = 5;
const PICKER_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS; // 220
const PICKER_PADDING = ((VISIBLE_ITEMS - 1) / 2) * ITEM_HEIGHT; // 88
const COLUMN_WIDTH = 56;
const SEP_WIDTH = 18;

/** Session title from the time of day (mount time). */
function sessionTitleFor(date: Date): string {
  const h = date.getHours();
  if (h >= 5 && h < 12) return "Morning exercise";
  if (h >= 12 && h < 14) return "Midday exercise";
  if (h >= 14 && h < 18) return "Afternoon exercise";
  if (h >= 18 && h < 21) return "Evening exercise";
  return "Night exercise"; // 21:00–04:59
}

/** Total seconds → "HH:MM:SS", or "No duration" when 0. */
function formatDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return "No duration";
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

/** "Today" / "Yesterday" / DD/MM/YYYY for a logged entry. */
function formatEntryDate(entry: ExerciseEntry): string {
  const date = new Date(entry.createdAt);
  if (Number.isNaN(date.getTime())) return "";
  const key = entry.localDateKey || getLocalDateKey(date);
  const todayKey = getLocalDateKey();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday);
  if (key === todayKey) return "Today";
  if (key === yesterdayKey) return "Yesterday";
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${date.getFullYear()}`;
}

/**
 * One drum-roll column: a vertical snap-ScrollView of zero-padded numbers.
 * Top/bottom padding centres the selected item; the highlight band lives in
 * the parent. Selected index is read on momentum-end. (No new packages.)
 */
function WheelColumn({
  count,
  value,
  onChange,
}: {
  count: number;
  value: number;
  onChange: (v: number) => void;
}) {
  const scrollRef = useRef<ScrollView>(null);

  // Centre the initial value once on mount (00 → offset 0).
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: value * ITEM_HEIGHT, animated: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const raw = Math.round(e.nativeEvent.contentOffset.y / ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(count - 1, raw));
    if (clamped !== value) onChange(clamped);
  };

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.wheelColumn}
      showsVerticalScrollIndicator={false}
      snapToInterval={ITEM_HEIGHT}
      decelerationRate="fast"
      snapToAlignment="center"
      nestedScrollEnabled
      onMomentumScrollEnd={handleMomentumEnd}
      contentContainerStyle={styles.wheelContent}
    >
      {Array.from({ length: count }, (_, i) => {
        const dist = Math.abs(i - value);
        const opacity = dist === 0 ? 1 : dist === 1 ? 0.6 : 0.3;
        return (
          <View key={i} style={styles.wheelItem}>
            <Text style={[styles.wheelItemText, { opacity }]}>
              {String(i).padStart(2, "0")}
            </Text>
          </View>
        );
      })}
    </ScrollView>
  );
}

export default function ExerciseLogScreen() {
  const router = useRouter();
  const addExerciseEntry = useStore((s) => s.addExerciseEntry);
  const recent = useStore(selectRecentExerciseEntries);

  const [title] = useState(() => sessionTitleFor(new Date()));
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [notes, setNotes] = useState("");
  const [saved, setSaved] = useState(false);

  // Brief confirmation, then dismiss.
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => router.back(), 1000);
    return () => clearTimeout(t);
  }, [saved, router]);

  const handleSave = () => {
    const durationSeconds = hours * 3600 + minutes * 60 + seconds;
    addExerciseEntry(title, durationSeconds, notes.trim());
    setSaved(true);
  };

  if (saved) {
    return (
      <AppBackground glowColor={APP_COLORS.coral} glowOpacity={0.12} glow={{ cx: 240, cy: 130, rx: 240, ry: 150 }}>
        <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
          <View style={styles.doneWrap}>
            <View style={styles.doneIcon}>
              <Check size={32} color={APP_COLORS.tealDeep} strokeWidth={2.4} />
            </View>
            <Text style={styles.doneText}>Logged!</Text>
          </View>
        </SafeAreaView>
      </AppBackground>
    );
  }

  return (
    <AppBackground glowColor={APP_COLORS.coral} glowOpacity={0.12} glow={{ cx: 240, cy: 130, rx: 240, ry: 150 }}>
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.7}
            hitSlop={getHitSlop()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={22} color={APP_COLORS.ink} strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Exercise log</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Log card */}
          <View style={styles.logCard}>
            <Text style={styles.sessionTitle}>{title}</Text>
            <Text style={styles.sessionSubtitle}>Today’s session</Text>

            {/* HH:MM:SS drum-roll picker */}
            <View style={styles.pickerRow}>
              <View style={styles.highlightBand} pointerEvents="none" />
              <WheelColumn count={24} value={hours} onChange={setHours} />
              <Text style={styles.pickerSeparator}>:</Text>
              <WheelColumn count={60} value={minutes} onChange={setMinutes} />
              <Text style={styles.pickerSeparator}>:</Text>
              <WheelColumn count={60} value={seconds} onChange={setSeconds} />
            </View>
            <View style={styles.pickerLabelsRow}>
              <Text style={styles.pickerLabel}>Hours</Text>
              <View style={styles.pickerLabelSpacer} />
              <Text style={styles.pickerLabel}>Min</Text>
              <View style={styles.pickerLabelSpacer} />
              <Text style={styles.pickerLabel}>Sec</Text>
            </View>

            {/* Notes */}
            <TextInput
              style={styles.notesInput}
              placeholder="How’d it go? Share more about your session."
              placeholderTextColor={APP_COLORS.inkFaint}
              value={notes}
              onChangeText={setNotes}
              multiline
              textAlignVertical="top"
              accessibilityLabel="Session notes"
            />

            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSave}
              hitSlop={getHitSlop()}
              accessibilityRole="button"
              accessibilityLabel="Log session"
            >
              <Text style={styles.saveButtonText}>Log session</Text>
            </TouchableOpacity>
          </View>

          {/* Past sessions */}
          <View style={styles.historySection}>
            <Text style={styles.sectionTitle}>Past sessions</Text>
            {recent.length === 0 ? (
              <View style={styles.historyEmptyCard}>
                <Text style={styles.historyEmpty}>No sessions logged yet.</Text>
              </View>
            ) : (
              recent.map((entry) => {
                const trimmed = entry.notes.trim();
                return (
                  <View key={entry.id} style={styles.sessionCard}>
                    <View style={styles.sessionCardHeader}>
                      <Text style={styles.sessionCardTitle}>{entry.title}</Text>
                      <Text style={styles.sessionCardDate}>{formatEntryDate(entry)}</Text>
                    </View>
                    <Text style={styles.sessionCardDuration}>
                      {formatDuration(entry.durationSeconds)}
                    </Text>
                    {trimmed.length > 0 && (
                      <Text style={styles.sessionCardNotes} numberOfLines={3}>
                        {trimmed.slice(0, 80)}
                        {trimmed.length > 80 ? "…" : ""}
                      </Text>
                    )}
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  contentContainer: {
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 100,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 10,
  },
  backButton: {
    width: 34,
    height: 34,
    minWidth: MIN_TAP_TARGET,
    minHeight: MIN_TAP_TARGET,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontFamily: APP_FONTS.sansBold,
    fontSize: 17,
    color: APP_COLORS.ink,
  },
  headerSpacer: {
    width: MIN_TAP_TARGET,
  },

  // Log card
  logCard: {
    backgroundColor: APP_COLORS.white,
    borderRadius: APP_RADIUS.card,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    padding: SPACING.LG,
    marginBottom: SPACING.MD,
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 3,
  },
  sessionTitle: {
    fontFamily: APP_FONTS.serif,
    fontSize: 20,
    color: APP_COLORS.ink,
  },
  sessionSubtitle: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 13,
    color: APP_COLORS.inkMuted,
    marginTop: 2,
    marginBottom: SPACING.MD,
  },

  // Picker
  pickerRow: {
    height: PICKER_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  highlightBand: {
    position: "absolute",
    top: PICKER_PADDING,
    left: 0,
    right: 0,
    height: ITEM_HEIGHT,
    borderRadius: 8,
    backgroundColor: APP_COLORS.mintWash,
  },
  wheelColumn: {
    width: COLUMN_WIDTH,
    height: PICKER_HEIGHT,
  },
  wheelContent: {
    paddingVertical: PICKER_PADDING,
  },
  wheelItem: {
    height: ITEM_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  wheelItemText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 22,
    color: APP_COLORS.ink,
  },
  pickerSeparator: {
    width: SEP_WIDTH,
    textAlign: "center",
    fontFamily: APP_FONTS.sansBold,
    fontSize: 22,
    color: APP_COLORS.inkMuted,
  },
  pickerLabelsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: SPACING.XS,
    marginBottom: SPACING.MD,
  },
  pickerLabel: {
    width: COLUMN_WIDTH,
    textAlign: "center",
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: "uppercase",
    color: APP_COLORS.inkFaint,
  },
  pickerLabelSpacer: {
    width: SEP_WIDTH,
  },

  // Notes
  notesInput: {
    backgroundColor: APP_COLORS.creamWarm,
    borderRadius: APP_RADIUS.controlSm,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    padding: 14,
    fontFamily: APP_FONTS.sans,
    fontSize: 15,
    color: APP_COLORS.ink,
    minHeight: 80,
    marginBottom: SPACING.MD,
  },

  // Save
  saveButton: {
    backgroundColor: APP_COLORS.tealDeep,
    borderRadius: APP_RADIUS.controlSm,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    minHeight: MIN_TAP_TARGET,
  },
  saveButtonText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 15,
    color: APP_COLORS.cream,
  },

  // Done confirmation
  doneWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.MD,
  },
  doneIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: APP_COLORS.mintWash,
    alignItems: "center",
    justifyContent: "center",
  },
  doneText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 20,
    color: APP_COLORS.ink,
  },

  // Past sessions
  historySection: {
    marginBottom: 8,
  },
  sectionTitle: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 16,
    color: APP_COLORS.ink,
    marginBottom: 12,
  },
  historyEmptyCard: {
    backgroundColor: APP_COLORS.paper,
    borderRadius: APP_RADIUS.card,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: "center",
  },
  historyEmpty: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 14,
    color: APP_COLORS.inkMuted,
    textAlign: "center",
  },
  sessionCard: {
    backgroundColor: APP_COLORS.white,
    borderRadius: APP_RADIUS.card,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    padding: 16,
    marginBottom: SPACING.SM,
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 2,
  },
  sessionCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sessionCardTitle: {
    flex: 1,
    fontFamily: APP_FONTS.sansBold,
    fontSize: 15,
    color: APP_COLORS.ink,
  },
  sessionCardDate: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 12.5,
    color: APP_COLORS.inkFaint,
    marginLeft: 10,
  },
  sessionCardDuration: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 14,
    color: APP_COLORS.tealDeep,
    marginTop: 4,
  },
  sessionCardNotes: {
    fontFamily: APP_FONTS.serifItalic,
    fontStyle: "italic",
    fontSize: 13.5,
    color: APP_COLORS.inkMuted,
    marginTop: 8,
    lineHeight: 19,
  },
});
