import React, { useState, useEffect } from "react";
import { StyleSheet, Text, View, TouchableOpacity, Platform } from "react-native";
import { COLORS, getThemedColors } from "@/constants/colors";
import * as Haptics from 'expo-haptics';

interface MoodOption {
  value: number;
  emoji: string;
  label: string;
}

interface MoodPickerProps {
  value: number;
  onValueChange: (value: number) => void;
  options: MoodOption[];
  showLabels?: boolean;
}

export const MoodSlider: React.FC<MoodPickerProps> = ({
  value,
  onValueChange,
  options,
  showLabels = true
}) => {
  const themedColors = getThemedColors();
  const [selectedValue, setSelectedValue] = useState(value);
  
  // Update internal state when external value changes
  useEffect(() => {
    setSelectedValue(value);
  }, [value]);
  
  const handleMoodSelect = (moodValue: number) => {
    setSelectedValue(moodValue);
    onValueChange(moodValue);
    
    // Haptic feedback on selection
    if (Platform.OS !== 'web') {
      try {
        Haptics.selectionAsync();
      } catch (error) {
        // Silently fail on haptics error
      }
    }
  };
  
  const selectedOption = options.find(opt => opt.value === selectedValue) || options[2];
  
  return (
    <View style={styles.container}>
      <View style={styles.moodOptions}>
        {options.map((option) => {
          const isSelected = option.value === selectedValue;
          return (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.moodOption,
                isSelected && {
                  backgroundColor: themedColors.themeLight,
                  borderColor: themedColors.themeDark,
                  borderWidth: 2,
                  transform: [{ scale: 1.1 }],
                }
              ]}
              onPress={() => handleMoodSelect(option.value)}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.moodEmoji,
                isSelected && styles.selectedMoodEmoji
              ]}>
                {option.emoji}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      
      {showLabels && (
        <View style={styles.labelContainer}>
          <Text style={styles.currentLabel}>{selectedOption.label}</Text>
          <Text style={styles.currentValue}>{selectedValue}/5</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingVertical: 24,
  },
  moodOptions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    maxWidth: 320,
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  moodOption: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.backgroundLight,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  moodEmoji: {
    fontSize: 28,
  },
  selectedMoodEmoji: {
    fontSize: 32,
  },
  labelContainer: {
    alignItems: "center",
    marginTop: 8,
  },
  currentLabel: {
    fontSize: 20,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: 6,
  },
  currentValue: {
    fontSize: 16,
    color: COLORS.textSecondary,
    fontWeight: "500",
  },
});