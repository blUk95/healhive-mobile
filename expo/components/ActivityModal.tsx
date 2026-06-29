import React, { useEffect, useRef, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Pressable,
  Modal,
  Animated,
  Platform,
  AccessibilityInfo,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, RadialGradient, Stop, Circle } from "react-native-svg";
import { X, Gift, Shuffle, ArrowRight } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { APP_COLORS, APP_FONTS } from "@/constants/appTheme";
import { MIN_TAP_TARGET, getHitSlop } from "@/src/ui/layout";
import { logger } from "@/utils/logger";
import { getActivityAction } from "@/utils/activityNavigation";

interface ActivityModalProps {
  visible: boolean;
  activity: string | null;
  onClose: () => void;
  onShuffle: () => void;
  canShuffle: boolean;
  shufflesRemaining: number;
}

export const ActivityModal: React.FC<ActivityModalProps> = ({
  visible,
  activity,
  onClose,
  onShuffle,
  canShuffle,
  shufflesRemaining,
}) => {
  const router = useRouter();
  const enter = useRef(new Animated.Value(0)).current;

  const activityAction = activity ? getActivityAction(activity) : null;

  const triggerHaptic = useCallback(() => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  }, []);

  // Gentle reveal; re-fires when the suggestion changes (shuffle). Keeps the
  // haptic on reveal, drops the childish box-opening animation.
  useEffect(() => {
    let cancelled = false;
    if (!visible) {
      enter.setValue(0);
      return;
    }
    if (!activity) {
      // No task to show — ask the parent for one.
      onShuffle();
      return;
    }
    triggerHaptic();
    enter.setValue(0);
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) {
          enter.setValue(1);
        } else {
          Animated.timing(enter, {
            toValue: 1,
            duration: 320,
            useNativeDriver: true,
          }).start();
        }
      })
      .catch(() => enter.setValue(1));
    return () => {
      cancelled = true;
    };
  }, [visible, activity, enter, onShuffle, triggerHaptic]);

  const handleClose = useCallback(() => {
    triggerHaptic();
    onClose();
  }, [onClose, triggerHaptic]);

  const handleShuffle = useCallback(() => {
    if (!canShuffle) return;
    triggerHaptic();
    onShuffle();
  }, [canShuffle, onShuffle, triggerHaptic]);

  const handlePrimary = useCallback(() => {
    triggerHaptic();
    if (!activityAction) {
      onClose();
      return;
    }
    onClose();
    setTimeout(() => {
      try {
        router.push(activityAction.target as any);
      } catch (error) {
        logger.error("ActivityModal: Navigation error", error as any);
      }
    }, 300);
  }, [activityAction, onClose, router, triggerHaptic]);

  if (!visible || !activity) return null;

  const cardStyle = {
    opacity: enter,
    transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }],
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} accessibilityLabel="Dismiss" />
        <Animated.View style={[styles.cardWrapper, cardStyle]} pointerEvents="box-none">
          <LinearGradient
            colors={["#FCF6EC", "#F7E9D6"]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.card}
          >
            {/* soft orange corner glow */}
            <Svg style={styles.cornerGlow} width={150} height={150} viewBox="0 0 100 100" pointerEvents="none">
              <Defs>
                <RadialGradient id="nudgeGlow" cx="0.4" cy="0.4" r="0.7">
                  <Stop offset="0" stopColor="#F4A261" stopOpacity="0.4" />
                  <Stop offset="1" stopColor="#F4A261" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Circle cx="55" cy="42" r="46" fill="url(#nudgeGlow)" />
            </Svg>

            <TouchableOpacity
              style={styles.closeBtn}
              onPress={handleClose}
              hitSlop={getHitSlop()}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <X size={15} color={APP_COLORS.inkMuted} strokeWidth={2.2} />
            </TouchableOpacity>

            <LinearGradient
              colors={["#F4A261", "#E07A5F"]}
              start={{ x: 0.2, y: 0 }}
              end={{ x: 0.9, y: 1 }}
              style={styles.emblem}
            >
              <Gift size={34} color="#FFF6EC" strokeWidth={1.8} />
            </LinearGradient>

            <Text style={styles.eyebrow}>A SMALL NUDGE</Text>
            <Text style={styles.activityText}>{activity}</Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handlePrimary}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={activityAction ? activityAction.actionText : "Let's do it"}
            >
              <Text style={styles.primaryButtonText}>Let’s do it</Text>
              <ArrowRight size={18} color={APP_COLORS.cream} strokeWidth={2.4} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.secondaryButton, !canShuffle && styles.secondaryButtonDisabled]}
              onPress={handleShuffle}
              disabled={!canShuffle}
              activeOpacity={canShuffle ? 0.85 : 1}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canShuffle }}
              accessibilityLabel={`Something else, ${shufflesRemaining} left`}
            >
              <Shuffle size={17} color="#C07A45" strokeWidth={2} />
              <Text style={styles.secondaryButtonText}>
                Something else · {shufflesRemaining} left
              </Text>
            </TouchableOpacity>
          </LinearGradient>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 28,
    backgroundColor: "rgba(16,44,62,0.35)",
  },
  // Definite-width, centred wrapper so the card's width:"100%" (and the
  // percentage-width buttons inside it) resolve instead of collapsing —
  // without this the buttons render off-centre.
  cardWrapper: {
    width: "100%",
    alignItems: "center",
  },
  card: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 28,
    paddingTop: 28,
    paddingBottom: 24,
    paddingHorizontal: 24,
    overflow: "hidden",
    alignItems: "center",
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 22 },
    shadowOpacity: 0.34,
    shadowRadius: 40,
    elevation: 14,
  },
  cornerGlow: {
    position: "absolute",
    right: -30,
    top: -30,
  },
  closeBtn: {
    position: "absolute",
    top: 18,
    right: 18,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(16,44,62,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  emblem: {
    width: 74,
    height: 74,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
    shadowColor: "#E07A5F",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 22,
    elevation: 6,
  },
  eyebrow: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 11,
    letterSpacing: 1.6,
    color: APP_COLORS.orangeIcon,
    marginTop: 20,
  },
  activityText: {
    fontFamily: APP_FONTS.serifRegular,
    fontSize: 23,
    lineHeight: 31,
    color: APP_COLORS.ink,
    textAlign: "center",
    marginTop: 12,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    width: "100%",
    height: 54,
    marginTop: 24,
    borderRadius: 16,
    backgroundColor: APP_COLORS.teal,
    minHeight: MIN_TAP_TARGET,
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 6,
  },
  primaryButtonText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 16,
    color: APP_COLORS.cream,
  },
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    width: "100%",
    height: 50,
    marginTop: 11,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#E2A877",
    backgroundColor: "rgba(255,255,255,0.5)",
    minHeight: MIN_TAP_TARGET,
  },
  secondaryButtonDisabled: {
    opacity: 0.5,
  },
  secondaryButtonText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 15,
    color: "#C07A45",
  },
});
