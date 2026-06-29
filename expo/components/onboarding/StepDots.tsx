import { View, StyleSheet } from "react-native";

type Props = {
  /** 1-based index of the active step. */
  currentStep: number;
  totalSteps: number;
  /** Fill for the active (elongated) pip. */
  activeColor: string;
  /** Fill for inactive pips. */
  inactiveColor: string;
};

/**
 * Atmospheric progress pips: a short row of dots with the active step drawn
 * as an elongated pill. Wayfinding colour is passed per screen (apricot on
 * teal, ink on warm, coral on the payoff).
 */
export function StepDots({
  currentStep,
  totalSteps,
  activeColor,
  inactiveColor,
}: Props) {
  return (
    <View style={styles.row} accessibilityRole="progressbar">
      {Array.from({ length: totalSteps }).map((_, i) => {
        const active = i + 1 === currentStep;
        return (
          <View
            key={i}
            style={[
              styles.dot,
              active && styles.dotActive,
              { backgroundColor: active ? activeColor : inactiveColor },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 7,
    alignItems: "center",
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  dotActive: {
    width: 18,
  },
});
