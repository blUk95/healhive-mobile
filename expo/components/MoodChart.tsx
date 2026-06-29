import React from "react";
import { StyleSheet, View, Platform, Text, TouchableOpacity } from "react-native";
import { COLORS } from "@/constants/colors";
import { Mood } from "@/types";
import { MoodOption } from "@/types";
import { getChartLabels, getLocalDateKey } from "@/utils/date";
import { useResponsive } from "@/utils/responsive";
import { getMoodLocalDateKey } from "@/store/slices/moodsSlice";

interface MoodChartProps {
  moods: Mood[];
  selectedPeriod: number;
  onPeriodChange: (period: number) => void;
}

const MOOD_OPTIONS: MoodOption[] = [
  { value: 1, emoji: "", label: "Very Low" },
  { value: 2, emoji: "", label: "Low" },
  { value: 3, emoji: "", label: "Okay" },
  { value: 4, emoji: "", label: "Good" },
  { value: 5, emoji: "", label: "Great" }
];

const PERIOD_OPTIONS = [
  { value: 7, label: "7 Days" },
  { value: 14, label: "14 Days" },
  { value: 30, label: "Last 30 Days" }
];

export const MoodChart: React.FC<MoodChartProps> = ({ moods, selectedPeriod, onPeriodChange }) => {
  const { width: windowWidth } = useResponsive();
  const [plotWidth, setPlotWidth] = React.useState<number | null>(null);

  if (Platform.OS === "web") {
    return (
      <View style={styles.container}>
        <View style={styles.periodSelector}>
          {PERIOD_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.periodButton,
                selectedPeriod === option.value && styles.selectedPeriodButton
              ]}
              onPress={() => onPeriodChange(option.value)}
            >
              <Text style={[
                styles.periodButtonText,
                selectedPeriod === option.value && styles.selectedPeriodButtonText
              ]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.chartWrapper}>
          <View style={styles.yAxisLabels}>
            {MOOD_OPTIONS.slice().reverse().map((mood) => (
              <View key={mood.value} style={styles.yAxisLabel}>
                <Text style={styles.yAxisText}>{mood.label}</Text>
              </View>
            ))}
          </View>
          <View style={styles.webFallback}>
            <Text style={styles.webFallbackText}>
              Chart visualization is not available on web
            </Text>
          </View>
        </View>
      </View>
    );
  }

  // Width of the drawable plot area (measured from layout once available)
  const chartWidth = Math.max(0, (plotWidth ?? (windowWidth - 160)));

  // Collapse to one mood per local day (last write wins) so legacy duplicate entries
  // don't double-count. The slice gates one-per-day at submission going forward.
  const latestMoodsByDate = new Map<string, Mood>();
  moods.forEach((mood) => {
    const dateKey = getMoodLocalDateKey(mood);
    if (dateKey) latestMoodsByDate.set(dateKey, mood);
  });

  // Smart data aggregation based on period
  let chartData: number[] = [];
  let chartLabels: (string | { day: string; month: string } | { week: string; dates: string })[] = [];
  let periodDays: Date[] = [];

  if (selectedPeriod === 7 || selectedPeriod === 14) {
    // Show last N days from today
    periodDays = Array.from({ length: selectedPeriod }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (selectedPeriod - 1 - i));
      return date;
    });

    chartData = periodDays.map(date => {
      const dayMood = latestMoodsByDate.get(getLocalDateKey(date));
      return dayMood?.moodValue ?? 0;
    });

    chartLabels = getChartLabels(periodDays, selectedPeriod);
  }

  if (selectedPeriod === 30) {
    // Show last 30 days from today, grouped by weeks
    periodDays = Array.from({ length: 30 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (29 - i));
      return date;
    });

    // Group into weeks, ensuring we cover all 30 days
    const weekSize = 7;
    const totalWeeks = Math.ceil(periodDays.length / weekSize);
    
    for (let i = 0; i < totalWeeks; i++) {
      const weekStart = i * weekSize;
      const weekEnd = Math.min(weekStart + weekSize, periodDays.length);
      const weekDays = periodDays.slice(weekStart, weekEnd);

      const moodsInWeek = weekDays
        .map((d) => latestMoodsByDate.get(getLocalDateKey(d)))
        .filter((mood): mood is Mood => Boolean(mood));

      const avg = moodsInWeek.length > 0
        ? moodsInWeek.reduce((sum, mood) => sum + mood.moodValue, 0) / moodsInWeek.length
        : 0;

      chartData.push(avg);
    }

    // Generate weekly labels
    chartLabels = getChartLabels(periodDays, selectedPeriod);
  }

  // Calculate label width responsively based on available plot width
  const baseDivisor = selectedPeriod === 7 ? 7 : selectedPeriod === 14 ? 14 : selectedPeriod === 30 ? Math.ceil(30 / 7) : Math.max(1, chartData.length);
  const labelWidth = chartWidth / baseDivisor;

  // If no data, show empty state
  if (chartData.every(value => value === 0)) {
    return (
      <View style={styles.container}>
        <View style={styles.periodSelector}>
          {PERIOD_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.periodButton,
                selectedPeriod === option.value && styles.selectedPeriodButton
              ]}
              onPress={() => onPeriodChange(option.value)}
            >
              <Text style={[
                styles.periodButtonText,
                selectedPeriod === option.value && styles.selectedPeriodButtonText
              ]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.chartWrapper}>
          <View style={styles.yAxisLabels}>
            {MOOD_OPTIONS.slice().reverse().map((mood) => (
              <View key={mood.value} style={styles.yAxisLabel}>
                <Text style={styles.yAxisText}>{mood.label}</Text>
              </View>
            ))}
          </View>
          <View style={styles.emptyChart}>
            <Text style={styles.emptyChartText}>
              Start tracking your mood to see trends here
            </Text>
          </View>
        </View>
      </View>
    );
  }

  // Line chart component for 14-day view
  const renderLineChart = () => {
    const chartHeight = 200;
    const points = chartData.map((value, index) => {
      const x = (labelWidth * index) + (labelWidth / 2);
      // Fix alignment: map mood values 1-5 to chart positions 0-200
      // Value 1 (very low) should be at bottom (200), value 5 (great) should be at top (0)
      // For value 1 (very low): y = 200 - ((1-1)/4) * 200 = 200 - 0 = 200 (bottom)
      // For value 5 (great): y = 200 - ((5-1)/4) * 200 = 200 - 200 = 0 (top)
      const y = value > 0 ? chartHeight - ((value - 1) / 4) * chartHeight : chartHeight;
      return { x, y, value };
    }).filter(point => point.value > 0);

    return (
      <View style={styles.lineChartContainer}>
        {/* Grid lines */}
        <View style={styles.gridContainer}>
          {[5, 4, 3, 2, 1].map((level) => (
            <View key={level} style={styles.gridLine} />
          ))}
        </View>

        {/* Line path */}
        {points.length > 1 && (
          <View style={styles.lineContainer}>
            {points.slice(0, -1).map((point, index) => {
              const nextPoint = points[index + 1];
              const lineWidth = Math.sqrt(
                Math.pow(nextPoint.x - point.x, 2) + Math.pow(nextPoint.y - point.y, 2)
              );
              const angle = Math.atan2(nextPoint.y - point.y, nextPoint.x - point.x) * (180 / Math.PI);

              return (
                <View
                  key={index}
                  style={[
                    styles.lineSegment,
                    {
                      width: lineWidth,
                      left: point.x,
                      top: point.y,
                      transform: [{ rotate: `${angle}deg` }],
                    }
                  ]}
                />
              );
            })}
          </View>
        )}

        {/* Data points */}
        <View style={styles.dataPointsContainer}>
          {points.map((point, index) => (
            <View
              key={index}
              style={[
                styles.lineDataPoint,
                {
                  left: point.x - 4,
                  top: point.y - 4,
                }
              ]}
            />
          ))}
        </View>
      </View>
    );
  };

  // Bar chart component for 7-day and 30-day views
  const renderBarChart = () => {
    return (
      <View style={styles.barChartContainer}>
        {/* Grid lines */}
        <View style={styles.gridContainer}>
          {[5, 4, 3, 2, 1].map((level) => (
            <View key={level} style={styles.gridLine} />
          ))}
        </View>

        {/* Data visualization */}
        <View style={styles.dataContainer}>
          {chartData.map((value, index) => {
            // Fix alignment: map mood values 1-5 to chart heights 0-200
            // For value 1 (very low): height = ((1-1)/4) * 200 = 0 (minimum bar)
            // For value 5 (great): height = ((5-1)/4) * 200 = 200 (full height)
            const height = value > 0 ? Math.max(((value - 1) / 4) * 200, 8) : 0;

            return (
              <View
                key={index}
                style={[
                  styles.dataPoint,
                  {
                    width: labelWidth,
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    ...(selectedPeriod === 30 && { marginLeft: 1 }) // Center bars over week labels
                  }
                ]}
              >
                {value > 0 && (
                  <View style={styles.dataPointContainer}>
                    <View
                      style={[
                        styles.dataBar,
                        {
                          height: Math.max(height, 8),
                          backgroundColor: "rgba(139, 115, 85, 0.65)"
                        }
                      ]}
                    />
                    <View style={[styles.dataDot, { bottom: height - 4 }]} />
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.periodSelector}>
        {PERIOD_OPTIONS.map((option) => (
          <TouchableOpacity
            key={option.value}
            style={[
              styles.periodButton,
              selectedPeriod === option.value && styles.selectedPeriodButton
            ]}
            onPress={() => onPeriodChange(option.value)}
          >
            <Text style={[
              styles.periodButtonText,
              selectedPeriod === option.value && styles.selectedPeriodButtonText
            ]}>
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.chartWrapper}>
        {/* Custom Y-axis labels */}
        <View style={styles.yAxisLabels}>
          {MOOD_OPTIONS.slice().reverse().map((mood) => (
            <View key={mood.value} style={styles.yAxisLabel}>
              <Text style={styles.yAxisText}>{mood.label}</Text>
            </View>
          ))}
        </View>

        {/* Chart Content */}
        <View style={styles.chartContent}>
          <View
            style={styles.customChart}
            onLayout={(e) => setPlotWidth(e.nativeEvent.layout.width)}
          >
            {/* Render different chart types based on period */}
            {selectedPeriod === 14 ? renderLineChart() : renderBarChart()}

            {/* X-axis labels */}
            <View style={styles.xAxisLabels}>
              {chartLabels.map((label, index) => {
                return (
                  <View
                    key={index}
                    style={[
                      styles.xAxisLabelContainer,
                      {
                        width: labelWidth,
                        alignItems: 'center',
                        justifyContent: 'center'
                      }
                    ]}
                  >
                    {label && label !== '' && (
                      <View style={[
                        styles.labelContent,
                        selectedPeriod === 30 && { marginLeft: 0} // Move 30-day labels right
                      ]}>
                        {typeof label === 'object' && 'day' in label ? (
                          <View style={styles.stackedLabel}>
                            <Text style={styles.dayLabel}>{label.day}</Text>
                            <Text style={styles.monthLabel}>{label.month}</Text>
                          </View>
                        ) : typeof label === 'object' && 'week' in label ? (
                          <View style={styles.stackedLabel}>
                            <Text style={styles.weekLabel}>{label.week}</Text>
                            <Text style={styles.weekDateLabel}>{label.dates}</Text>
                          </View>
                        ) : (
                          <Text style={selectedPeriod === 30 ? styles.weekLabel : styles.weekdayLabel}>
                            {typeof label === "string" ? selectedPeriod === 14 ? (
                              <View style={{ alignItems: "center" }}>
                                {label.split("").map((char, i) => (
                                  <Text key={i} style={styles.verticalChar}>
                                    {char}
                                  </Text>
                                ))}
                              </View>
                            ) : label : (
                              <Text style={styles.weekdayLabel}>
                                {""}
                              </Text>
                            )}
                          </Text>
                        )}
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
          {selectedPeriod === 14 && <View style={{ flexDirection: 'row', alignItems: 'center'}}>
              <View style={{ flex: 1}}>
                <Text style={styles.verticalChar}>Prior Week</Text>
                </View>
                <View style={{ flex: 1}}>
                <Text style={styles.verticalChar}>This Week</Text>
                </View>
          </View>}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
  },
  periodSelector: {
    flexDirection: "row",
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
    gap: 4,
  },
  periodButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    minWidth: 70,
    alignItems: "center",
  },
  selectedPeriodButton: {
    backgroundColor: COLORS.backgroundWarm,
  },
  selectedPeriodButton: {
    backgroundColor: COLORS.primary,
  },
  periodButtonText: {
    fontSize: 14,
    fontWeight: "500",
    color: COLORS.textSecondary,
  },
  selectedPeriodButtonText: {
    color: COLORS.text,
    fontWeight: "600",
  },
  chartWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.cardBackground,
    borderRadius: 12,
    padding: 16,
    paddingBottom: 20, // Reduced from 50 to 20 to reduce white space
    height: 280, // Fixed height to maintain consistent size across all periods
    marginLeft: -20, // Shift the entire chart wrapper to the left
  },
  yAxisLabels: {
    height: 200, // Increased to match grid container height
    justifyContent: 'space-between',
    paddingVertical: 0,
    paddingTop: 0,
    marginTop: -8, // Keep labels vertically aligned with plot grid
    marginRight: 0, // Increased from 8 to 12 for better spacing
    width: 100,
  },
  yAxisLabel: {
    height: 50, // Increased from 40 to 50 to spread out the emojis more
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8, // Increased from 4 to 8
    paddingVertical: 0, // Removed vertical padding to align with gridlines
  },
  yAxisText: {
    fontSize: 12, // Increased from 11 to 12
    color: COLORS.textSecondary,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 14, // Increased from 12 to 14
  },
  chartContent: {
    flex: 1,
    marginLeft: -4, // Reset chart content margin
  },
  customChart: {
    height: 240, // Reduced from 300 to 240 to reduce white space
    position: 'relative',
  },
  // Bar Chart Styles
  barChartContainer: {
    height: 200, // Increased to match new chart height
    position: 'relative',
  },
  gridContainer: {
    position: 'absolute',
    top: 0,
    left: -8, // Match the chart wrapper marginLeft
    right: 0, // Offset right edge to move with chart
    height: 200, // Increased to match the new y-axis label spacing (50px * 4 gaps = 200px)
    justifyContent: 'space-between',
    paddingTop: 0, // Removed padding to align with y-axis labels
    paddingBottom: 0, // Removed padding to align with y-axis labels
  },
  gridLine: {
    height: 2, // Increased from 1 to 2 for thicker lines
    backgroundColor: COLORS.border,
    opacity: 0.6, // Increased from 0.3 to 0.6 for better visibility
  },
  dataContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 200, // Increased to match new chart height
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 0,
  },
  dataPoint: {
    height: '100%',
  },
  dataPointContainer: {
    position: 'relative',
    alignItems: 'center',
    width: '100%',
  },
  dataBar: {
    width: 8,
    borderRadius: 4,
    minHeight: 8,
  },
  dataDot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.cardBackground,
  },
  // Line Chart Styles
  lineChartContainer: {
    height: 200, // Increased to match new chart height
    position: 'relative',
  },
  lineContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 200, // Increased to match new chart height
  },
  lineSegment: {
    position: 'absolute',
    height: 2,
    backgroundColor: COLORS.primary,
    transformOrigin: '0 50%',
  },
  dataPointsContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 140,
  },
  lineDataPoint: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.cardBackground,
  },
  // X-axis Labels
  xAxisLabels: {
    position: 'absolute',
    bottom: -10, // Moved closer to the chart
    left: 0,
    right: 0,
    height: 40, // Reduced from 50 to 40
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 0,
  },
  xAxisLabelContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 0, // Reduced from 4 to 0 to move labels closer
    minHeight: 30, // Reduced from 40 to 30
    overflow: 'visible',
  },
  labelContent: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  stackedLabel: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayLabel: {
    fontSize: 10,
    color: COLORS.text,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 12,
  },
  monthLabel: {
    fontSize: 9,
    color: COLORS.textSecondary,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 11,
    marginTop: 1,
  },
  weekdayLabel: {
    fontSize: 10,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontWeight: '500',
  },
  weekLabel: {
    fontSize: 10,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 12,
  },
  weekDateLabel: {
    fontSize: 9,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontWeight: '400',
    lineHeight: 11,
    marginTop: 1,
  },
  chart: {
    borderRadius: 16,
  },
  emptyChart: {
    flex: 1,
    height: 160,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 8,
    marginLeft: 12,
  },
  emptyChartText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  webFallback: {
    flex: 1,
    height: 160,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 8,
    marginLeft: 12,
  },
  webFallbackText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: "center",
  },

  verticalChar: {
    fontSize: 10,
    color: COLORS.textSecondary,
    fontWeight: "500",
    textAlign: "center",
    lineHeight: 12,
  },

});