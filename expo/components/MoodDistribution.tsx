import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { COLORS, getThemedColors } from "@/constants/colors";
import { Mood } from "@/types";
import { getMoodLocalDateKey } from "@/store/slices/moodsSlice";

interface MoodDistributionProps {
  moods: Mood[];
}

const MOOD_OPTIONS = [
  { value: 5, emoji: "", label: "Great", color: "#7A9E84" },
  { value: 4, emoji: "", label: "Good", color: "#89AB90" },
  { value: 3, emoji: "", label: "Okay", color: "#A5B8A2" },
  { value: 2, emoji: "", label: "Low", color: "#C7A39B" },
  { value: 1, emoji: "", label: "Very Low", color: "#C18C88" }
];

export const MoodDistribution: React.FC<MoodDistributionProps> = ({ moods }) => {
  const themedColors = getThemedColors();
  // Collapse to one mood per local day (last write wins) so duplicate legacy entries
  // don't inflate the distribution. Going forward the slice gates one-per-day at submission.
  const latestMoodsByDate = new Map<string, Mood>();
  moods.forEach((mood) => {
    const dateKey = getMoodLocalDateKey(mood);
    if (dateKey) latestMoodsByDate.set(dateKey, mood);
  });
  const dailyMoods = Array.from(latestMoodsByDate.values());

  const moodCounts = MOOD_OPTIONS.reduce((acc, option) => {
    acc[option.value] = dailyMoods.filter(mood => mood.moodValue === option.value).length;
    return acc;
  }, {} as Record<number, number>);

  const totalMoods = dailyMoods.length;
  const maxCount = Math.max(...Object.values(moodCounts));

  if (totalMoods === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Mood Distribution</Text>
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>
            Start tracking your mood to see distribution here
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mood Distribution</Text>
      
      <View style={styles.distributionList}>
        {MOOD_OPTIONS.map((option) => {
          const count = moodCounts[option.value] || 0;
          const percentage = totalMoods > 0 ? (count / totalMoods) * 100 : 0;
          const barWidth = maxCount > 0 ? (count / maxCount) * 100 : 0;
          
          return (
            <View key={option.value} style={styles.moodRow}>
              <View style={styles.moodInfo}>
                <View style={[styles.moodDot, { backgroundColor: option.color }]} />
                <Text style={styles.moodLabel}>{option.label}</Text>
              </View>
              
              <View style={styles.barContainer}>
                <View 
                  style={[
                    styles.bar,
                    { 
                      width: `${barWidth}%`,
                      backgroundColor: count > 0 ? themedColors.theme : option.color
                    }
                  ]} 
                />
              </View>
              
              <Text style={styles.countText}>{count}</Text>
            </View>
          );
        })}
      </View>
      
      <Text style={styles.totalText}>Total entries: {totalMoods}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: 16,
  },
  distributionList: {
    gap: 12,
  },
  moodRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20, // Increased gap to separate labels from graph
  },
  moodInfo: {
    flexDirection: "row",
    alignItems: "center",
    width: 80,
  },
  moodDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  moodLabel: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: "500",
  },
  barContainer: {
    flex: 1,
    height: 8,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 4,
    overflow: "hidden",
  },
  bar: {
    height: "100%",
    borderRadius: 4,
    minWidth: 2,
  },
  countText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: "500",
    width: 24,
    textAlign: "right",
  },
  emptyState: {
    padding: 20,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  totalText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: "center",
    marginTop: 12,
    fontStyle: "italic",
  },
});