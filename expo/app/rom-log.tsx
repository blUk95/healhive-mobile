import { useMemo, useState } from "react";
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, TextInput } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft } from "lucide-react-native";

import { useStore } from "@/store";
import { APP_COLORS, APP_FONTS, APP_RADIUS } from "@/constants/appTheme";
import { getHitSlop, MIN_TAP_TARGET } from "@/src/ui/layout";
import { AppBackground } from "@/components/app/AppBackground";
import { selectTodaysROM, selectROMSeries, type ROMSeriesDay } from "@/store/slices/romSlice";
import { getLocalDateKey } from "@/utils/date";
import type { ROMEntry } from "@/types";

const PERIOD_OPTIONS = [
  { value: 7, label: "7 days" },
  { value: 14, label: "14 days" },
  { value: 30, label: "30 days" },
];

const PLOT_HEIGHT = 160;
const LINE_STROKE = 2.6;
const DOT_RADIUS = 3.5;
const SOLO_DOT_RADIUS = 5; // a lone entry gets a larger dot so one log reads clearly
const FLEXION_CEILING_FALLBACK = 140; // defensive axis ceiling if a max is ever 0
const WEEKDAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

/** "Today" / "Yesterday" for the two most recent days, else DD/MM/YYYY. */
function formatHistoryDate(entry: ROMEntry): string {
  const date = new Date(entry.createdAt);
  if (Number.isNaN(date.getTime())) return "";
  const key = entry.localDateKey ?? getLocalDateKey(date);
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
 * Hand-rolled line chart (segment = length via Math.sqrt + angle via Math.atan2,
 * each a rotated View). Mirrors the mood-tab chart. Plots a single metric of the
 * ROM series; degrees map linearly with 0 at the bottom and `max` at the top.
 * Real entries (value > 0) anchor the line and get dots; missing days are bridged.
 */
function RomLineChart({
  days,
  metric,
  max,
  color,
  period,
}: {
  days: ROMSeriesDay[];
  metric: "extension" | "flexion";
  max: number;
  color: string;
  period: number;
}) {
  const [plotWidth, setPlotWidth] = useState<number | null>(null);

  const hasData = days.some((d) => d[metric] > 0);
  if (!hasData) {
    return (
      <View style={styles.chartEmptyState}>
        <Text style={styles.emptyText}>Log a few days to see your trend.</Text>
      </View>
    );
  }

  const ceiling = max > 0 ? max : FLEXION_CEILING_FALLBACK;

  return (
    <View style={styles.chartRow}>
      <View style={styles.yAxis}>
        <Text style={styles.yAxisText}>{ceiling}</Text>
        <Text style={styles.yAxisText}>{Math.round(ceiling / 2)}</Text>
        <Text style={styles.yAxisText}>0</Text>
      </View>

      <View style={styles.plotColumn}>
        <View
          style={styles.linePlot}
          onLayout={(e) => setPlotWidth(e.nativeEvent.layout.width)}
        >
          <View style={styles.baseline} />

          {plotWidth !== null && (() => {
            const colWidth = plotWidth / days.length;
            const points = days.map((day, index) => ({
              x: colWidth * index + colWidth / 2,
              y: PLOT_HEIGHT - (day[metric] / ceiling) * PLOT_HEIGHT,
              value: day[metric],
              dateKey: day.dateKey,
            }));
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
                          backgroundColor: color,
                          transform: [{ rotate: `${angle}deg` }],
                        },
                      ]}
                    />
                  );
                })}
                {linePoints.map((point) => {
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
                          backgroundColor: color,
                        },
                      ]}
                    />
                  );
                })}
              </>
            );
          })()}
        </View>

        <View style={styles.xAxis}>
          {days.map((day, index) => {
            const showLabel = period <= 14 || index % 5 === 0;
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
  );
}

export default function ROMLogScreen() {
  const router = useRouter();
  const romEntries = useStore((s) => s.romEntries);
  const addOrUpdateTodaysROM = useStore((s) => s.addOrUpdateTodaysROM);
  const todaysROM = useStore(selectTodaysROM);

  const [period, setPeriod] = useState(7);
  const [isEditing, setIsEditing] = useState(false);
  const [extensionInput, setExtensionInput] = useState("");
  const [flexionInput, setFlexionInput] = useState("");

  const { days, maxExtension, maxFlexion } = useMemo(
    () => selectROMSeries(period)({ romEntries }),
    [romEntries, period]
  );

  const showEdit = !todaysROM || isEditing;

  // Save is allowed as long as the user has typed into at least one field.
  const canSave = extensionInput.trim() !== "" || flexionInput.trim() !== "";

  // Logged history: real entries only (not all-zero), newest first, last 30.
  const history = useMemo(
    () =>
      romEntries
        .filter((e) => e.extension !== 0 || e.flexion !== 0)
        .slice()
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 30),
    [romEntries]
  );

  const handleStartEdit = () => {
    setExtensionInput(todaysROM ? String(todaysROM.extension) : "");
    setFlexionInput(todaysROM ? String(todaysROM.flexion) : "");
    setIsEditing(true);
  };

  const handleSave = () => {
    const extRaw = extensionInput.trim();
    const flexRaw = flexionInput.trim();
    // Require at least one field. A blank field keeps the existing value when
    // editing, else defaults to 0. Any entered value must be a non-negative int
    // (0 is valid — e.g. full extension).
    if (extRaw === "" && flexRaw === "") return;

    let extension = todaysROM ? todaysROM.extension : 0;
    if (extRaw !== "") {
      const parsed = parseInt(extRaw, 10);
      if (Number.isNaN(parsed) || parsed < 0) return;
      extension = parsed;
    }

    let flexion = todaysROM ? todaysROM.flexion : 0;
    if (flexRaw !== "") {
      const parsed = parseInt(flexRaw, 10);
      if (Number.isNaN(parsed) || parsed < 0) return;
      flexion = parsed;
    }

    addOrUpdateTodaysROM(extension, flexion);
    setExtensionInput("");
    setFlexionInput("");
    setIsEditing(false);
  };

  return (
    <AppBackground glowColor={APP_COLORS.tealDeep} glowOpacity={0.12} glow={{ cx: 240, cy: 130, rx: 240, ry: 150 }}>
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
          <Text style={styles.headerTitle}>Range of motion</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Log today */}
          <View style={styles.logCard}>
            {showEdit ? (
              <>
                <Text style={styles.logCardTitle}>Log today’s range of motion</Text>
                <View style={styles.inputRow}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Extension (°)</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. 5"
                      placeholderTextColor={APP_COLORS.inkFaint}
                      keyboardType="number-pad"
                      value={extensionInput}
                      onChangeText={(t) => setExtensionInput(t.replace(/[^0-9]/g, ""))}
                      maxLength={3}
                      returnKeyType="done"
                      accessibilityLabel="Extension in degrees"
                    />
                  </View>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Flexion (°)</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. 90"
                      placeholderTextColor={APP_COLORS.inkFaint}
                      keyboardType="number-pad"
                      value={flexionInput}
                      onChangeText={(t) => setFlexionInput(t.replace(/[^0-9]/g, ""))}
                      maxLength={3}
                      returnKeyType="done"
                      accessibilityLabel="Flexion in degrees"
                    />
                  </View>
                </View>
                <TouchableOpacity
                  style={[styles.saveButton, !canSave && styles.saveButtonDisabled]}
                  onPress={handleSave}
                  disabled={!canSave}
                  hitSlop={getHitSlop()}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !canSave }}
                  accessibilityLabel="Save range of motion"
                >
                  <Text style={styles.saveButtonText}>Save</Text>
                </TouchableOpacity>
              </>
            ) : (
              <View style={styles.restingRow}>
                <View style={styles.restingTextWrap}>
                  <Text style={styles.restingEyebrow}>Today</Text>
                  <Text style={styles.restingValue}>
                    Extension: {todaysROM!.extension}° · Flexion: {todaysROM!.flexion}°
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={handleStartEdit}
                  hitSlop={getHitSlop()}
                  accessibilityRole="button"
                  accessibilityLabel="Update today's range of motion"
                >
                  <Text style={styles.updateLink}>Update</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Period selector */}
          <View style={styles.periodSelector}>
            {PERIOD_OPTIONS.map((option) => {
              const isSelected = period === option.value;
              return (
                <TouchableOpacity
                  key={option.value}
                  style={[styles.periodButton, isSelected && styles.periodButtonSelected]}
                  onPress={() => setPeriod(option.value)}
                  accessibilityRole="button"
                  accessibilityLabel={`Show ${option.label}`}
                >
                  <Text style={[styles.periodButtonText, isSelected && styles.periodButtonTextSelected]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Extension chart */}
          <View style={styles.chartSection}>
            <View style={styles.chartHeader}>
              <Text style={styles.chartTitle}>Extension</Text>
              <Text style={styles.chartNote}>(lower is better)</Text>
            </View>
            <View style={styles.chartCard}>
              <RomLineChart
                days={days}
                metric="extension"
                max={maxExtension}
                color={APP_COLORS.tealDeep}
                period={period}
              />
            </View>
          </View>

          {/* Flexion chart */}
          <View style={styles.chartSection}>
            <View style={styles.chartHeader}>
              <Text style={styles.chartTitle}>Flexion</Text>
              <Text style={styles.chartNote}>(higher is better)</Text>
            </View>
            <View style={styles.chartCard}>
              <RomLineChart
                days={days}
                metric="flexion"
                max={maxFlexion}
                color={APP_COLORS.terracotta}
                period={period}
              />
            </View>
          </View>

          {/* History — last 30 logged entries, newest first */}
          <View style={styles.historySection}>
            <View style={styles.chartHeader}>
              <Text style={styles.chartTitle}>History</Text>
            </View>
            <View style={styles.historyCard}>
              {history.length === 0 ? (
                <Text style={styles.historyEmpty}>No entries yet</Text>
              ) : (
                <>
                  <View style={styles.historyHeaderRow}>
                    <Text style={[styles.historyHeaderText, styles.historyDateCol]}>Date</Text>
                    <Text style={[styles.historyHeaderText, styles.historyValCol]}>Ext.</Text>
                    <Text style={[styles.historyHeaderText, styles.historyValCol]}>Flex.</Text>
                  </View>
                  {history.map((entry, index) => (
                    <View
                      key={entry.id}
                      style={[
                        styles.historyRow,
                        index === history.length - 1 && styles.historyRowLast,
                      ]}
                    >
                      <Text style={[styles.historyDate, styles.historyDateCol]}>
                        {formatHistoryDate(entry)}
                      </Text>
                      <Text style={[styles.historyValue, styles.historyValCol]}>
                        {entry.extension}°
                      </Text>
                      <Text style={[styles.historyValue, styles.historyValCol]}>
                        {entry.flexion}°
                      </Text>
                    </View>
                  ))}
                </>
              )}
            </View>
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

  // Log today card
  logCard: {
    backgroundColor: APP_COLORS.white,
    borderRadius: APP_RADIUS.card,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    padding: 18,
    marginBottom: 16,
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 3,
  },
  logCardTitle: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 15,
    color: APP_COLORS.ink,
    marginBottom: 14,
  },
  inputRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  inputGroup: {
    flex: 1,
  },
  inputLabel: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 12.5,
    color: APP_COLORS.inkMuted,
    marginBottom: 6,
  },
  input: {
    backgroundColor: APP_COLORS.creamWarm,
    borderRadius: APP_RADIUS.controlSm,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: APP_FONTS.sansBold,
    fontSize: 20,
    color: APP_COLORS.ink,
  },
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
  saveButtonDisabled: {
    opacity: 0.5,
  },
  restingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  restingTextWrap: {
    flex: 1,
  },
  restingEyebrow: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 12.5,
    color: APP_COLORS.inkMuted,
    marginBottom: 3,
  },
  restingValue: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 16,
    color: APP_COLORS.ink,
  },
  updateLink: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 14,
    color: APP_COLORS.tealDeep,
    paddingHorizontal: 6,
    paddingVertical: 6,
  },

  // Period selector
  periodSelector: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: APP_RADIUS.controlSm,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    backgroundColor: APP_COLORS.paper,
    alignItems: "center",
  },
  periodButtonSelected: {
    backgroundColor: APP_COLORS.ink,
    borderColor: APP_COLORS.ink,
  },
  periodButtonText: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 13,
    color: APP_COLORS.inkMuted,
  },
  periodButtonTextSelected: {
    fontFamily: APP_FONTS.sansBold,
    color: APP_COLORS.cream,
  },

  // Chart section
  chartSection: {
    marginBottom: 18,
  },
  chartHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
    marginBottom: 10,
  },
  chartTitle: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 16,
    color: APP_COLORS.ink,
  },
  chartNote: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 12.5,
    color: APP_COLORS.inkFaint,
  },
  chartCard: {
    backgroundColor: APP_COLORS.paper,
    borderRadius: APP_RADIUS.card,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    paddingVertical: 16,
    paddingHorizontal: 14,
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 2,
  },
  chartRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  yAxis: {
    height: PLOT_HEIGHT,
    justifyContent: "space-between",
    alignItems: "flex-end",
    width: 28,
  },
  yAxisText: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 10.5,
    color: APP_COLORS.inkFaint,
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
    bottom: 0,
    height: 1.5,
    backgroundColor: "#EDE4D8",
  },
  lineSegment: {
    position: "absolute",
    height: LINE_STROKE,
    borderRadius: LINE_STROKE / 2,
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
  chartEmptyState: {
    paddingVertical: 40,
    alignItems: "center",
  },
  emptyText: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 15,
    color: APP_COLORS.inkMuted,
    textAlign: "center",
  },

  // History table
  historySection: {
    marginBottom: 8,
  },
  historyCard: {
    backgroundColor: APP_COLORS.white,
    borderRadius: APP_RADIUS.card,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    paddingHorizontal: 16,
    paddingVertical: 6,
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 2,
  },
  historyHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: APP_COLORS.hairline,
  },
  historyHeaderText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    color: APP_COLORS.inkMuted,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: APP_COLORS.hairline,
  },
  historyRowLast: {
    borderBottomWidth: 0,
  },
  historyDateCol: {
    flex: 2,
  },
  historyValCol: {
    flex: 1,
    textAlign: "right",
  },
  historyDate: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 13.5,
    color: APP_COLORS.ink,
  },
  historyValue: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 14,
    color: APP_COLORS.ink,
  },
  historyEmpty: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 14,
    color: APP_COLORS.inkMuted,
    textAlign: "center",
    paddingVertical: 24,
  },
});
