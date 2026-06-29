import React from "react";
import { StyleSheet, Text, View, TouchableOpacity } from "react-native";
import { COLORS } from "@/constants/colors";
import { MoodOption } from "@/types";

interface MoodSelectorProps {
  selectedMood: number | null;
  onMoodSelect: (mood: number) => void;
  options: MoodOption[];
  onMoodSaved?: () => void;
}

export const MoodSelector: React.FC<MoodSelectorProps> = ({
  selectedMood,
  onMoodSelect,
  options,
  onMoodSaved
}) => {
  const handleMoodSelect = (mood: number) => {
    onMoodSelect(mood);
    // Call onMoodSaved if provided
    onMoodSaved?.();
  };

  return (
    <View style={styles.container}>
      {options.map((option) => (
        <TouchableOpacity
          key={option.value}
          style={[
            styles.moodOption,
            selectedMood === option.value && styles.selectedMoodOption
          ]}
          onPress={() => handleMoodSelect(option.value)}
          activeOpacity={0.7}
        >
          <Text style={styles.moodEmoji}>{option.emoji}</Text>
          <Text style={[
            styles.moodLabel,
            selectedMood === option.value && styles.selectedMoodLabel
          ]}>
            {option.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  moodOption: {
    flex: 1,
    minWidth: 60,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  selectedMoodOption: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  moodEmoji: {
    fontSize: 24,
    marginBottom: 4,
  },
  moodLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  selectedMoodLabel: {
    color: COLORS.primary,
    fontWeight: "600",
  },
});