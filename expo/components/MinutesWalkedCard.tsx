import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Footprints } from 'lucide-react-native';

import { SPACING } from '@/src/ui/spacing';
import { TYPOGRAPHY } from '@/src/ui/typography';
import { getHitSlop, MIN_TAP_TARGET } from '@/src/ui/layout';
import { COLORS } from '@/constants/colors';
import { APP_COLORS, APP_FONTS } from '@/constants/appTheme';
import { useStore } from '@/store';
import { selectTodaysWalk } from '@/store/slices/walkSlice';

export const MinutesWalkedCard: React.FC = () => {
  const router = useRouter();
  const addOrUpdateTodaysWalk = useStore((s) => s.addOrUpdateTodaysWalk);
  const todaysWalk = useStore(selectTodaysWalk);

  const [value, setValue] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  const hasLogged = !!todaysWalk;
  const showEdit = !hasLogged || isEditing;

  const handleStartEdit = () => {
    setValue(todaysWalk ? String(todaysWalk.minutes) : '');
    setIsEditing(true);
  };

  const handleSave = () => {
    const minutes = parseInt(value, 10);
    if (Number.isNaN(minutes) || minutes <= 0) return;
    addOrUpdateTodaysWalk(minutes);
    setValue('');
    setIsEditing(false);
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.iconTile}>
            <Footprints size={18} color={APP_COLORS.orangeIcon} strokeWidth={2} />
          </View>
          <Text style={styles.title}>Minutes active today</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/minutes-active')}
          accessibilityRole="button"
          accessibilityLabel="See all minutes active"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.seeAll}>See all</Text>
        </TouchableOpacity>
      </View>

      {showEdit ? (
        <View style={styles.bar}>
          <TextInput
            style={styles.barInput}
            placeholder="e.g. 20"
            placeholderTextColor={COLORS.textLight}
            keyboardType="number-pad"
            value={value}
            onChangeText={(text) => setValue(text.replace(/[^0-9]/g, ''))}
            maxLength={4}
            returnKeyType="done"
            accessibilityLabel="Minutes active today"
          />
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSave}
            hitSlop={getHitSlop()}
            accessibilityRole="button"
            accessibilityLabel={hasLogged ? 'Update minutes active' : 'Save minutes active'}
          >
            <Text style={styles.saveButtonText}>{hasLogged ? 'Update' : 'Save'}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity
          style={styles.bar}
          onPress={handleStartEdit}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Edit minutes active"
        >
          <Text style={styles.barValue}>{todaysWalk!.minutes} min</Text>
          <Text style={styles.barHint}>Tap to edit</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: APP_COLORS.paper,
    borderRadius: 16,
    padding: SPACING.MD,
    marginBottom: SPACING.MD,
    boxShadow: '0 6px 16px -10px rgba(16, 44, 62, 0.26)',
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconTile: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: APP_COLORS.orangeTile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 14.5,
    color: APP_COLORS.ink,
  },
  // Shared rounded "bar" element used in both resting and edit states.
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: APP_COLORS.creamWarm,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    minHeight: MIN_TAP_TARGET,
    paddingHorizontal: SPACING.MD,
    paddingVertical: SPACING.XS,
    marginTop: SPACING.MD,
  },
  barValue: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: TYPOGRAPHY.h3,
    color: APP_COLORS.ink,
  },
  barHint: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: TYPOGRAPHY.small,
    color: APP_COLORS.inkFaint,
  },
  barInput: {
    flex: 1,
    fontFamily: APP_FONTS.sansBold,
    fontSize: TYPOGRAPHY.h3,
    color: APP_COLORS.ink,
    paddingVertical: 0,
  },
  saveButton: {
    backgroundColor: APP_COLORS.tealDeep,
    borderRadius: 12,
    paddingHorizontal: SPACING.MD,
    paddingVertical: SPACING.XS,
    marginLeft: SPACING.SM,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 16,
    color: APP_COLORS.white,
  },
  seeAll: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: TYPOGRAPHY.caption,
    color: APP_COLORS.tealDeep,
  },
});
