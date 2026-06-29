import { TouchableOpacity, Text, StyleSheet, View } from "react-native";
import { ArrowRight } from "lucide-react-native";
import { ATMOSPHERIC } from "@/constants/onboardingColors";
import { ONBOARDING_FONTS } from "@/constants/onboardingFonts";

type Variant = "apricot" | "dark";

type Props = {
  label: string;
  onPress: () => void;
  /** "apricot" sits on teal screens, "dark" sits on warm screens. */
  variant?: Variant;
  disabled?: boolean;
  showArrow?: boolean;
};

/**
 * Atmospheric primary CTA. Apricot fill (dark ink label) for deep-teal
 * screens; dark ink fill (cream label) for warm screens.
 */
export function OnboardingButton({
  label,
  onPress,
  variant = "dark",
  disabled = false,
  showArrow = true,
}: Props) {
  const isApricot = variant === "apricot";
  const bg = isApricot ? ATMOSPHERIC.apricot : ATMOSPHERIC.ink;
  const fg = isApricot ? ATMOSPHERIC.ink : ATMOSPHERIC.cream;

  return (
    <TouchableOpacity
      style={[styles.button, { backgroundColor: bg }, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Text style={[styles.label, { color: fg }]}>{label}</Text>
      {showArrow ? (
        <View style={styles.arrow}>
          <ArrowRight size={18} color={fg} strokeWidth={2.4} />
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    width: "100%",
    height: 56,
    borderRadius: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.32,
    shadowRadius: 20,
    elevation: 8,
  },
  disabled: {
    opacity: 0.45,
  },
  label: {
    fontFamily: ONBOARDING_FONTS.sansBold,
    fontSize: 17,
  },
  arrow: {
    marginTop: 1,
  },
});
