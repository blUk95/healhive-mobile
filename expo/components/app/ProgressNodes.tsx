import React, { useState, useCallback, useMemo } from "react";
import { StyleSheet, Text, View, TouchableOpacity, Platform } from "react-native";
import * as Haptics from "expo-haptics";
import { useStore } from "@/store";
import { Milestone } from "@/types";
import { logger } from "@/utils/logger";
import { MilestoneAchieveDateModal } from "@/components/MilestoneAchieveDateModal";
import { APP_COLORS, APP_FONTS } from "@/constants/appTheme";
import { MIN_TAP_TARGET } from "@/src/ui/layout";

interface ProgressNodesProps {
  milestones: Milestone[];
  daysSinceSurgery: number;
  onMilestoneCompleted?: (milestone: Milestone, daysSinceSurgery: number) => void;
}

type NodeState = "done" | "current" | "future";

/**
 * Horizontal milestone "node" strip (the design-system node motif). Done =
 * terracotta fill, current = paper fill + terracotta ring + halo, future =
 * mint. Connectors after a completed node are terracotta, else mint-soft.
 *
 * Nodes stay interactive: tapping one opens the same achieve-date modal and
 * uses the same store actions as the legacy MilestoneProgress rows, so the
 * completion + celebration flow is preserved.
 */
export const ProgressNodes: React.FC<ProgressNodesProps> = ({
  milestones,
  daysSinceSurgery,
  onMilestoneCompleted,
}) => {
  const { completeMilestoneWithDate, updateMilestone, toggleMilestone } = useStore();
  const [achieveModal, setAchieveModal] = useState<{
    visible: boolean;
    mode: "complete" | "edit";
    milestone: Milestone;
  } | null>(null);

  const firstIncompleteId = useMemo(
    () => milestones.find((m) => !m.completed)?.id,
    [milestones]
  );

  const stateFor = useCallback(
    (m: Milestone): NodeState => {
      if (m.completed) return "done";
      if (m.id === firstIncompleteId) return "current";
      return "future";
    },
    [firstIncompleteId]
  );

  const handlePress = useCallback(
    (m: Milestone) => {
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      setAchieveModal({ visible: true, mode: m.completed ? "edit" : "complete", milestone: m });
    },
    []
  );

  const closeAchieveModal = useCallback(() => setAchieveModal(null), []);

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

  return (
    <>
      <View style={styles.row}>
        {milestones.map((m, i) => {
          const state = stateFor(m);
          const isLast = i === milestones.length - 1;
          const connectorDone = state === "done";
          return (
            <React.Fragment key={m.id}>
              <TouchableOpacity
                style={styles.nodeCol}
                onPress={() => handlePress(m)}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 4, right: 4 }}
                accessibilityRole="button"
                accessibilityState={{ checked: state === "done" }}
                accessibilityLabel={
                  m.completed ? `${m.title}, completed` : `Mark ${m.title} complete`
                }
              >
                <View
                  style={[
                    styles.node,
                    state === "done" && styles.nodeDone,
                    state === "current" && styles.nodeCurrent,
                    state === "future" && styles.nodeFuture,
                  ]}
                />
                <Text
                  style={[styles.label, state === "current" && styles.labelCurrent]}
                  numberOfLines={2}
                >
                  {m.title}
                </Text>
              </TouchableOpacity>
              {!isLast && (
                <View
                  style={[
                    styles.connector,
                    { backgroundColor: connectorDone ? APP_COLORS.terracotta : APP_COLORS.mintSoft },
                  ]}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>

      {achieveModal?.milestone ? (
        <MilestoneAchieveDateModal
          visible={achieveModal.visible}
          mode={achieveModal.mode}
          milestone={achieveModal.milestone}
          daysSinceSurgery={daysSinceSurgery}
          onDismiss={closeAchieveModal}
          onConfirmComplete={handleConfirmComplete}
          onSaveEdit={handleSaveEdit}
          onUncomplete={handleUncomplete}
        />
      ) : null}
    </>
  );
};

const NODE_SIZE = 16;

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  nodeCol: {
    width: 62,
    alignItems: "center",
    gap: 6,
    minHeight: MIN_TAP_TARGET,
  },
  node: {
    width: NODE_SIZE,
    height: NODE_SIZE,
    borderRadius: NODE_SIZE / 2,
  },
  nodeDone: {
    backgroundColor: APP_COLORS.terracotta,
  },
  nodeCurrent: {
    backgroundColor: APP_COLORS.paper,
    borderWidth: 3,
    borderColor: APP_COLORS.terracotta,
    // halo
    shadowColor: APP_COLORS.terracotta,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 4,
  },
  nodeFuture: {
    backgroundColor: APP_COLORS.mint,
  },
  connector: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    marginTop: NODE_SIZE / 2 - 1.5,
  },
  label: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 10,
    lineHeight: 12,
    textAlign: "center",
    color: APP_COLORS.inkSecondary,
  },
  labelCurrent: {
    fontFamily: APP_FONTS.sansBold,
    color: APP_COLORS.ink,
  },
});
