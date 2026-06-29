import { useState, useRef, useCallback, useMemo } from "react";
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Alert } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAnalytics } from "@/utils/analytics";
import { MIN_TAP_TARGET, getHitSlop } from "@/src/ui/layout";
import { useStore } from "@/store";
import { APP_COLORS, APP_FONTS, APP_RADIUS } from "@/constants/appTheme";
import { getDaysSinceSurgery } from "@/utils/date";
import {
  Plus,
  ArrowLeft,
  Calendar,
  Footprints,
  Briefcase,
  Car,
  Dumbbell,
  Moon,
  Bath,
  Utensils,
  Stethoscope,
  Sprout,
  Shirt,
  Flag,
  type LucideIcon,
} from "lucide-react-native";
import Swipeable from "react-native-gesture-handler/Swipeable";
import { AppBackground } from "@/components/app/AppBackground";
import { MilestoneCelebration } from "@/components/MilestoneCelebration";
import { MilestoneAchieveDateModal } from "@/components/MilestoneAchieveDateModal";
import { Milestone } from "@/types";
import {
  formatMilestoneReachedLabel,
  milestoneEffectiveAchievedAt,
} from "@/utils/milestoneDate";
import { getMostRecentSurgery, resolveEntryType } from "@/types/injuries";

type NodeState = "reached" | "next" | "upcoming";

/** Small rounded icon tile glyph for a milestone, picked from its title. */
function milestoneIconFor(title: string): LucideIcon {
  const t = title.toLowerCase();
  if (/walk|step|move|stand/.test(t)) return Footprints;
  if (/work|office|job|desk/.test(t)) return Briefcase;
  if (/driv|car/.test(t)) return Car;
  if (/exercis|gym|workout|lift|weight|strong|stronger/.test(t)) return Dumbbell;
  if (/sleep|rest|night/.test(t)) return Moon;
  if (/dress|cloth|change/.test(t)) return Shirt;
  if (/shower|bath|wash/.test(t)) return Bath;
  if (/eat|food|meal|cook|drink/.test(t)) return Utensils;
  if (/follow|appoint|doctor|check|review|scan/.test(t)) return Calendar;
  if (/pain|med|heal|recov|grow/.test(t)) return Sprout;
  if (/week|month|day/.test(t)) return Stethoscope;
  return Flag;
}

const TILE = {
  reached: { bg: "#FBEEDF", icon: "#C07A45" },
  next: { bg: "#DCEFE7", icon: "#0F7A6B" },
  upcoming: { bg: "#EDF4F0", icon: "#6E9A8E" },
} as const;

export default function MilestonesScreen() {
  const router = useRouter();
  const {
    surgeryDate,
    injuries,
    milestones,
    toggleMilestone,
    completeMilestoneWithDate,
    updateMilestone,
    removeMilestone,
  } = useStore();
  const { capture, EVENTS } = useAnalytics();
  const mostRecentSurgery = useMemo(() => getMostRecentSurgery(injuries), [injuries]);
  const recoveryEntryType = resolveEntryType(mostRecentSurgery);
  const effectiveSurgeryDate = mostRecentSurgery?.date ?? surgeryDate;
  const daysSinceSurgery = effectiveSurgeryDate ? getDaysSinceSurgery(effectiveSurgeryDate) : 0;

  const [celebrationData, setCelebrationData] = useState<{
    visible: boolean;
    milestone: Milestone | null;
    daysSinceSurgery: number;
  }>({ visible: false, milestone: null, daysSinceSurgery: 0 });

  const [achieveModal, setAchieveModal] = useState<{
    visible: boolean;
    mode: "complete" | "edit";
    milestone: Milestone;
  } | null>(null);

  const milestonesListRef = useRef<React.ElementRef<typeof View>>(null);
  const [isSwipeInProgress, setIsSwipeInProgress] = useState(false);

  const closeAchieveModal = useCallback(() => setAchieveModal(null), []);

  const handleToggleMilestone = (id: string) => {
    if (isSwipeInProgress) return;
    const milestone = milestones.find((m) => m.id === id);
    if (!milestone) return;
    setAchieveModal({
      visible: true,
      mode: milestone.completed ? "edit" : "complete",
      milestone,
    });
  };

  const handleConfirmCompleteAchieve = useCallback(
    (dateAchieved: string | null) => {
      if (!achieveModal?.milestone) return;
      const id = achieveModal.milestone.id;
      completeMilestoneWithDate(id, dateAchieved);
      capture(EVENTS.MILESTONE_COMPLETED);
      const fresh = useStore.getState().milestones.find((x) => x.id === id);
      if (fresh) {
        setCelebrationData({ visible: true, milestone: fresh, daysSinceSurgery });
      }
    },
    [achieveModal?.milestone, completeMilestoneWithDate, daysSinceSurgery, capture, EVENTS]
  );

  const handleSaveAchieveEdit = useCallback(
    (dateAchieved: string | null) => {
      if (!achieveModal?.milestone) return;
      updateMilestone(achieveModal.milestone.id, { dateAchieved });
    },
    [achieveModal?.milestone, updateMilestone]
  );

  const handleUncompleteAchieve = useCallback(() => {
    if (!achieveModal?.milestone) return;
    toggleMilestone(achieveModal.milestone.id);
  }, [achieveModal?.milestone, toggleMilestone]);

  const handleCloseCelebration = () => {
    setCelebrationData({ visible: false, milestone: null, daysSinceSurgery: 0 });
  };

  const handleAddMilestone = () => {
    router.push("/add-milestone");
  };

  const renderRightActions = (id: string) => (
    <TouchableOpacity
      style={styles.deleteAction}
      onPress={() => {
        Alert.alert(
          "Delete Milestone",
          "Are you sure you want to delete this milestone?",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: () => removeMilestone(id) },
          ]
        );
      }}
    >
      <Text style={styles.deleteActionText}>Delete</Text>
    </TouchableOpacity>
  );

  const validMilestones = milestones.filter((m) => m && m.id && m.title);

  // Timeline order: reached first (oldest → newest), then the rest in list order.
  // This makes the connector flow terracotta down to the last reached node.
  const ordered = useMemo(() => {
    const achievedTime = (m: Milestone) => {
      const raw = milestoneEffectiveAchievedAt(m);
      return raw ? new Date(raw).getTime() : 0;
    };
    const reached = validMilestones
      .filter((m) => m.completed)
      .sort((a, b) => achievedTime(a) - achievedTime(b));
    const rest = validMilestones.filter((m) => !m.completed);
    return [...reached, ...rest];
  }, [validMilestones]);

  const firstIncompleteId = ordered.find((m) => !m.completed)?.id;
  const stateFor = (m: Milestone): NodeState =>
    m.completed ? "reached" : m.id === firstIncompleteId ? "next" : "upcoming";

  const reachedCount = validMilestones.filter((m) => m.completed).length;
  const surgeryStatLabel = recoveryEntryType === "injury" ? "days since injury" : "days since surgery";

  return (
    <AppBackground glowColor="#D08C60" glowOpacity={0.14} glow={{ cx: 240, cy: 130, rx: 240, ry: 150 }}>
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.7}
            hitSlop={getHitSlop()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={22} color={APP_COLORS.ink} strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Recovery milestones</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.contentContainer}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* summary tiles */}
          <View style={styles.summaryRow}>
            {effectiveSurgeryDate ? (
              <View style={styles.statTile}>
                <Text style={styles.statValue}>{daysSinceSurgery}</Text>
                <Text style={styles.statLabel}>{surgeryStatLabel}</Text>
              </View>
            ) : null}
            <View style={styles.statTile}>
              <Text style={styles.statValue}>
                <Text style={styles.statValueReached}>{reachedCount}</Text>
                <Text style={styles.statValueTotal}> / {validMilestones.length}</Text>
              </Text>
              <Text style={styles.statLabel}>milestones reached</Text>
            </View>
          </View>

          {/* timeline */}
          <View ref={milestonesListRef}>
            {ordered.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>
                  You have not added any milestones yet. Add your first recovery milestone to track your progress.
                </Text>
              </View>
            ) : (
              ordered.map((milestone, index) => {
                const state = stateFor(milestone);
                const prev = ordered[index - 1];
                const isFirst = index === 0;
                const isLast = index === ordered.length - 1;
                const topColor = isFirst
                  ? "transparent"
                  : prev?.completed
                  ? APP_COLORS.terracotta
                  : APP_COLORS.mintSoft;
                const bottomColor = isLast
                  ? "transparent"
                  : milestone.completed
                  ? APP_COLORS.terracotta
                  : APP_COLORS.mintSoft;
                const Icon = milestoneIconFor(milestone.title);
                const tile = TILE[state];
                const reachedLabel =
                  state === "reached" ? formatMilestoneReachedLabel(milestone, effectiveSurgeryDate) : null;

                return (
                  <View key={milestone.id} style={styles.row}>
                    {/* node + connector column */}
                    <View style={styles.nodeCol}>
                      <View style={[styles.connectorTop, { backgroundColor: topColor }]} />
                      <View style={[styles.connectorBottom, { backgroundColor: bottomColor }]} />
                      <View
                        style={[
                          styles.nodeRing,
                          state === "reached" && styles.nodeRingReached,
                          state === "next" && styles.nodeRingNext,
                          state === "upcoming" && styles.nodeRingUpcoming,
                        ]}
                      >
                        <View
                          style={[
                            styles.dot,
                            state === "reached" && styles.dotReached,
                            state === "next" && styles.dotNext,
                            state === "upcoming" && styles.dotUpcoming,
                          ]}
                        />
                      </View>
                    </View>

                    {/* card */}
                    <Swipeable
                      containerStyle={styles.swipeContainer}
                      renderRightActions={() => renderRightActions(milestone.id)}
                      onSwipeableOpen={() => setIsSwipeInProgress(true)}
                      onSwipeableClose={() => setIsSwipeInProgress(false)}
                    >
                      <TouchableOpacity
                        style={[
                          styles.card,
                          state === "next" && styles.cardNext,
                          state === "upcoming" && styles.cardUpcoming,
                        ]}
                        onPress={() => handleToggleMilestone(milestone.id)}
                        activeOpacity={0.8}
                        accessibilityRole="button"
                        accessibilityLabel={
                          state === "reached"
                            ? `${milestone.title}, reached`
                            : state === "next"
                            ? `${milestone.title}, next up, tap to mark reached`
                            : milestone.title
                        }
                      >
                        <View style={[styles.iconTile, { backgroundColor: tile.bg }]}>
                          <Icon size={17} color={tile.icon} strokeWidth={2} />
                        </View>
                        <View style={styles.cardBody}>
                          <Text
                            style={[styles.cardTitle, state === "upcoming" && styles.cardTitleUpcoming]}
                            numberOfLines={2}
                          >
                            {milestone.title}
                          </Text>
                          {state === "reached" && reachedLabel ? (
                            <Text style={styles.cardSubReached}>{reachedLabel}</Text>
                          ) : null}
                          {state === "next" ? (
                            <Text style={styles.cardSubNext}>Next up · tap when you’re there</Text>
                          ) : null}
                        </View>
                      </TouchableOpacity>
                    </Swipeable>
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>

        <TouchableOpacity
          style={styles.fab}
          onPress={handleAddMilestone}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Add new milestone"
          hitSlop={getHitSlop()}
        >
          <Plus size={26} color={APP_COLORS.cream} strokeWidth={2.4} />
        </TouchableOpacity>

        {celebrationData.milestone && effectiveSurgeryDate && (
          <MilestoneCelebration
            visible={celebrationData.visible}
            milestone={celebrationData.milestone}
            daysSinceSurgery={celebrationData.daysSinceSurgery}
            surgeryDate={effectiveSurgeryDate}
            entryType={recoveryEntryType}
            onClose={handleCloseCelebration}
          />
        )}

        {achieveModal?.milestone ? (
          <MilestoneAchieveDateModal
            visible={achieveModal.visible}
            mode={achieveModal.mode}
            milestone={achieveModal.milestone}
            daysSinceSurgery={daysSinceSurgery}
            onDismiss={closeAchieveModal}
            onConfirmComplete={handleConfirmCompleteAchieve}
            onSaveEdit={handleSaveAchieveEdit}
            onUncomplete={handleUncompleteAchieve}
          />
        ) : null}
      </SafeAreaView>
    </AppBackground>
  );
}

const NODE = 18;
const RING = 26;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  contentContainer: {
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 120,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 10,
  },
  backButton: {
    width: 34,
    height: 34,
    minWidth: MIN_TAP_TARGET,
    minHeight: MIN_TAP_TARGET,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontFamily: APP_FONTS.sansBold,
    fontSize: 17,
    color: APP_COLORS.ink,
  },
  headerSpacer: {
    width: MIN_TAP_TARGET,
  },

  // summary
  summaryRow: {
    flexDirection: "row",
    gap: 11,
    marginBottom: 18,
  },
  statTile: {
    flex: 1,
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 14,
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  statValue: {
    fontFamily: APP_FONTS.serif,
    fontSize: 26,
    color: APP_COLORS.ink,
    lineHeight: 28,
  },
  statValueReached: {
    fontFamily: APP_FONTS.serif,
    color: APP_COLORS.terracotta,
  },
  statValueTotal: {
    fontFamily: APP_FONTS.serif,
    fontSize: 18,
    color: "#C5B7A3",
  },
  statLabel: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 12,
    color: APP_COLORS.inkMuted,
    marginTop: 4,
  },

  // timeline rows
  row: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  nodeCol: {
    width: 34,
    position: "relative",
  },
  connectorTop: {
    position: "absolute",
    left: 15.5,
    top: 0,
    height: "50%",
    width: 3,
    borderRadius: 2,
  },
  connectorBottom: {
    position: "absolute",
    left: 15.5,
    top: "50%",
    bottom: 0,
    width: 3,
    borderRadius: 2,
  },
  nodeRing: {
    position: "absolute",
    top: "50%",
    left: (34 - RING) / 2,
    marginTop: -RING / 2,
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
    elevation: 2,
  },
  nodeRingReached: {
    backgroundColor: APP_COLORS.cream,
  },
  nodeRingNext: {
    backgroundColor: "#FBEAD9",
  },
  nodeRingUpcoming: {
    backgroundColor: APP_COLORS.cream,
  },
  dot: {
    width: NODE,
    height: NODE,
    borderRadius: NODE / 2,
  },
  dotReached: {
    backgroundColor: APP_COLORS.terracotta,
  },
  dotNext: {
    backgroundColor: APP_COLORS.paper,
    borderWidth: 3,
    borderColor: APP_COLORS.terracotta,
  },
  dotUpcoming: {
    backgroundColor: APP_COLORS.mint,
  },

  // cards
  swipeContainer: {
    flex: 1,
    marginVertical: 7,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 15,
    paddingVertical: 11,
    paddingHorizontal: 14,
    minHeight: 58,
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.09,
    shadowRadius: 13,
    elevation: 2,
  },
  cardNext: {
    borderWidth: 1.5,
    borderColor: "#E2A877",
    shadowColor: APP_COLORS.terracotta,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 5,
  },
  cardUpcoming: {
    backgroundColor: "rgba(254,250,245,0.6)",
    shadowOpacity: 0,
    elevation: 0,
  },
  iconTile: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    flex: 1,
  },
  cardTitle: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 15,
    color: APP_COLORS.ink,
  },
  cardTitleUpcoming: {
    color: APP_COLORS.inkSecondary,
  },
  cardSubReached: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 12,
    color: "#C07A45",
    marginTop: 1,
  },
  cardSubNext: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 12,
    color: "#0F7A6B",
    marginTop: 1,
  },

  // empty
  emptyState: {
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: APP_RADIUS.card,
    padding: 20,
    alignItems: "center",
  },
  emptyStateText: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 15,
    color: APP_COLORS.inkMuted,
    textAlign: "center",
    lineHeight: 22,
  },

  // FAB
  fab: {
    position: "absolute",
    bottom: 30,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: APP_COLORS.teal,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#102C3E",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.5,
    shadowRadius: 22,
    elevation: 8,
  },
  deleteAction: {
    backgroundColor: APP_COLORS.coral,
    justifyContent: "center",
    alignItems: "center",
    width: 80,
    height: "100%",
    borderTopRightRadius: 15,
    borderBottomRightRadius: 15,
  },
  deleteActionText: {
    color: APP_COLORS.white,
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 15,
  },
});
