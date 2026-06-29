import React, { useState, useCallback } from "react";
import { StyleSheet, Text, View, TouchableOpacity, Platform } from "react-native";
import { COLORS, getThemedColors } from "@/constants/colors";
import { useStore } from "@/store";
import { Milestone } from "@/types";
import { CheckCircle2, CircleDashed } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { logger } from "@/utils/logger";
import { MilestoneAchieveDateModal } from "@/components/MilestoneAchieveDateModal";
import { formatMilestoneAchievedOnLabel } from "@/utils/milestoneDate";

interface MilestoneProgressProps {
  milestone: Milestone;
  daysSinceSurgery: number;
  onMilestoneCompleted?: (milestone: Milestone, daysSinceSurgery: number) => void;
}

export const MilestoneProgress: React.FC<MilestoneProgressProps> = ({ 
  milestone, 
  daysSinceSurgery,
  onMilestoneCompleted
}) => {
  const { completeMilestoneWithDate, updateMilestone, toggleMilestone } = useStore();
  const themedColors = getThemedColors();
  const [achieveModal, setAchieveModal] = useState<{
    visible: boolean;
    mode: "complete" | "edit";
    milestone: Milestone;
  } | null>(null);

  const openAchieveModal = useCallback((m: Milestone, mode: "complete" | "edit") => {
    setAchieveModal({ visible: true, mode, milestone: m });
  }, []);

  const closeAchieveModal = useCallback(() => {
    setAchieveModal(null);
  }, []);

  const handleToggle = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    if (milestone.completed) {
      openAchieveModal(milestone, "edit");
      return;
    }
    openAchieveModal(milestone, "complete");
  };

  const handleConfirmComplete = useCallback(
    (dateAchieved: string | null) => {
      if (!achieveModal?.milestone) return;
      const id = achieveModal.milestone.id;
      completeMilestoneWithDate(id, dateAchieved);
      if (onMilestoneCompleted) {
        setTimeout(() => {
          const fresh = useStore.getState().milestones.find((x) => x.id === id);
          if (fresh) {
            logger.info("Triggering milestone celebration", {
              milestoneId: fresh.id,
              milestoneTitle: fresh.title,
              daysSinceSurgery,
            });
            onMilestoneCompleted(fresh, daysSinceSurgery);
          }
        }, 120);
      }
    },
    [achieveModal?.milestone, completeMilestoneWithDate, daysSinceSurgery, onMilestoneCompleted]
  );

  const handleSaveEdit = useCallback(
    (dateAchieved: string | null) => {
      if (!achieveModal?.milestone) return;
      updateMilestone(achieveModal.milestone.id, { dateAchieved });
    },
    [achieveModal?.milestone, updateMilestone]
  );

  const handleUncomplete = useCallback(() => {
    if (!achieveModal?.milestone) return;
    toggleMilestone(achieveModal.milestone.id);
  }, [achieveModal?.milestone, toggleMilestone]);

  const achievedLabel = formatMilestoneAchievedOnLabel(milestone);

  return (
    <>
    <TouchableOpacity 
      style={[
        styles.container,
        milestone.completed && styles.completedContainer
      ]}
      onPress={handleToggle}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        {milestone.completed ? (
          <CheckCircle2 size={24} color={themedColors.themeDark} />
        ) : (
          <CircleDashed size={24} color={COLORS.textSecondary} />
        )}
      </View>
      
      <View style={styles.content}>
        <Text style={[
          styles.title,
          milestone.completed && styles.completedTitle
        ]}>
          {milestone.title}
        </Text>
        {achievedLabel ? (
          <Text style={styles.completedDate}>{achievedLabel}</Text>
        ) : null}
      </View>
    </TouchableOpacity>

    {achieveModal?.milestone ? (
      <MilestoneAchieveDateModal
        visible={achieveModal.visible}
        mode={achieveModal.mode}
        milestone={achieveModal.milestone}
        onDismiss={closeAchieveModal}
        onConfirmComplete={handleConfirmComplete}
        onSaveEdit={handleSaveEdit}
        onUncomplete={handleUncomplete}
      />
    ) : null}
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  completedContainer: {
    backgroundColor: 'rgba(56, 161, 105, 0.2)',
  },
  iconContainer: {
    marginRight: 16,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: "500",
    color: COLORS.text,
    flex: 1,
    flexWrap: 'wrap',
  },
  completedTitle: {
    textDecorationLine: "line-through",
    color: COLORS.text,
  },
  completedDate: {
    fontSize: 12,
    color: COLORS.text,
    marginTop: 4,
    fontStyle: "italic",
  },
});