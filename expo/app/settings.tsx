import AsyncStorage from "@react-native-async-storage/async-storage";
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Switch, Alert, Platform, Linking, Share } from "react-native";
import type React from 'react';
import { useRouter } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { getHitSlop, MIN_TAP_TARGET } from "@/src/ui/layout";
import { useStore } from "@/store";
import { COLORS, getThemedColors } from "@/constants/colors";
import { APP_COLORS, APP_FONTS, APP_RADIUS } from "@/constants/appTheme";
import { Trash2, HelpCircle, Star, Scale, Map, Settings, BarChart2, MessageSquare, ChevronRight, Calendar, User, Heart, X } from "lucide-react-native";
import { DiscordMarkIcon } from "@/components/DiscordMarkIcon";
import * as StoreReview from 'expo-store-review';
import { AdminUtils } from "@/utils/admin";
import { useState, useEffect, useRef, useMemo } from "react";
import { PrivacyDisclaimer } from "@/components/PrivacyDisclaimer";
import { AppBackground } from "@/components/app/AppBackground";
import { getDaysSinceSurgery, formatDate } from "@/utils/date";
import { pickRandomShareTemplate, buildShareProgressMessage } from "@/utils/shareProgressMessage";
import * as Clipboard from 'expo-clipboard';
import { maybePromptForRating } from '@/hooks/useRatingPrompt';
import { logger } from '@/utils/logger';
import { isFeatureEnabled } from "@/utils/featureFlags";
import { useTourRefs } from '@/components/TourRefRegistry';
import { useAnalytics } from "@/utils/analytics";
import DailyRemindersCard from "@/components/DailyRemindersCard";
import ProfileHeader from "@/components/ProfileHeader";
import { getMostRecentSurgery, resolveEntryType } from "@/types/injuries";
import appConfig from "../app.json";

const RESET_ASYNC_STORAGE_KEYS = [
  "articles:v1",
  "articles:v1:meta",
  "@articles_data",
  "@admin_password",
  "@admin_status",
  "audio_manifest_v1",
  "freeze_diagnostic_log",
  "__freeze_diagnostic_log__",
] as const;

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const themedColors = getThemedColors();
  const { 
    resetApp, 
    surgeryDate,
    userName,
    onboardingData,
    setIsTourVisible,
    setCurrentTourStep,
    setHasSeenAppTour,
    milestones,
    isTourVisible,
    currentTourStep,
  } = useStore();
  const { capture, EVENTS } = useAnalytics();
  const analyticsEnabled = useStore((s) => s.analyticsEnabled);
  const setAnalyticsEnabled = useStore((s) => s.setAnalyticsEnabled);
  const injuries = useStore((state) => state.injuries);
  const mostRecentSurgery = useMemo(() => getMostRecentSurgery(injuries), [injuries]);
  const effectiveSurgeryDate = mostRecentSurgery?.date ?? surgeryDate;
  const recoveryEntryType = resolveEntryType(mostRecentSurgery);
  const displayName = userName || onboardingData?.userName || onboardingData?.name;
  const surgeryDateLabel = effectiveSurgeryDate
    ? formatDate(new Date(effectiveSurgeryDate))
    : "Not set";
  const cardTheme = {
    bg: COLORS.background,
    card: COLORS.cardBackground,
    text: COLORS.text,
    subtext: COLORS.textSecondary,
    border: COLORS.border,
    themeLight: themedColors.themeLight,
    themeDark: themedColors.themeDark,
  } as const;
  // Strip any legacy "text|emoji" suffix and treat the old default as empty.
  const rawMantra = (onboardingData?.dailyAffirmation?.split("|")[0] ?? "").trim();
  const mantraValue = rawMantra === "I am healing and getting stronger every day" ? "" : rawMantra;
  const [isAdmin, setIsAdmin] = useState(false);
  const { setRefs } = useTourRefs();
  const profileRef = useRef<React.ElementRef<typeof View>>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  // Register refs with tour registry
  useEffect(() => {
    setRefs({ profileRef });
  }, [setRefs]);

  useEffect(() => {
    checkAdminStatus();
  }, []);

  // Scroll to top when profile step (step 8) is active in tour
  useEffect(() => {
    if (isTourVisible && currentTourStep === 8) {
      // Small delay to ensure ScrollView is rendered
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      }, 100);
    }
  }, [isTourVisible, currentTourStep]);

  const checkAdminStatus = async () => {
    const adminStatus = await AdminUtils.getAdminStatus();
    setIsAdmin(adminStatus);
  };
  
  const handleResetApp = () => {
    Alert.alert(
      "Delete All Data",
      "Are you sure you want to reset all data? This will delete your surgery date, milestones, and progress.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Reset", 
          style: "destructive", 
          onPress: async () => {
            capture(EVENTS.APP_RESET);
            try {
              await AsyncStorage.multiRemove([...RESET_ASYNC_STORAGE_KEYS]);
            } catch (error) {
              console.warn("Failed to remove AsyncStorage keys during app reset", error);
            }
            resetApp();
            router.replace("/welcome");
          }
        }
      ]
    );
  };
  
  const handleEditSurgeryDate = () => {
    router.push("/surgery-date-picker");
  };
  
  const handleEditName = () => {
    router.push("/name-editor");
  };
  
  const handleEditMantra = () => {
    router.push("/mantra-editor");
  };
  
  const generatePersonalToneMessage = () => {
    const days = effectiveSurgeryDate ? getDaysSinceSurgery(effectiveSurgeryDate) : 0;
    const completedMilestones = milestones.filter((m) => m.completed).length;
    const template = pickRandomShareTemplate(days, completedMilestones);
    return buildShareProgressMessage(
      template,
      days,
      completedMilestones,
      recoveryEntryType,
      effectiveSurgeryDate
    );
  };

  const handleShare = async () => {
    const message = generatePersonalToneMessage();
    
    try {
      if (Platform.OS === "web") {
        // Web fallback - copy to clipboard
        await Clipboard.setStringAsync(message);
        Alert.alert('Copied!', 'Message copied to clipboard');
        try { maybePromptForRating('export'); } catch {}
      } else {
        await Share.share({
          message,
          title: 'HealHive'
        });
        try { maybePromptForRating('export'); } catch {}
      }
    } catch (error) {
      logger.error('Error sharing', error as any);
      Alert.alert("Error", "Could not share. Please try again.");
    }
  };

  const handleJoinCommunity = async () => {
    const discordUrl = "https://discord.gg/Qq8pTJRqd9";
    try {
      const supported = await Linking.canOpenURL(discordUrl);
      if (supported) {
        await Linking.openURL(discordUrl);
      } else {
        Alert.alert(
          "Unable to Open Link",
          "We're unable to open the Discord link right now. Please try again later or visit discord.gg/Qq8pTJRqd9 directly.",
          [{ text: "OK" }]
        );
      }
    } catch (error) {
              // Error opening Discord link
      Alert.alert(
        "Unable to Open Link",
        "We're unable to open the Discord link right now. Please try again later.",
        [{ text: "OK" }]
      );
    }
  };
  
  const handleAbout = () => {
    Alert.alert(
      "About HealHive",
      `HealHive helps you track how you're doing after surgery. Track milestones, get daily motivation, and celebrate your progress.

Version ${appConfig.expo.version}`,
      [{ text: "OK" }]
    );
  };
  
  const handleRateApp = async () => {
    try {
      if (await StoreReview.isAvailableAsync()) {
        await StoreReview.requestReview();
      } else {
        Alert.alert(
          "Rate Our App",
          "Thank you for wanting to rate our app! The rating feature will be available once the app is published to the App Store.",
          [{ text: "OK" }]
        );
      }
    } catch (error) {
              // Error requesting review
      Alert.alert(
        "Unable to Rate",
        "We're unable to open the rating dialog right now. Please try again later.",
        [{ text: "OK" }]
      );
    }
  };

  const handleSendFeedback = async () => {
    const url = 'https://tally.so/r/xX9Dl5';
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert(
          "Unable to Open Link",
          "We're unable to open the feedback form right now. Please try again later.",
          [{ text: "OK" }]
        );
      }
    } catch (error) {
      logger.error('Error opening feedback URL', error as any);
      Alert.alert(
        "Unable to Open Link",
        "We're unable to open the feedback form right now. Please try again later.",
        [{ text: "OK" }]
      );
    }
  };

  const handleRestartTour = () => {
    setCurrentTourStep(0);
    setHasSeenAppTour(false);
    setIsTourVisible(true);
    // Settings is now a modal — dismiss it so the tour plays on the Home
    // screen underneath, rather than pushing Home on top of the modal.
    router.back();
  };
  
  const handleLegal = () => {
    router.push('/legal');
  };

  const handleAdminSetup = () => {
    router.push('/admin-setup');
  };

  return (
    // edges={[]} — inside a fullScreenModal the SafeAreaView top edge reports ~0,
    // so we pad the close header manually with insets.top instead (below).
    <SafeAreaView style={styles.container} edges={[]}>
      <AppBackground glow={{ cx: 196, cy: 120, rx: 260, ry: 150 }}>
      {/* Fixed close header (modal dismiss) — mirrors the ArticleViewer pattern */}
      <View style={[styles.closeButtonContainer, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.closeButton}
          hitSlop={getHitSlop()}
          accessibilityRole="button"
          accessibilityLabel="Close profile"
        >
          <X size={28} color={APP_COLORS.ink} strokeWidth={2} />
        </TouchableOpacity>
      </View>
      <ScrollView
        ref={scrollViewRef}
        style={styles.container}
        contentContainerStyle={[
          styles.contentContainer,
          { paddingTop: 20 }
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >

      {/* Profile header */}
      <View ref={profileRef}>
        <ProfileHeader
          themedColors={cardTheme}
          userName={displayName}
          surgeryDate={effectiveSurgeryDate || undefined}
          injuries={injuries}
          mantra={mantraValue}
          friendCode={undefined}
          onEditAvatar={() => {}}
          onEditName={handleEditName}
          onEditSurgeryDate={handleEditSurgeryDate}
          onEditMantra={handleEditMantra}
          onShare={handleShare}
        />
      </View>

      {/* Privacy reassurance (on-device) */}
      {isFeatureEnabled('PRIVACY_DISCLAIMERS_IN_SETTINGS') && <PrivacyDisclaimer />}

      <View style={[styles.section, { marginTop: 4 }]}>
        <Text style={styles.sectionTitle}>Notifications</Text>
        <DailyRemindersCard />
      </View>

      {/* Recovery group */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recovery</Text>
        <View style={styles.group}>
          <TouchableOpacity
            style={styles.groupRow}
            onPress={handleEditSurgeryDate}
            accessibilityRole="button"
            accessibilityLabel="Edit surgery date"
          >
            <View style={styles.settingIconContainer}>
              <Calendar size={19} color={APP_COLORS.tealDeep} strokeWidth={2} />
            </View>
            <Text style={styles.settingLabel}>Surgery date</Text>
            <Text style={styles.rowValue}>{surgeryDateLabel}</Text>
            <ChevronRight size={18} color={APP_COLORS.inkFaint} strokeWidth={2.2} />
          </TouchableOpacity>
          <View style={styles.groupDivider} />
          <TouchableOpacity
            style={styles.groupRow}
            onPress={handleEditName}
            accessibilityRole="button"
            accessibilityLabel="Edit your name"
          >
            <View style={styles.settingIconContainer}>
              <User size={19} color={APP_COLORS.tealDeep} strokeWidth={2} />
            </View>
            <Text style={styles.settingLabel}>Your name</Text>
            <Text style={styles.rowValue}>{displayName || 'Not set'}</Text>
            <ChevronRight size={18} color={APP_COLORS.inkFaint} strokeWidth={2.2} />
          </TouchableOpacity>
          <View style={styles.groupDivider} />
          <TouchableOpacity
            style={styles.groupRow}
            onPress={handleEditMantra}
            accessibilityRole="button"
            accessibilityLabel="Edit daily mantra"
          >
            <View style={styles.settingIconContainer}>
              <Heart size={19} color={APP_COLORS.tealDeep} strokeWidth={2} />
            </View>
            <Text style={styles.settingLabel}>Daily mantra</Text>
            <ChevronRight size={18} color={APP_COLORS.inkFaint} strokeWidth={2.2} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Community</Text>
        <TouchableOpacity
          style={styles.settingItem}
          onPress={handleJoinCommunity}
          accessibilityRole="button"
          accessibilityLabel="Join our community on Discord"
        >
          <View style={styles.settingIconContainer}>
            <DiscordMarkIcon size={20} color="#5865F2" />
          </View>
          <View style={styles.settingContent}>
            <Text style={styles.settingLabel}>Join our community</Text>
            <Text style={styles.settingDescription}>
              Connect with others on the recovery journey
            </Text>
          </View>
          <ChevronRight size={18} color={APP_COLORS.inkFaint} strokeWidth={2.2} />
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>App</Text>

        <View style={styles.settingItem}>
          <View style={styles.settingIconContainer}>
            <BarChart2 size={20} color={APP_COLORS.tealDeep} strokeWidth={2} />
          </View>
          <View style={styles.settingContent}>
            <Text style={styles.settingLabel}>Anonymous usage stats</Text>
            <Text style={styles.settingDescription}>
              Never your health data
            </Text>
          </View>
          <Switch
            value={analyticsEnabled}
            onValueChange={setAnalyticsEnabled}
            trackColor={{ false: APP_COLORS.hairline, true: APP_COLORS.tealDeep }}
            thumbColor={APP_COLORS.white}
            ios_backgroundColor={APP_COLORS.hairline}
          />
        </View>

        <TouchableOpacity
          style={styles.settingItem}
          onPress={handleRestartTour}
          accessibilityRole="button"
          accessibilityLabel="Restart app tour"
        >
          <View style={styles.settingIconContainer}>
            <Map size={20} color={APP_COLORS.tealDeep} strokeWidth={2} />
          </View>
          <View style={styles.settingContent}>
            <Text style={styles.settingLabel}>App tour</Text>
            <Text style={styles.settingDescription}>
              Restart the app walkthrough
            </Text>
          </View>
          <ChevronRight size={18} color={APP_COLORS.inkFaint} strokeWidth={2.2} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingItem}
          onPress={handleRateApp}
          accessibilityRole="button"
          accessibilityLabel="Rate our app"
        >
          <View style={styles.settingIconContainer}>
            <Star size={20} color={APP_COLORS.tealDeep} strokeWidth={2} />
          </View>
          <View style={styles.settingContent}>
            <Text style={styles.settingLabel}>Rate our app</Text>
            <Text style={styles.settingDescription}>
              Help others discover us with a rating
            </Text>
          </View>
          <ChevronRight size={18} color={APP_COLORS.inkFaint} strokeWidth={2.2} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingItem}
          onPress={handleSendFeedback}
          accessibilityRole="button"
          accessibilityLabel="Send feedback"
        >
          <View style={styles.settingIconContainer}>
            <MessageSquare size={20} color={APP_COLORS.tealDeep} strokeWidth={2} />
          </View>
          <View style={styles.settingContent}>
            <Text style={styles.settingLabel}>Send feedback</Text>
            <Text style={styles.settingDescription}>
              Share your thoughts and help us improve
            </Text>
          </View>
          <ChevronRight size={18} color={APP_COLORS.inkFaint} strokeWidth={2.2} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingItem}
          onPress={handleLegal}
          accessibilityRole="button"
          accessibilityLabel="Open legal information"
        >
          <View style={styles.settingIconContainer}>
            <Scale size={20} color={APP_COLORS.tealDeep} strokeWidth={2} />
          </View>
          <View style={styles.settingContent}>
            <Text style={styles.settingLabel}>Legal</Text>
          </View>
          <ChevronRight size={18} color={APP_COLORS.inkFaint} strokeWidth={2.2} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingItem}
          onPress={handleAbout}
          accessibilityRole="button"
          accessibilityLabel="About app"
        >
          <View style={styles.settingIconContainer}>
            <HelpCircle size={20} color={APP_COLORS.tealDeep} strokeWidth={2} />
          </View>
          <View style={styles.settingContent}>
            <Text style={styles.settingLabel}>About</Text>
          </View>
          <ChevronRight size={18} color={APP_COLORS.inkFaint} strokeWidth={2.2} />
        </TouchableOpacity>

        {__DEV__ && isAdmin && (
          <TouchableOpacity
            style={styles.settingItem}
            onPress={handleAdminSetup}
            accessibilityRole="button"
            accessibilityLabel="Admin setup"
          >
            <View style={styles.settingIconContainer}>
              <Settings size={20} color={APP_COLORS.tealDeep} strokeWidth={2} />
            </View>
            <View style={styles.settingContent}>
              <Text style={styles.settingLabel}>Admin setup</Text>
              <Text style={styles.settingDescription}>
                Manage articles and system settings
              </Text>
            </View>
            <ChevronRight size={18} color={APP_COLORS.inkFaint} strokeWidth={2.2} />
          </TouchableOpacity>
        )}
      </View>

      {/* Danger */}
      <TouchableOpacity
        style={styles.dangerCard}
        onPress={handleResetApp}
        accessibilityRole="button"
        accessibilityLabel="Delete all data"
      >
        <View style={styles.dangerIcon}>
          <Trash2 size={19} color={APP_COLORS.coralText} strokeWidth={2} />
        </View>
        <View style={styles.settingContent}>
          <Text style={styles.dangerText}>Delete all data</Text>
          <Text style={styles.dangerSubtext}>Clears everything from this device</Text>
        </View>
      </TouchableOpacity>

      <Text style={styles.versionText}>Version {appConfig.expo.version}</Text>
      {/* Refs registered via TourRefRegistry */}
      </ScrollView>
      </AppBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: APP_COLORS.cream,
  },
  closeButtonContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
    alignItems: 'flex-start',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentContainer: {
    paddingHorizontal: 22,
    paddingBottom: 110,
  },
  section: {
    marginBottom: 18,
  },
  sectionTitle: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: APP_COLORS.inkMuted,
    marginLeft: 2,
    marginBottom: 8,
    marginTop: 6,
  },
  // Standalone card row
  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: APP_RADIUS.control,
    padding: 13,
    marginBottom: 10,
    minHeight: MIN_TAP_TARGET,
    boxShadow: '0 6px 16px -12px rgba(16, 44, 62, 0.24)',
  },
  // Grouped card (multiple rows + dividers)
  group: {
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: APP_RADIUS.control,
    overflow: 'hidden',
    boxShadow: '0 6px 16px -12px rgba(16, 44, 62, 0.24)',
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 15,
    minHeight: MIN_TAP_TARGET,
    gap: 13,
  },
  groupDivider: {
    height: 1,
    backgroundColor: APP_COLORS.creamWarm,
    marginLeft: 66,
  },
  rowValue: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 13.5,
    color: APP_COLORS.inkMuted,
    marginRight: 6,
  },
  settingIconContainer: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: APP_COLORS.mintWash,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 13,
  },
  settingContent: {
    flex: 1,
  },
  settingLabel: {
    flex: 1,
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 15,
    color: APP_COLORS.ink,
  },
  settingDescription: {
    fontFamily: APP_FONTS.sans,
    fontSize: 12.5,
    color: APP_COLORS.inkMuted,
    marginTop: 1,
  },
  // Danger
  dangerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: APP_COLORS.coralSoft,
    borderWidth: 1,
    borderColor: APP_COLORS.coralBorder,
    borderRadius: APP_RADIUS.control,
    padding: 13,
    marginTop: 8,
    minHeight: MIN_TAP_TARGET,
  },
  dangerIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: APP_COLORS.coralTile,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dangerText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 15,
    color: APP_COLORS.coralText,
  },
  dangerSubtext: {
    fontFamily: APP_FONTS.sans,
    fontSize: 12.5,
    color: APP_COLORS.coralSubText,
    marginTop: 1,
  },
  versionText: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 12,
    color: APP_COLORS.inkFaint,
    textAlign: 'center',
    marginTop: 14,
  },
});