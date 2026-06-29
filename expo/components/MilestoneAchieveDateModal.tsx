import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Pressable,
  StyleSheet,
  Platform,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Check } from 'lucide-react-native';
import { APP_COLORS, APP_FONTS } from '@/constants/appTheme';
import { MIN_TAP_TARGET } from '@/src/ui/layout';
import type { Milestone } from '@/types';
import {
  milestoneDateToLocalISO,
  milestonePickerInitialDate,
} from '@/utils/milestoneDate';
import { getLocalDateKey } from '@/utils/date';

export type MilestoneAchieveDateModalMode = 'complete' | 'edit';

export interface MilestoneAchieveDateModalProps {
  visible: boolean;
  mode: MilestoneAchieveDateModalMode;
  milestone: Milestone | null;
  /** Recovery day number for the "Today" option (e.g. "Day 12"). */
  daysSinceSurgery?: number;
  onDismiss: () => void;
  /** Called with calendar ISO (YYYY-MM-DD) when the user confirms completion. */
  onConfirmComplete: (dateAchieved: string | null) => void;
  onSaveEdit: (dateAchieved: string | null) => void;
  onUncomplete: () => void;
}

type DateOption = 'today' | 'another';

export function MilestoneAchieveDateModal({
  visible,
  mode,
  milestone,
  daysSinceSurgery,
  onDismiss,
  onConfirmComplete,
  onSaveEdit,
  onUncomplete,
}: MilestoneAchieveDateModalProps) {
  const insets = useSafeAreaInsets();
  const [option, setOption] = useState<DateOption>('today');
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [showAndroidPicker, setShowAndroidPicker] = useState(false);

  useEffect(() => {
    if (!visible || !milestone) return;
    const initial = milestonePickerInitialDate(milestone);
    const isToday = getLocalDateKey(initial) === getLocalDateKey();
    // Editing an existing past date opens on "Another day"; otherwise default Today.
    setOption(mode === 'edit' && milestone.dateAchieved && !isToday ? 'another' : 'today');
    setSelectedDate(initial);
    setShowAndroidPicker(false);
  }, [visible, milestone, mode]);

  const handleDateChange = (_event: unknown, date?: Date) => {
    if (Platform.OS === 'android') setShowAndroidPicker(false);
    if (date) setSelectedDate(date);
  };

  const resolveDate = (): string =>
    option === 'today'
      ? milestoneDateToLocalISO(new Date())
      : milestoneDateToLocalISO(selectedDate);

  const handlePrimary = () => {
    const iso = resolveDate();
    if (mode === 'complete') {
      onConfirmComplete(iso);
    } else {
      onSaveEdit(iso);
    }
    onDismiss();
  };

  const promptUncomplete = () => {
    Alert.alert(
      'Mark not done?',
      "This will clear this milestone's completion.",
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark not done',
          style: 'destructive',
          onPress: () => {
            onUncomplete();
            onDismiss();
          },
        },
      ]
    );
  };

  if (!milestone) return null;

  const dayLabel =
    typeof daysSinceSurgery === 'number' && daysSinceSurgery >= 0
      ? `Day ${daysSinceSurgery}`
      : 'Today';
  const anotherSub =
    option === 'another'
      ? selectedDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
      : 'Pick a date';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onDismiss}>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onDismiss} accessibilityLabel="Dismiss" />
        <LinearGradient
          colors={['#FCF6EC', '#F6ECDD']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}
        >
          <View style={styles.handle} />

          <View style={styles.headerBlock}>
            <Text style={styles.eyebrow}>{milestone.title.toUpperCase()}</Text>
            <Text style={styles.title}>When did you reach this?</Text>
          </View>

          <View style={styles.optionsRow}>
            <TouchableOpacity
              style={[styles.optionTile, option === 'today' && styles.optionTileSelected]}
              onPress={() => setOption('today')}
              activeOpacity={0.85}
              accessibilityRole="radio"
              accessibilityState={{ selected: option === 'today' }}
            >
              <Text style={styles.optionTitle}>Today</Text>
              <Text style={[styles.optionSub, option === 'today' && styles.optionSubSelected]}>
                {dayLabel}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.optionTile, option === 'another' && styles.optionTileSelected]}
              onPress={() => {
                setOption('another');
                if (Platform.OS === 'android') setShowAndroidPicker(true);
              }}
              activeOpacity={0.85}
              accessibilityRole="radio"
              accessibilityState={{ selected: option === 'another' }}
            >
              <Text style={styles.optionTitle}>Another day</Text>
              <Text style={[styles.optionSub, option === 'another' && styles.optionSubSelected]}>
                {anotherSub}
              </Text>
            </TouchableOpacity>
          </View>

          {option === 'another' && Platform.OS === 'ios' && (
            <View style={styles.pickerWrap}>
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display="inline"
                themeVariant="light"
                accentColor={APP_COLORS.terracotta}
                maximumDate={new Date()}
                onChange={handleDateChange}
                style={styles.picker}
              />
            </View>
          )}
          {option === 'another' && Platform.OS === 'android' && showAndroidPicker && (
            <DateTimePicker
              value={selectedDate}
              mode="date"
              display="default"
              maximumDate={new Date()}
              onChange={handleDateChange}
            />
          )}

          <TouchableOpacity style={styles.primaryButton} onPress={handlePrimary} activeOpacity={0.85}>
            <Check size={18} color={APP_COLORS.cream} strokeWidth={2.2} />
            <Text style={styles.primaryButtonText}>
              {mode === 'complete' ? 'Mark as reached' : 'Save date'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelLink}
            onPress={mode === 'edit' ? promptUncomplete : onDismiss}
            accessibilityRole="button"
          >
            <Text style={[styles.cancelText, mode === 'edit' && styles.uncompleteText]}>
              {mode === 'edit' ? 'Mark as not done yet' : 'Not yet — cancel'}
            </Text>
          </TouchableOpacity>
        </LinearGradient>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(16,44,62,0.32)',
  },
  sheet: {
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingTop: 14,
    paddingHorizontal: 24,
    shadowColor: '#102C3E',
    shadowOffset: { width: 0, height: -16 },
    shadowOpacity: 0.32,
    shadowRadius: 44,
    elevation: 16,
  },
  handle: {
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#D9CCB8',
    alignSelf: 'center',
    marginBottom: 20,
  },
  headerBlock: {
    alignItems: 'center',
  },
  eyebrow: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 13,
    letterSpacing: 0.3,
    color: '#0F7A6B',
    textAlign: 'center',
  },
  title: {
    fontFamily: APP_FONTS.serif,
    fontSize: 27,
    color: APP_COLORS.ink,
    marginTop: 8,
    textAlign: 'center',
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 11,
    marginTop: 22,
  },
  optionTile: {
    flex: 1,
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 16,
    paddingVertical: 15,
    paddingHorizontal: 12,
    alignItems: 'center',
    minHeight: MIN_TAP_TARGET,
  },
  optionTileSelected: {
    backgroundColor: '#FBEEDF',
    borderWidth: 2,
    borderColor: APP_COLORS.terracotta,
  },
  optionTitle: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 16,
    color: APP_COLORS.ink,
  },
  optionSub: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 12,
    color: APP_COLORS.inkFaint,
    marginTop: 2,
  },
  optionSubSelected: {
    color: '#C07A45',
  },
  pickerWrap: {
    marginTop: 14,
  },
  picker: {
    width: '100%',
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    height: 54,
    marginTop: 20,
    borderRadius: 16,
    backgroundColor: APP_COLORS.teal,
    minHeight: MIN_TAP_TARGET,
    shadowColor: '#102C3E',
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
  cancelLink: {
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 4,
  },
  cancelText: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 14,
    color: APP_COLORS.inkFaint,
  },
  uncompleteText: {
    color: APP_COLORS.coralText,
  },
});
