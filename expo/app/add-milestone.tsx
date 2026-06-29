import { useEffect, useRef, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Pressable,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "lucide-react-native";
import { useStore } from "@/store";
import { APP_COLORS, APP_FONTS } from "@/constants/appTheme";
import { MIN_TAP_TARGET, getHitSlop } from "@/src/ui/layout";

const SUGGESTIONS = [
  "Return to work",
  "Drive a car",
  "Exercise normally",
  "Sleep through the night",
];

export default function AddMilestoneScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { addMilestone } = useStore();
  const [title, setTitle] = useState("");
  const [focused, setFocused] = useState(false);

  // Gentle slide-up for the sheet.
  const slide = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.timing(slide, {
      toValue: 0,
      duration: 260,
      useNativeDriver: true,
    }).start();
  }, [slide]);

  const dismiss = () => router.back();

  const handleSave = () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    addMilestone({
      id: Date.now().toString(),
      title: trimmed,
      completed: false,
      targetDays: 0,
    });
    router.back();
  };

  const translateY = slide.interpolate({ inputRange: [0, 1], outputRange: [0, 480] });

  return (
    <View style={styles.root}>
      <Pressable style={styles.backdrop} onPress={dismiss} accessibilityLabel="Dismiss" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.kav}
        pointerEvents="box-none"
      >
        <Animated.View style={[styles.sheetWrap, { transform: [{ translateY }] }]}>
          <LinearGradient
            colors={["#FCF6EC", "#F6ECDD"]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}
          >
            <View style={styles.handle} />

            <View style={styles.titleRow}>
              <Text style={styles.title}>Add a milestone</Text>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={dismiss}
                hitSlop={getHitSlop()}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <X size={16} color={APP_COLORS.inkMuted} strokeWidth={2.2} />
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Milestone</Text>
            <TextInput
              style={[styles.input, focused && styles.inputFocused]}
              placeholder="Walk without assistance"
              placeholderTextColor={APP_COLORS.inkFaint}
              value={title}
              onChangeText={setTitle}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleSave}
            />

            <Text style={[styles.fieldLabel, styles.suggestLabel]}>Or pick a suggestion</Text>
            <View style={styles.chips}>
              {SUGGESTIONS.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={styles.chip}
                  onPress={() => setTitle(s)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={`Use suggestion ${s}`}
                >
                  <Text style={styles.chipText}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.primaryButton, !title.trim() && styles.primaryButtonDisabled]}
              onPress={handleSave}
              disabled={!title.trim()}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Add milestone"
            >
              <Text style={styles.primaryButtonText}>Add milestone</Text>
            </TouchableOpacity>
          </LinearGradient>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(16,44,62,0.32)",
  },
  kav: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheetWrap: {
    width: "100%",
  },
  sheet: {
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingTop: 14,
    paddingHorizontal: 24,
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: -16 },
    shadowOpacity: 0.32,
    shadowRadius: 44,
    elevation: 16,
  },
  handle: {
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#D9CCB8",
    alignSelf: "center",
    marginBottom: 18,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 22,
  },
  title: {
    fontFamily: APP_FONTS.serif,
    fontSize: 27,
    color: APP_COLORS.ink,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#EFE4D4",
    alignItems: "center",
    justifyContent: "center",
  },
  fieldLabel: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 13,
    color: APP_COLORS.inkMuted,
    marginBottom: 9,
  },
  suggestLabel: {
    marginTop: 22,
    marginBottom: 11,
  },
  input: {
    backgroundColor: APP_COLORS.white,
    borderWidth: 1.5,
    borderColor: APP_COLORS.hairline,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 17,
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 16,
    color: APP_COLORS.ink,
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 1,
  },
  inputFocused: {
    borderColor: APP_COLORS.tealDeep,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
  },
  chip: {
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 15,
  },
  chipText: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 13.5,
    color: APP_COLORS.ink,
  },
  primaryButton: {
    marginTop: 30,
    height: 54,
    borderRadius: 16,
    backgroundColor: APP_COLORS.teal,
    alignItems: "center",
    justifyContent: "center",
    minHeight: MIN_TAP_TARGET,
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 6,
  },
  primaryButtonDisabled: {
    opacity: 0.45,
  },
  primaryButtonText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 16,
    color: APP_COLORS.cream,
  },
});
