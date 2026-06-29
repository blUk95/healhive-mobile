import { useState, useEffect, useRef, useMemo } from "react";
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, TextInput, Keyboard, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { getHitSlop, MIN_TAP_TARGET } from "@/src/ui/layout";
import { useStore } from "@/store";
import { APP_COLORS, APP_FONTS, APP_RADIUS } from "@/constants/appTheme";
import { LinearGradient } from "expo-linear-gradient";
import { AppBackground } from "@/components/app/AppBackground";
import { MoodScale } from "@/components/app/MoodScale";
import { MinutesWalkedCard } from "@/components/MinutesWalkedCard";
import { useTourRefs } from '@/components/TourRefRegistry';
import { maybePromptForRating } from '@/hooks/useRatingPrompt';
import { useAnalytics } from '@/utils/analytics';
import { selectTodaysMood, getMoodLocalDateKey } from "@/store/slices/moodsSlice";
import { selectTodaysROM } from "@/store/slices/romSlice";
import { selectRecentExerciseEntries } from "@/store/slices/exerciseSlice";
import { getLocalDateKey } from "@/utils/date";
import { withinWindow } from "@/components/DailyPromptController";

// Emoji is still written to the mood record for history/data compatibility,
// but it is NEVER displayed — mood reads as colour + word only (no faces).
const MOOD_OPTIONS = [
  { value: 1, emoji: "😭", label: "Low" },
  { value: 2, emoji: "😢", label: "Off" },
  { value: 3, emoji: "😐", label: "Okay" },
  { value: 4, emoji: "😄", label: "Good" },
  { value: 5, emoji: "🤩", label: "Great" },
];

/**
 * Mood ↔ colour ↔ word, deepest → lightest energy. The `dot` is the round
 * swatch used in the today card and recent rows; `point` colours the chart
 * marker; `ink` is the readable text accent for the mood word.
 */
const MOOD_VIS: Record<number, { label: string; dot: string; point: string; ink: string }> = {
  1: { label: "Low", dot: "#E07A5F", point: "#E07A5F", ink: "#C2553B" },
  2: { label: "Off", dot: "#E07A5F", point: "#E07A5F", ink: "#C2553B" },
  3: { label: "Okay", dot: "#F2CC8F", point: "#F2CC8F", ink: "#B26A3E" },
  4: { label: "Good", dot: "#89CCB9", point: "#0F7A6B", ink: "#0F7A6B" },
  5: { label: "Great", dot: "#89CCB9", point: "#077070", ink: "#077070" },
};

const visFor = (value: number) => MOOD_VIS[value] ?? MOOD_VIS[3];

// Y-axis, best at top → lowest at bottom (matches the design).
const Y_AXIS_LABELS = ["Great", "Good", "Okay", "Off", "Low"];

// Mood-over-time line chart — segmented toggle borrows the plain-View pattern.
const MOOD_PERIOD_OPTIONS = [
  { value: 7, label: "7d" },
  { value: 14, label: "14d" },
  { value: 30, label: "30d" },
];

// Mood is a 1-5 level, so the line maps against that fixed range, not a data max.
const PLOT_HEIGHT = 148;
const LINE_STROKE = 2.6;
const DOT_RADIUS = 3.5;
const SOLO_DOT_RADIUS = 5; // a lone entry gets a larger dot so one log is clearly visible
const WEEKDAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

/** "Today · 9:14 am" — relative day + lowercase time, per the design. */
function formatRelative(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const time = date
    .toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    .toLowerCase();
  const key = getLocalDateKey(date);
  const todayKey = getLocalDateKey();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday);

  let day: string;
  if (key === todayKey) day = "Today";
  else if (key === yesterdayKey) day = "Yesterday";
  else day = date.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });

  return `${day} · ${time}`;
}

export default function MoodScreen() {
  const router = useRouter();
  const { moods, addMood, startSession, endSession } = useStore();
  const markLowMoodPromptShown = useStore((s) => s.markLowMoodPromptShown);
  const markDailyPromptShown = useStore((s) => s.markDailyPromptShown);
  const todaysMood = useStore(selectTodaysMood);
  const todaysROM = useStore(selectTodaysROM);
  const recentExercise = useStore(selectRecentExerciseEntries);
  const exerciseLoggedToday =
    recentExercise.length > 0 && recentExercise[0].localDateKey === getLocalDateKey();
  const { capture, EVENTS } = useAnalytics();
  const [selectedMood, setSelectedMood] = useState<number>(3);
  const [note, setNote] = useState("");
  const [showAddMood, setShowAddMood] = useState(false);
  const [moodPeriod, setMoodPeriod] = useState(7);
  const [moodPlotWidth, setMoodPlotWidth] = useState<number | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // One value per local day (last-write-wins), then a dense last-N-days array
  // with missing days defaulted to 0 — same collapsing the old charts used.
  const moodSeries = useMemo(() => {
    const latestByDate = new Map<string, number>();
    moods.forEach((mood) => {
      const dateKey = getMoodLocalDateKey(mood);
      if (dateKey) latestByDate.set(dateKey, mood.moodValue);
    });
    return Array.from({ length: moodPeriod }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (moodPeriod - 1 - i));
      const dateKey = getLocalDateKey(date);
      return { date, dateKey, value: latestByDate.get(dateKey) ?? 0 };
    });
  }, [moods, moodPeriod]);

  // Days with a real entry in the current window — drives the solo dot and sparse hint.
  const moodEntryCount = moodSeries.filter((day) => day.value > 0).length;

  const scrollRef = useRef<ScrollView>(null);
  const moodLogCardLayoutRef = useRef({ y: 0, h: 0 });

  // Refs for tour overlay
  const { setRefs } = useTourRefs();
  const moodChartRef = useRef<React.ElementRef<typeof View>>(null);
  const moodDistributionRef = useRef<React.ElementRef<typeof View>>(null);

  // Register refs with tour registry
  useEffect(() => {
    setRefs({
      moodChartRef,
      moodDistributionRef,
    });
  }, [setRefs]);

  useEffect(() => {
    const showEvt = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvt = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const showSub = Keyboard.addListener(showEvt, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvt, () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const scrollMoodNoteIntoView = () => {
    const runScroll = () => {
      const { y, h } = moodLogCardLayoutRef.current;
      if (!showAddMood || h <= 0) return;
      const targetY = y + Math.max(h - 100, 120);
      scrollRef.current?.scrollTo({ y: Math.max(0, targetY), animated: true });
    };
    requestAnimationFrame(() => {
      requestAnimationFrame(runScroll);
    });
    setTimeout(runScroll, Platform.OS === "ios" ? 320 : 120);
  };

  // Track session when mood screen is accessed
  useEffect(() => {
    startSession();
    return () => {
      endSession();
    };
  }, [startSession, endSession]);

  const handleAddMood = () => {
    const moodOption = MOOD_OPTIONS.find(option => option.value === selectedMood);
    if (!moodOption) return;

    addMood({
      moodValue: selectedMood,
      moodEmoji: moodOption.emoji,
      note: note.trim() || null,
      createdAt: new Date().toISOString()
    });

    try {
      const period = withinWindow(new Date());
      if (period) {
        markDailyPromptShown(period);
      }
    } catch {}

    try {
      const state = useStore.getState();
      const isFirstCheckIn =
        state.isFirstOpenAfterOnboarding || !state.hasCompletedFirstCheckIn;
      const isTourActive = state.isTourVisible;

      if (!isFirstCheckIn && !isTourActive && selectedMood <= 2) {
        const todayStr = new Date().toDateString();
        if (state.lowMoodPromptDate !== todayStr) {
          markLowMoodPromptShown();
          router.push({
            pathname: "/low-mood-prompt",
            params: {
              mood_value: String(selectedMood),
              source: "mood_tab",
            },
          });
        }
      }
    } catch {
      // Mood already saved; prompt is optional
    }

    capture(EVENTS.MOOD_LOGGED, {
      has_note: !!(note.trim()),
    })

    if (selectedMood >= 4) {
      try { maybePromptForRating('positive_mood', { moodValue: selectedMood }); } catch {}
    }

    setSelectedMood(3);
    setNote("");
    setShowAddMood(false);
  };

  const todayVis = todaysMood ? visFor(todaysMood.moodValue) : null;

  return (
    <AppBackground glowColor="#996478" glowOpacity={0.14} glow={{ cx: 240, cy: 140, rx: 240, ry: 150 }}>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView
          ref={scrollRef}
          style={styles.container}
          contentContainerStyle={[
            styles.contentContainer,
            { paddingTop: 20, paddingBottom: 112 + keyboardHeight },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          {/* Page-level header for the unified tracking surface */}
          <View style={styles.header}>
            <Text style={styles.title}>Track</Text>
            <Text style={styles.subtitle}>Your recovery, logged.</Text>
          </View>

          {/* Mood section header (demoted from the old page title) */}
          <View style={styles.moodSectionHeader}>
            <Text style={[styles.sectionTitle, styles.sectionTitleTight]}>
              How are you feeling?
            </Text>
            <Text style={styles.subtitle}>A quick look at your check-ins.</Text>
          </View>

          <View style={styles.entrySection}>
            {showAddMood ? (
              <View
                collapsable={false}
                onLayout={(e) => {
                  moodLogCardLayoutRef.current = {
                    y: e.nativeEvent.layout.y,
                    h: e.nativeEvent.layout.height,
                  };
                }}
              >
                <LinearGradient
                  colors={["#F4E9EF", "#EFE0E8"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.addMoodContainer}
                >
                  <Text style={styles.addMoodTitle}>How are you feeling right now?</Text>

                  <MoodScale value={selectedMood} onValueChange={setSelectedMood} />

                  <TextInput
                    style={styles.noteInput}
                    placeholder="Add a note (optional)"
                    value={note}
                    onChangeText={setNote}
                    onFocus={scrollMoodNoteIntoView}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                    placeholderTextColor={APP_COLORS.inkMuted}
                  />

                  <View style={styles.addMoodButtons}>
                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={() => {
                        setShowAddMood(false);
                        setSelectedMood(3);
                        setNote("");
                      }}
                    >
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.saveButton, { minHeight: MIN_TAP_TARGET }]}
                      onPress={handleAddMood}
                      hitSlop={getHitSlop()}
                    >
                      <Text style={styles.saveButtonText}>Save</Text>
                    </TouchableOpacity>
                  </View>
                </LinearGradient>
              </View>
            ) : todaysMood && todayVis ? (
              <View style={styles.todayCard}>
                <View style={[styles.todayDot, { backgroundColor: todayVis.dot }]} />
                <View style={styles.todayInfo}>
                  <Text style={styles.todayCaption}>Today’s check-in</Text>
                  <Text style={styles.todayLine}>
                    You’re feeling{" "}
                    <Text style={[styles.todayMood, { color: todayVis.ink }]}>
                      {todayVis.label}
                    </Text>
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    setSelectedMood(todaysMood.moodValue);
                    setNote(todaysMood.note ?? "");
                    setShowAddMood(true);
                  }}
                  hitSlop={getHitSlop()}
                  accessibilityRole="button"
                  accessibilityLabel="Update today's mood"
                >
                  <Text style={styles.todayUpdate}>Update</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => setShowAddMood(true)}
                activeOpacity={0.85}
              >
                <View style={styles.addButtonLeft}>
                  <View style={styles.addButtonDot} />
                  <Text style={styles.addButtonTitle}>Log today’s mood</Text>
                </View>
                <Text style={styles.addButtonCta}>Open</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.moodOverTime}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Mood over time</Text>
              <View style={styles.periodSelector}>
                {MOOD_PERIOD_OPTIONS.map((option) => {
                  const isSelected = moodPeriod === option.value;
                  return (
                    <TouchableOpacity
                      key={option.value}
                      style={[styles.periodButton, isSelected && styles.periodButtonSelected]}
                      onPress={() => setMoodPeriod(option.value)}
                      accessibilityRole="button"
                      accessibilityLabel={`Show ${option.label}`}
                    >
                      <Text
                        style={[styles.periodButtonText, isSelected && styles.periodButtonTextSelected]}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {moods.length === 0 ? (
              <View style={styles.chartEmptyState}>
                <Text style={styles.chartEmptyText}>No moods logged yet</Text>
              </View>
            ) : (
              <>
                <View ref={moodChartRef} collapsable={false} style={styles.chartCard}>
                  <View style={styles.chartRow}>
                    {/* Y-axis: mood words, best at top, lowest at bottom */}
                    <View style={styles.yAxis}>
                      {Y_AXIS_LABELS.map((label) => (
                        <Text key={label} style={styles.yAxisText} numberOfLines={1}>
                          {label}
                        </Text>
                      ))}
                    </View>

                    <View style={styles.plotColumn}>
                      <View
                        style={styles.linePlot}
                        onLayout={(e) => setMoodPlotWidth(e.nativeEvent.layout.width)}
                      >
                        {/* faint baseline keeps the line grounded without gridlines */}
                        <View style={styles.baseline} />

                        {moodPlotWidth !== null && (() => {
                          const colWidth = moodPlotWidth / moodSeries.length;
                          // Map each day to a point; value 5 sits at the top, 1 at the bottom.
                          const points = moodSeries.map((day, index) => ({
                            x: colWidth * index + colWidth / 2,
                            y: PLOT_HEIGHT - ((day.value - 1) / 4) * PLOT_HEIGHT,
                            value: day.value,
                            dateKey: day.dateKey,
                          }));
                          // Only real entries anchor the line; empty days are bridged, not broken.
                          const linePoints = points.filter((p) => p.value > 0);
                          return (
                            <>
                              {linePoints.slice(0, -1).map((point, i) => {
                                const next = linePoints[i + 1];
                                const length = Math.sqrt(
                                  Math.pow(next.x - point.x, 2) + Math.pow(next.y - point.y, 2)
                                );
                                const angle =
                                  Math.atan2(next.y - point.y, next.x - point.x) * (180 / Math.PI);
                                return (
                                  <View
                                    key={`seg-${point.dateKey}`}
                                    style={[
                                      styles.lineSegment,
                                      {
                                        width: length,
                                        left: point.x,
                                        top: point.y,
                                        transform: [{ rotate: `${angle}deg` }],
                                      },
                                    ]}
                                  />
                                );
                              })}
                              {linePoints.map((point) => {
                                // A single log gets a larger dot so it reads clearly on its own.
                                const solo = linePoints.length === 1;
                                const radius = solo ? SOLO_DOT_RADIUS : DOT_RADIUS;
                                return (
                                  <View
                                    key={`dot-${point.dateKey}`}
                                    style={[
                                      styles.lineDot,
                                      solo && styles.lineDotSolo,
                                      {
                                        left: point.x - radius,
                                        top: point.y - radius,
                                        backgroundColor: visFor(point.value).point,
                                      },
                                    ]}
                                  />
                                );
                              })}
                            </>
                          );
                        })()}
                      </View>

                      {/* X-axis: weekday letter + date, thinned for the 30-day view */}
                      <View style={styles.xAxis}>
                        {moodSeries.map((day, index) => {
                          const showLabel = moodPeriod <= 14 || index % 5 === 0;
                          return (
                            <View key={day.dateKey} style={styles.xColumn}>
                              {showLabel && (
                                <>
                                  <Text style={styles.xWeekday} numberOfLines={1}>
                                    {WEEKDAY_LETTERS[day.date.getDay()]}
                                  </Text>
                                  <Text style={styles.xDate} numberOfLines={1}>
                                    {day.date.getDate()}
                                  </Text>
                                </>
                              )}
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  </View>
                </View>

                {moodEntryCount < 2 && (
                  <Text style={styles.chartHint}>
                    Log a few more days to see your trend.
                  </Text>
                )}
              </>
            )}
          </View>

          <View style={styles.recentMoods}>
            <Text style={styles.sectionTitle}>Recent moods</Text>

            {moods.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>
                  No mood entries yet. Start tracking how you feel over time.
                </Text>
              </View>
            ) : (
              moods.slice().reverse().slice(0, 10).map((mood, index) => {
                const vis = visFor(mood.moodValue);
                return (
                  <View key={`${mood.createdAt}-${index}`} style={styles.moodItem}>
                    <View style={styles.moodHeader}>
                      <View style={[styles.moodDot, { backgroundColor: vis.dot }]} />
                      <View style={styles.moodInfo}>
                        <Text style={styles.moodLabel}>{vis.label}</Text>
                        <Text style={styles.moodDate}>{formatRelative(mood.createdAt)}</Text>
                      </View>
                    </View>
                    {mood.note && (
                      <Text style={styles.moodNote}>{mood.note}</Text>
                    )}
                  </View>
                );
              })
            )}
          </View>

          {/* Minutes active — reuses the self-contained card (store + trends link) */}
          <View style={styles.trackSection}>
            <Text style={styles.sectionTitle}>Minutes active</Text>
            <MinutesWalkedCard />
          </View>

          {/* Range of motion — navigates to the ROM tracker */}
          <View style={styles.trackSection}>
            <Text style={styles.sectionTitle}>Range of motion</Text>
            <TouchableOpacity
              style={styles.romCard}
              onPress={() => router.push('/rom-log')}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={todaysROM ? "Update today's range of motion" : "Log today's range of motion"}
            >
              <View style={styles.romTextWrap}>
                {todaysROM ? (
                  <>
                    <Text style={styles.romTitle}>
                      Extension: {todaysROM.extension}° · Flexion: {todaysROM.flexion}°
                    </Text>
                    <Text style={styles.romHint}>Tap to update</Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.romTitle}>Log today’s ROM</Text>
                    <Text style={styles.romHint}>Extension and flexion</Text>
                  </>
                )}
              </View>
              <ChevronRight size={16} color={APP_COLORS.inkFaint} strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          {/* Exercise log — navigates to the exercise log screen */}
          <View style={styles.trackSection}>
            <Text style={styles.sectionTitle}>Exercise log</Text>
            <TouchableOpacity
              style={styles.romCard}
              onPress={() => router.push('/exercise-log')}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={exerciseLoggedToday ? "View exercise log, session logged today" : "Log an exercise session"}
            >
              <View style={styles.romTextWrap}>
                <Text style={styles.romTitle}>
                  {exerciseLoggedToday ? "Session logged today" : "Log a session"}
                </Text>
                <Text style={styles.romHint}>Strength, physio, movement</Text>
              </View>
              <ChevronRight size={16} color={APP_COLORS.inkFaint} strokeWidth={2.2} />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </AppBackground>
  );
}

const CARD_SHADOW = {
  shadowColor: "#102C3E",
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.12,
  shadowRadius: 18,
  elevation: 3,
} as const;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  contentContainer: {
    paddingHorizontal: 22,
    paddingBottom: 112,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontFamily: APP_FONTS.serif,
    fontSize: 32,
    lineHeight: 34,
    letterSpacing: -0.4,
    color: APP_COLORS.ink,
  },
  titleAccent: {
    fontFamily: APP_FONTS.serifItalic,
    fontStyle: "italic",
    color: "#996478",
  },
  subtitle: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 15,
    color: APP_COLORS.inkMuted,
    marginTop: 6,
  },
  entrySection: {
    marginBottom: 24,
  },

  // Today's check-in — pale-purple surface, colour dot + word, Update link.
  todayCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    backgroundColor: "#F4E9EF",
    borderWidth: 1,
    borderColor: "#E7D6DF",
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    minHeight: 68,
  },
  todayDot: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  todayInfo: {
    flex: 1,
  },
  todayCaption: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 13,
    color: "#8A6E7C",
  },
  todayLine: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 16,
    color: APP_COLORS.ink,
    marginTop: 1,
  },
  todayMood: {
    fontFamily: APP_FONTS.sansBold,
  },
  todayUpdate: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 14,
    color: "#996478",
    paddingHorizontal: 6,
    paddingVertical: 6,
  },

  // Check-in editor (expanded)
  addMoodContainer: {
    borderRadius: APP_RADIUS.card,
    overflow: "hidden",
    padding: 18,
    borderWidth: 1,
    borderColor: "#E7D6DF",
    ...CARD_SHADOW,
  },
  addMoodTitle: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 16,
    color: APP_COLORS.ink,
    marginBottom: 18,
    textAlign: "center",
  },
  noteInput: {
    backgroundColor: "rgba(255, 255, 255, 0.7)",
    borderRadius: APP_RADIUS.controlSm,
    padding: 14,
    fontFamily: APP_FONTS.sans,
    fontSize: 15,
    color: APP_COLORS.ink,
    marginTop: 18,
    marginBottom: 16,
    minHeight: 80,
  },
  addMoodButtons: {
    flexDirection: "row",
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.7)",
    borderRadius: APP_RADIUS.controlSm,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
    minHeight: MIN_TAP_TARGET,
  },
  cancelButtonText: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 15,
    color: APP_COLORS.inkMuted,
  },
  saveButton: {
    flex: 1,
    backgroundColor: APP_COLORS.teal,
    borderRadius: APP_RADIUS.controlSm,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
    minHeight: MIN_TAP_TARGET,
  },
  saveButtonText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 15,
    color: APP_COLORS.cream,
  },

  // Empty "log today" affordance
  addButton: {
    backgroundColor: APP_COLORS.paper,
    borderColor: APP_COLORS.hairline,
    borderWidth: 1,
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 68,
    ...CARD_SHADOW,
  },
  addButtonLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
  },
  addButtonDot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#E7D6DF",
    backgroundColor: "rgba(153,100,120,0.08)",
  },
  addButtonTitle: {
    fontFamily: APP_FONTS.sansSemiBold,
    color: APP_COLORS.ink,
    fontSize: 15,
  },
  addButtonCta: {
    fontFamily: APP_FONTS.sansBold,
    color: "#996478",
    fontSize: 14,
  },

  // Sections
  moodOverTime: {
    marginBottom: 24,
  },
  recentMoods: {
    marginBottom: 8,
  },
  moodSectionHeader: {
    marginBottom: 16,
  },
  // Tightens the gap between the mood section title and its subtitle, while
  // keeping the shared sectionTitle text style.
  sectionTitleTight: {
    marginBottom: 2,
  },
  trackSection: {
    marginBottom: 24,
  },
  // Soft placeholder card — mirrors the existing on-page card surface (paper,
  // hairline, card radius, subtle shadow) used by the mood cards above.
  placeholderCard: {
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: APP_RADIUS.card,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: "center",
    ...CARD_SHADOW,
  },
  placeholderText: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 14,
    color: APP_COLORS.inkMuted,
    textAlign: "center",
  },
  // Navigable ROM card — white settings-row surface with a chevron.
  romCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: APP_RADIUS.card,
    paddingVertical: 16,
    paddingHorizontal: 16,
    minHeight: 64,
    ...CARD_SHADOW,
  },
  romTextWrap: {
    flex: 1,
  },
  romTitle: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 15,
    color: APP_COLORS.ink,
  },
  romHint: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 12.5,
    color: APP_COLORS.inkMuted,
    marginTop: 2,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 16,
    color: APP_COLORS.ink,
    marginBottom: 11,
  },

  // Period toggle pills
  periodSelector: {
    flexDirection: "row",
    gap: 6,
  },
  periodButton: {
    backgroundColor: "rgba(255, 255, 255, 0.6)",
    borderRadius: APP_RADIUS.pill,
    paddingVertical: 5,
    paddingHorizontal: 11,
    minHeight: 26,
    justifyContent: "center",
  },
  periodButtonSelected: {
    backgroundColor: APP_COLORS.ink,
  },
  periodButtonText: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 11,
    color: APP_COLORS.inkMuted,
  },
  periodButtonTextSelected: {
    fontFamily: APP_FONTS.sansBold,
    color: APP_COLORS.cream,
  },

  // Chart
  chartEmptyState: {
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: APP_RADIUS.card,
    padding: 24,
    alignItems: "center",
  },
  chartEmptyText: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 15,
    color: APP_COLORS.inkMuted,
    textAlign: "center",
  },
  chartCard: {
    backgroundColor: APP_COLORS.paper,
    borderRadius: APP_RADIUS.card,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    paddingVertical: 16,
    paddingHorizontal: 14,
    flexDirection: "row",
    ...CARD_SHADOW,
  },
  chartRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  yAxis: {
    height: PLOT_HEIGHT,
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingVertical: 8,
    width: 36,
  },
  yAxisText: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 10.5,
    color: APP_COLORS.inkFaint,
    textAlign: "right",
  },
  plotColumn: {
    flex: 1,
  },
  linePlot: {
    height: PLOT_HEIGHT,
    position: "relative",
  },
  baseline: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 8,
    height: 1.5,
    backgroundColor: "#EDE4D8",
  },
  lineSegment: {
    position: "absolute",
    height: LINE_STROKE,
    borderRadius: LINE_STROKE / 2,
    backgroundColor: "#0F7A6B",
    transformOrigin: "0 50%",
  },
  lineDot: {
    position: "absolute",
    width: DOT_RADIUS * 2,
    height: DOT_RADIUS * 2,
    borderRadius: DOT_RADIUS,
    borderWidth: 1.5,
    borderColor: APP_COLORS.paper,
  },
  lineDotSolo: {
    width: SOLO_DOT_RADIUS * 2,
    height: SOLO_DOT_RADIUS * 2,
    borderRadius: SOLO_DOT_RADIUS,
  },
  chartHint: {
    marginTop: 12,
    fontFamily: APP_FONTS.serifItalic,
    fontStyle: "italic",
    fontSize: 13,
    color: APP_COLORS.inkFaint,
    textAlign: "center",
  },
  xAxis: {
    flexDirection: "row",
    marginTop: 6,
  },
  xColumn: {
    flex: 1,
    alignItems: "center",
  },
  xWeekday: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 10,
    color: APP_COLORS.inkSecondary,
  },
  xDate: {
    fontFamily: APP_FONTS.sans,
    fontSize: 10,
    color: APP_COLORS.inkFaint,
  },

  // Recent moods rows
  emptyState: {
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
  },
  emptyStateText: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 15,
    color: APP_COLORS.inkMuted,
    textAlign: "center",
    lineHeight: 22,
  },
  moodItem: {
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 15,
    marginBottom: 10,
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  moodHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  moodDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  moodInfo: {
    flex: 1,
  },
  moodLabel: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 15,
    color: APP_COLORS.ink,
  },
  moodDate: {
    fontFamily: APP_FONTS.sans,
    fontSize: 12.5,
    color: APP_COLORS.inkFaint,
    marginTop: 1,
  },
  moodNote: {
    fontFamily: APP_FONTS.serifItalic,
    fontStyle: "italic",
    fontSize: 13.5,
    color: "#6E5A4A",
    marginTop: 9,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: "#EDE4D8",
    lineHeight: 19,
  },
});
