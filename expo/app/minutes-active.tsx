import { useMemo, useState } from "react";
import { StyleSheet, Text, View, ScrollView, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { ArrowLeft, Footprints } from "lucide-react-native";

import { useStore } from "@/store";
import { APP_COLORS, APP_FONTS, APP_RADIUS } from "@/constants/appTheme";
import { getHitSlop, MIN_TAP_TARGET } from "@/src/ui/layout";
import { AppBackground } from "@/components/app/AppBackground";
import { selectWalkSeries } from "@/store/slices/walkSlice";

const PERIOD_OPTIONS = [
  { value: 7, label: "7 days" },
  { value: 14, label: "14 days" },
  { value: 30, label: "30 days" },
];

const PLOT_HEIGHT = 160;

const WEEKDAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

export default function MinutesActiveScreen() {
  const router = useRouter();
  const walks = useStore((s) => s.walks);
  const [period, setPeriod] = useState(7);

  const { days, maxMinutes } = useMemo(
    () => selectWalkSeries(period)({ walks }),
    [walks, period]
  );

  // "This week" is always the last 7 days regardless of the selected period.
  const weekTotal = useMemo(
    () => selectWalkSeries(7)({ walks }).days.reduce((sum, d) => sum + d.minutes, 0),
    [walks]
  );

  // The single highest-movement day deepens to coral; ties take the first.
  const maxIndex = useMemo(
    () => (maxMinutes > 0 ? days.findIndex((d) => d.minutes === maxMinutes) : -1),
    [days, maxMinutes]
  );

  const rangeLabel = useMemo(() => {
    if (days.length === 0) return "";
    const fmt = (d: Date) =>
      d.toLocaleDateString([], { month: "short", day: "numeric" });
    return `${fmt(days[0].date)} – ${fmt(days[days.length - 1].date)}`;
  }, [days]);

  return (
    <AppBackground glowColor="#F4A261" glowOpacity={0.16} glow={{ cx: 240, cy: 130, rx: 240, ry: 150 }}>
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
          <Text style={styles.headerTitle}>Minutes active</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
          {/* This week summary */}
          <LinearGradient
            colors={["#FDEBD2", "#F9D9B0"]}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={styles.summaryCard}
          >
            <View style={styles.summaryRow}>
              <View style={styles.summaryIcon}>
                <Footprints size={17} color={APP_COLORS.orangeIcon} strokeWidth={2} />
              </View>
              <Text style={styles.summaryEyebrow}>This week</Text>
            </View>
            <Text style={styles.summaryValueRow}>
              <Text style={styles.summaryValue}>{weekTotal}</Text>
              <Text style={styles.summaryUnit}> minutes walked</Text>
            </Text>
          </LinearGradient>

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
                  <Text
                    style={[styles.periodButtonText, isSelected && styles.periodButtonTextSelected]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Bar chart */}
          <View style={styles.chartCard}>
            {maxMinutes === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No minutes logged yet</Text>
              </View>
            ) : (
              <>
                <View style={styles.chartRow}>
                  <View style={styles.yAxis}>
                    <Text style={styles.yAxisText}>{maxMinutes}</Text>
                    <Text style={styles.yAxisText}>{Math.round(maxMinutes / 2)}</Text>
                    <Text style={styles.yAxisText}>0</Text>
                  </View>

                  <View style={styles.plotColumn}>
                    <View style={styles.plot}>
                      {days.map((day, index) => {
                        const isMax = index === maxIndex;
                        const barHeight =
                          day.minutes > 0
                            ? Math.max((day.minutes / maxMinutes) * PLOT_HEIGHT, 6)
                            : 0;
                        return (
                          <View key={day.dateKey} style={styles.column}>
                            <View style={styles.barArea}>
                              {day.minutes > 0 ? (
                                <LinearGradient
                                  colors={isMax ? ["#E07A5F", "#F4A261"] : ["#F4A261", "#F9B271"]}
                                  start={{ x: 0.5, y: 0 }}
                                  end={{ x: 0.5, y: 1 }}
                                  style={[styles.bar, { height: barHeight }]}
                                />
                              ) : (
                                <View style={styles.barEmpty} />
                              )}
                            </View>
                          </View>
                        );
                      })}
                    </View>

                    <View style={styles.xAxis}>
                      {days.map((day, index) => {
                        const showLabel = period <= 14 || index % 5 === 0;
                        return (
                          <View key={day.dateKey} style={styles.column}>
                            {showLabel && (
                              <>
                                <Text style={styles.barWeekday} numberOfLines={1}>
                                  {WEEKDAY_LETTERS[day.date.getDay()]}
                                </Text>
                                <Text style={styles.barLabel} numberOfLines={1}>
                                  {day.date.getDate()}
                                </Text>
                              </>
                            )}
                          </View>
                        );
                      })}
                    </View>

                    <Text style={styles.rangeText}>{rangeLabel}</Text>
                  </View>
                </View>
              </>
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

  // This week summary
  summaryCard: {
    borderRadius: APP_RADIUS.card,
    padding: 18,
    marginBottom: 16,
    shadowColor: "#C47828",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 3,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  summaryIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  summaryEyebrow: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 12.5,
    color: "#B5732A",
  },
  summaryValueRow: {
    marginTop: 10,
  },
  summaryValue: {
    fontFamily: APP_FONTS.serif,
    fontSize: 34,
    color: APP_COLORS.ink,
  },
  summaryUnit: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 15,
    color: APP_COLORS.inkMuted,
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

  // Chart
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
    width: 24,
  },
  yAxisText: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 10.5,
    color: APP_COLORS.inkFaint,
  },
  plotColumn: {
    flex: 1,
  },
  plot: {
    height: PLOT_HEIGHT,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 7,
    borderBottomWidth: 1.5,
    borderBottomColor: "#EDE4D8",
  },
  column: {
    flex: 1,
    alignItems: "center",
  },
  barArea: {
    height: PLOT_HEIGHT,
    justifyContent: "flex-end",
    alignSelf: "stretch",
    alignItems: "center",
  },
  bar: {
    width: "64%",
    minWidth: 6,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  barEmpty: {
    width: "64%",
    minWidth: 6,
    height: 4,
    borderRadius: 3,
    backgroundColor: "#E5D9CC",
  },
  xAxis: {
    flexDirection: "row",
    marginTop: 6,
  },
  barWeekday: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 10,
    color: APP_COLORS.inkSecondary,
  },
  barLabel: {
    fontFamily: APP_FONTS.sans,
    fontSize: 10,
    color: APP_COLORS.inkFaint,
  },
  rangeText: {
    marginTop: 12,
    fontFamily: APP_FONTS.serifItalic,
    fontStyle: "italic",
    fontSize: 13,
    color: APP_COLORS.inkFaint,
    textAlign: "center",
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: "center",
  },
  emptyText: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 15,
    color: APP_COLORS.inkMuted,
    textAlign: "center",
  },
});
