import { useState, useMemo } from "react";
import { StyleSheet, Text, View, TouchableOpacity, Share, ScrollView, Platform, Alert } from "react-native";
import { useRouter, Stack } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Defs, RadialGradient, Stop, Circle, Path } from "react-native-svg";
import { LinearGradient } from "expo-linear-gradient";
import { useStore } from "@/store";
import { getMoodLocalDateKey } from "@/store/slices/moodsSlice";
import type { Mood } from "@/types";
import { APP_COLORS, APP_FONTS } from "@/constants/appTheme";
import { AppBackground } from "@/components/app/AppBackground";
import { getDaysSinceSurgery } from "@/utils/date";
import {
  buildShareProgressMessage,
  getEligibleShareTemplates,
  type ShareTemplateId,
} from "@/utils/shareProgressMessage";
import { X, Share2, CheckSquare, Users, Heart } from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import { maybePromptForRating } from "@/hooks/useRatingPrompt";
import { logger } from "@/utils/logger";
import { getMostRecentSurgery, resolveEntryType } from "@/types/injuries";

// Comp-specific colours for the deep-teal progress card (from the design file).
const CARD_GRAD_TOP = "#15333F";
const CARD_GRAD_BOTTOM = "#0C5C58";
const CARD_CREAM = "#FBEFDD";
const CARD_LABEL = "rgba(218,240,236,0.7)";
const CARD_DIVIDER = "rgba(255,255,255,0.16)";
const CARD_RULE = "rgba(255,255,255,0.14)";
const CARD_LABEL_FAINT = "rgba(218,240,236,0.6)";
const MOOD_ACCENT = "#996478"; // plum accent for the mood-led style icon
const STYLE_CARD_SELECTED_BG = "#F0F8F4";

type StyleOption = {
  id: ShareTemplateId;
  title: string;
  Icon: typeof CheckSquare;
  iconColor: string;
};

// Comp order: Milestone-led, Community-led, Mood-led.
const STYLE_OPTIONS: StyleOption[] = [
  { id: 1, title: "Milestone-led", Icon: CheckSquare, iconColor: APP_COLORS.tealDeep },
  { id: 3, title: "Community-led", Icon: Users, iconColor: APP_COLORS.tealDeep },
  { id: 2, title: "Mood-led", Icon: Heart, iconColor: MOOD_ACCENT },
];

export default function ShareScreen() {
  const router = useRouter();
  const { surgeryDate, injuries, milestones, moods } = useStore();
  const mostRecentSurgery = useMemo(() => getMostRecentSurgery(injuries), [injuries]);
  const recoveryEntryType = resolveEntryType(mostRecentSurgery);
  const effectiveSurgeryDate = mostRecentSurgery?.date ?? surgeryDate;
  const [isSharing, setIsSharing] = useState(false);
  // Community-led (3) is always eligible and is the comp's default selection.
  const [selectedTemplate, setSelectedTemplate] = useState<ShareTemplateId>(3);

  if (!effectiveSurgeryDate) {
    router.replace("/onboarding/step3-privacy");
    return null;
  }

  const daysSinceSurgery = getDaysSinceSurgery(effectiveSurgeryDate);
  const completedMilestones = milestones.filter((m) => m.completed).length;
  const isInjury = recoveryEntryType === "injury";

  // Average of the latest mood per day (matches the on-screen stat card only;
  // mood is never written into the shared text).
  const latestMoodsByDate = new Map<string, Mood>();
  moods.forEach((mood) => {
    const dateKey = getMoodLocalDateKey(mood);
    if (dateKey) latestMoodsByDate.set(dateKey, mood);
  });
  const dailyMoods = Array.from(latestMoodsByDate.values());
  const averageMood =
    dailyMoods.length > 0
      ? dailyMoods.reduce((sum, mood) => sum + mood.moodValue, 0) / dailyMoods.length
      : 0;

  const recentlyReached = milestones
    .filter((m) => m.completed)
    .slice(0, 2)
    .map((m) => m.title)
    .join(" · ");

  const eligibleTemplates = getEligibleShareTemplates(daysSinceSurgery, completedMilestones);
  const canUseTemplate = (id: ShareTemplateId) => eligibleTemplates.includes(id);

  const generateShareMessage = (templateId: ShareTemplateId) =>
    buildShareProgressMessage(
      templateId,
      daysSinceSurgery,
      completedMilestones,
      recoveryEntryType,
      effectiveSurgeryDate
    );

  const ineligibleReason = (id: ShareTemplateId): string => {
    if (id === 1) {
      return isInjury
        ? "Available once you have at least one day since injury and one completed milestone."
        : "Available once you have at least one day since surgery and one completed milestone.";
    }
    return isInjury
      ? "Available once you have at least one day since injury recorded."
      : "Available once you have at least one day since surgery recorded.";
  };

  const handleShare = async () => {
    const message = generateShareMessage(selectedTemplate);
    setIsSharing(true);
    try {
      if (Platform.OS === "web") {
        await Clipboard.setStringAsync(message);
        Alert.alert("Copied!", "Message copied to clipboard");
        try { maybePromptForRating("export"); } catch {}
      } else {
        await Share.share({ message, title: "HealHive" });
        try { maybePromptForRating("export"); } catch {}
      }
    } catch (error) {
      logger.error("Error sharing", error as any);
      Alert.alert("Error", "Could not share. Please try again.");
    } finally {
      setIsSharing(false);
    }
  };

  const handleCopyToClipboard = async () => {
    try {
      const message = generateShareMessage(selectedTemplate);
      await Clipboard.setStringAsync(message);
      Alert.alert("Copied!", "Message copied to clipboard");
      try { maybePromptForRating("export"); } catch {}
    } catch (error) {
      logger.error("Error copying to clipboard", error as any);
      Alert.alert("Error", "Unable to copy to clipboard");
    }
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <AppBackground glow={{ cx: 196, cy: 120, rx: 240, ry: 150 }} glowOpacity={0.16}>
        <SafeAreaView style={styles.container} edges={["top"]}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Close">
              <X size={22} color={APP_COLORS.ink} strokeWidth={2.2} />
            </TouchableOpacity>
            <Text style={styles.title}>Share your progress</Text>
            <View style={styles.iconBtn} />
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Deep-teal progress card — on-screen decoration only; the share itself is text. */}
            <View style={styles.progressCard}>
              <LinearGradient
                colors={[CARD_GRAD_TOP, CARD_GRAD_BOTTOM]}
                style={StyleSheet.absoluteFillObject}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
              />
              <Svg style={styles.cardGlow} width={120} height={120} viewBox="0 0 100 100" pointerEvents="none">
                <Defs>
                  <RadialGradient id="shareCardGlow" cx="0.4" cy="0.4" r="0.7">
                    <Stop offset="0" stopColor={APP_COLORS.mint} stopOpacity="0.5" />
                    <Stop offset="1" stopColor={APP_COLORS.mint} stopOpacity="0" />
                  </RadialGradient>
                </Defs>
                <Circle cx="55" cy="42" r="46" fill="url(#shareCardGlow)" />
              </Svg>

              <View style={styles.cardBrand}>
                <View style={styles.cardMark}>
                  <Svg width={13} height={13} viewBox="0 0 24 24">
                    <Path d="M12,3 C16,8 16,16 12,21 C8,16 8,8 12,3 Z" fill={APP_COLORS.ink} />
                  </Svg>
                </View>
                <Text style={styles.cardBrandText}>HealHive</Text>
              </View>

              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: CARD_CREAM }]}>{daysSinceSurgery}</Text>
                  <Text style={styles.statLabel}>{isInjury ? "days since injury" : "days since surgery"}</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: APP_COLORS.orange }]}>{completedMilestones}</Text>
                  <Text style={styles.statLabel}>milestones</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: APP_COLORS.mint }]}>
                    {averageMood > 0 ? averageMood.toFixed(1) : "—"}
                  </Text>
                  <Text style={styles.statLabel}>avg mood</Text>
                </View>
              </View>

              {recentlyReached ? (
                <View style={styles.recentBlock}>
                  <Text style={styles.recentLabel}>RECENTLY REACHED</Text>
                  <Text style={styles.recentValue}>{recentlyReached}</Text>
                </View>
              ) : null}
            </View>

            {/* Message style picker */}
            <Text style={styles.sectionHeading}>Choose a message style</Text>
            <View style={styles.styleList}>
              {STYLE_OPTIONS.map(({ id, title, Icon, iconColor }) => {
                const eligible = canUseTemplate(id);
                const selected = selectedTemplate === id && eligible;
                return (
                  <TouchableOpacity
                    key={id}
                    activeOpacity={eligible ? 0.85 : 1}
                    disabled={!eligible}
                    onPress={() => eligible && setSelectedTemplate(id)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected, disabled: !eligible }}
                    style={[
                      styles.styleCard,
                      selected && styles.styleCardSelected,
                      !eligible && styles.styleCardDisabled,
                    ]}
                  >
                    <View style={styles.styleCardHeader}>
                      <Icon size={16} color={iconColor} strokeWidth={2} />
                      <Text style={styles.styleCardTitle}>{title}</Text>
                    </View>
                    {selected ? (
                      <Text style={styles.stylePreview}>{generateShareMessage(id)}</Text>
                    ) : !eligible ? (
                      <Text style={styles.styleReason}>{ineligibleReason(id)}</Text>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Actions */}
            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={[styles.shareButton, isSharing && styles.shareButtonDisabled]}
                onPress={handleShare}
                disabled={isSharing}
                accessibilityRole="button"
              >
                <Share2 size={17} color={APP_COLORS.cream} strokeWidth={2} />
                <Text style={styles.shareButtonText}>{isSharing ? "Sharing…" : "Share now"}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.copyButton}
                onPress={handleCopyToClipboard}
                accessibilityRole="button"
              >
                <Text style={styles.copyButtonText}>Copy</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.privacyLine}>
              Share with people you trust if it feels right. Your health data stays on your device.
            </Text>
          </ScrollView>
        </SafeAreaView>
      </AppBackground>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 8,
    gap: 6,
  },
  iconBtn: { width: 34, height: 34, alignItems: "center", justifyContent: "center" },
  title: {
    flex: 1,
    textAlign: "center",
    fontFamily: APP_FONTS.serif,
    fontSize: 23,
    color: APP_COLORS.ink,
  },
  scrollContent: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 36 },

  // Progress card
  progressCard: {
    borderRadius: 22,
    padding: 20,
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: APP_COLORS.tealDeep,
        shadowOffset: { width: 0, height: 18 },
        shadowOpacity: 0.4,
        shadowRadius: 24,
      },
      android: { elevation: 6 },
    }),
  },
  cardGlow: { position: "absolute", right: -26, top: -26 },
  cardBrand: { flexDirection: "row", alignItems: "center", gap: 8 },
  cardMark: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: APP_COLORS.mint,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBrandText: { fontFamily: APP_FONTS.sansBold, fontSize: 15, color: CARD_CREAM },
  statsRow: { flexDirection: "row", marginTop: 18 },
  statItem: { flex: 1, alignItems: "center" },
  statValue: { fontFamily: APP_FONTS.serif, fontSize: 34, lineHeight: 36 },
  statLabel: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 11.5,
    color: CARD_LABEL,
    marginTop: 5,
    textAlign: "center",
  },
  statDivider: { width: 1, backgroundColor: CARD_DIVIDER },
  recentBlock: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: CARD_RULE,
  },
  recentLabel: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 11,
    color: CARD_LABEL_FAINT,
    letterSpacing: 0.5,
  },
  recentValue: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 13.5,
    color: CARD_CREAM,
    marginTop: 5,
  },

  // Message style picker
  sectionHeading: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 14,
    color: APP_COLORS.ink,
    marginTop: 18,
    marginBottom: 11,
    marginHorizontal: 2,
  },
  styleList: { gap: 9 },
  styleCard: {
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  styleCardSelected: {
    backgroundColor: STYLE_CARD_SELECTED_BG,
    borderWidth: 2,
    borderColor: APP_COLORS.tealDeep,
    ...Platform.select({
      ios: {
        shadowColor: APP_COLORS.tealDeep,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.28,
        shadowRadius: 14,
      },
      android: { elevation: 3 },
    }),
  },
  styleCardDisabled: { opacity: 0.5 },
  styleCardHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  styleCardTitle: { fontFamily: APP_FONTS.sansBold, fontSize: 14, color: APP_COLORS.ink },
  stylePreview: {
    fontFamily: APP_FONTS.sans,
    fontSize: 12.5,
    lineHeight: 17.5,
    color: APP_COLORS.inkSecondary,
    marginTop: 7,
  },
  styleReason: {
    fontFamily: APP_FONTS.sans,
    fontSize: 12.5,
    lineHeight: 17.5,
    color: APP_COLORS.inkMuted,
    marginTop: 7,
  },

  // Actions
  actionsRow: { flexDirection: "row", gap: 11, marginTop: 16 },
  shareButton: {
    flex: 1,
    height: 52,
    borderRadius: 15,
    backgroundColor: APP_COLORS.ink,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  shareButtonDisabled: { opacity: 0.6 },
  shareButtonText: { fontFamily: APP_FONTS.sansBold, fontSize: 15, color: APP_COLORS.cream },
  copyButton: {
    width: 90,
    height: 52,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: APP_COLORS.tealDeep,
    backgroundColor: "rgba(255,255,255,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  copyButtonText: { fontFamily: APP_FONTS.sansBold, fontSize: 14, color: APP_COLORS.tealDeep },
  privacyLine: {
    fontFamily: APP_FONTS.sans,
    fontSize: 12,
    lineHeight: 17.4,
    color: APP_COLORS.inkFaint,
    textAlign: "center",
    marginTop: 13,
    marginHorizontal: 4,
  },
});
