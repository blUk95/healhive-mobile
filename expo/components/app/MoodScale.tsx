import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { APP_COLORS, APP_FONTS } from "@/constants/appTheme";
import { MIN_TAP_TARGET } from "@/src/ui/layout";

export type MoodTone = {
  /** 1..5 */
  value: number;
  label: string;
  color: string;
};

/** Colour + word, no emoji — the design-system mood representation. */
export const MOOD_TONES: MoodTone[] = [
  { value: 1, label: "Low", color: APP_COLORS.coral },
  { value: 2, label: "Off", color: APP_COLORS.coral },
  { value: 3, label: "Okay", color: APP_COLORS.apricot },
  { value: 4, label: "Good", color: APP_COLORS.mint },
  { value: 5, label: "Great", color: APP_COLORS.tealDeep },
];

type Props = {
  value: number;
  onValueChange: (value: number) => void;
  /** When the screen background is dark (evening), lighten unselected fills + labels. */
  darkBg?: boolean;
  disabled?: boolean;
};

/**
 * Five-tone mood scale: a coloured circle + word per step, no emoji. Selected
 * fills with the tone colour, scales up, and bolds its label. Replaces the
 * emoji MoodSlider per the design system (mood = colour + word).
 */
export function MoodScale({ value, onValueChange, darkBg = false, disabled = false }: Props) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {MOOD_TONES.map((tone) => {
        const selected = value === tone.value;
        return (
          <TouchableOpacity
            key={tone.value}
            style={styles.col}
            onPress={() => onValueChange(tone.value)}
            disabled={disabled}
            activeOpacity={0.8}
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled }}
            accessibilityLabel={tone.label}
          >
            <View
              style={[
                styles.circle,
                darkBg ? styles.circleUnselectedDark : styles.circleUnselected,
                selected && {
                  backgroundColor: tone.color,
                  borderColor: tone.color,
                  transform: [{ scale: 1.12 }],
                  shadowColor: "#102C3E",
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.3,
                  shadowRadius: 12,
                  elevation: 4,
                },
              ]}
            />
            <Text
              style={[
                styles.label,
                darkBg ? styles.labelDark : styles.labelLight,
                selected && (darkBg ? styles.labelSelectedDark : styles.labelSelected),
              ]}
            >
              {tone.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    alignSelf: "stretch",
  },
  col: {
    flex: 1,
    alignItems: "center",
    gap: 8,
    minHeight: MIN_TAP_TARGET,
  },
  circle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
  },
  circleUnselected: {
    backgroundColor: APP_COLORS.paper,
    borderColor: "#D8CDBE",
  },
  circleUnselectedDark: {
    backgroundColor: "rgba(255,255,255,0.12)",
    borderColor: "rgba(255,255,255,0.4)",
  },
  label: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 12,
  },
  labelLight: {
    color: APP_COLORS.inkMuted,
  },
  labelDark: {
    color: "rgba(255,255,255,0.8)",
  },
  labelSelected: {
    fontFamily: APP_FONTS.sansBold,
    color: APP_COLORS.ink,
  },
  labelSelectedDark: {
    fontFamily: APP_FONTS.sansBold,
    color: "#FFFFFF",
  },
});
