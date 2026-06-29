import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
  TextInput,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useStore } from '@/store';
import { useAnalytics } from '@/utils/analytics';
import { ANALYTICS_EVENTS } from '@/utils/analyticsEvents';
import { APP_COLORS, APP_FONTS } from '@/constants/appTheme';
import { AppBackground } from '@/components/app/AppBackground';
import { AVATAR_PEBBLES, resolvePebble } from '@/constants/avatarPebbles';
import { ChevronLeft, ChevronRight, Plus, Pencil, Trash2, X, User, Calendar, Heart } from 'lucide-react-native';
import { resolveEntryType } from '@/types/injuries';
import type { Injury, Surgery } from '@/types/injuries';
import {
  formatLocalDateKey,
  isValidRecoveryDateKey,
  parseSafeRecoveryDate,
} from '@/utils/date';

type RecoveryEntryType = 'surgery' | 'injury';

type EditingRecoveryTarget = { injuryId: string; eventId: string };

const LEGACY_MANTRA_DEFAULT = 'I am healing and getting stronger every day';

const formatEventDisplayDate = (dateYmd: string) => {
  if (!isValidRecoveryDateKey(dateYmd)) return 'Date not set';
  return parseSafeRecoveryDate(dateYmd).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const recoveryDateKeyForSave = (date: Date): string | null => {
  const key = formatLocalDateKey(date);
  return isValidRecoveryDateKey(key) ? key : null;
};

const getEventCardTitle = (event: Surgery): string => {
  if (event.type?.trim()) return event.type.trim();
  return resolveEntryType(event) === 'injury' ? 'Injury' : 'Surgery';
};

const getEventDateRowLabel = (event: Surgery): string => {
  const prefix = resolveEntryType(event) === 'injury' ? 'Injury date' : 'Surgery date';
  return `${prefix} · ${formatEventDisplayDate(event.date)}`;
};

const getChildDeleteTitle = (event: Surgery): string =>
  resolveEntryType(event) === 'injury' ? 'Remove injury date?' : 'Remove surgery date?';

const getChildDeleteMessage = (event: Surgery): string => {
  const fallback = resolveEntryType(event) === 'injury' ? 'this injury date' : 'this surgery date';
  return `Remove ${event.type || fallback} on ${event.date}?`;
};

export default function ProfileEditScreen() {
  const router = useRouter();
  const { capture } = useAnalytics();

  const userName = useStore((state) => state.userName);
  const injuries = useStore((state) => state.injuries);
  const addInjury = useStore((state) => state.addInjury);
  const updateInjury = useStore((state) => state.updateInjury);
  const removeInjury = useStore((state) => state.removeInjury);
  const updateSurgery = useStore((state) => state.updateSurgery);
  const removeSurgery = useStore((state) => state.removeSurgery);
  const onboardingData = useStore((state) => state.onboardingData);
  const avatarKey = useStore((state) => state.avatarEmoji);
  const setAvatarEmoji = useStore((state) => state.setAvatarEmoji);

  const selectedPebbleKey = resolvePebble(avatarKey).key;

  const rawMantra = (onboardingData?.dailyAffirmation?.split('|')[0] ?? '').trim();
  const mantraPreview = rawMantra && rawMantra !== LEGACY_MANTRA_DEFAULT ? rawMantra : null;

  const handleEditName = () => router.push('/name-editor');
  const handleEditMantra = () => router.push('/mantra-editor');

  const [recoveryModalVisible, setRecoveryModalVisible] = useState(false);
  const [editingRecovery, setEditingRecovery] = useState<EditingRecoveryTarget | null>(null);
  const [recoveryType, setRecoveryType] = useState<RecoveryEntryType | null>(null);
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [details, setDetails] = useState('');
  const [showAndroidPicker, setShowAndroidPicker] = useState(false);

  const isEditingRecovery = editingRecovery !== null;

  const resetRecoveryModal = () => {
    setEditingRecovery(null);
    setRecoveryType(null);
    setSelectedDate(new Date());
    setDetails('');
    setShowAndroidPicker(false);
  };

  const handleOpenAddRecovery = () => {
    resetRecoveryModal();
    setRecoveryModalVisible(true);
  };

  const handleOpenEditRecovery = (injuryId: string, event: Surgery) => {
    setEditingRecovery({ injuryId, eventId: event.id });
    setRecoveryType(resolveEntryType(event));
    setSelectedDate(parseSafeRecoveryDate(event.date, new Date()));
    setDetails(event.type ?? '');
    setShowAndroidPicker(false);
    setRecoveryModalVisible(true);
  };

  const handleCancelRecoveryModal = () => {
    setRecoveryModalVisible(false);
    resetRecoveryModal();
  };

  const handleAddRecoveryDateChange = (_event: unknown, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowAndroidPicker(false);
    }
    if (date) {
      const key = formatLocalDateKey(date);
      setSelectedDate(isValidRecoveryDateKey(key) ? date : new Date());
    }
  };

  const canSaveRecovery =
    recoveryType !== null &&
    isValidRecoveryDateKey(formatLocalDateKey(selectedDate)) &&
    details.trim().length > 0;

  const handleSaveRecovery = () => {
    if (!canSaveRecovery || recoveryType === null) return;

    const localYmdDate = recoveryDateKeyForSave(selectedDate);
    if (!localYmdDate) return;
    const trimmedDetails = details.trim();
    const parentUpdates =
      recoveryType === 'surgery'
        ? { bodyPart: 'Surgery', dateOfInjury: null }
        : { bodyPart: 'Injury', dateOfInjury: localYmdDate };
    const eventUpdates = {
      date: localYmdDate,
      type: trimmedDetails,
      entryType: recoveryType,
    };

    if (editingRecovery) {
      updateSurgery(editingRecovery.injuryId, editingRecovery.eventId, eventUpdates);
      updateInjury(editingRecovery.injuryId, parentUpdates);
    } else {
      const generatedEventId = `${Date.now()}-event`;
      if (recoveryType === 'surgery') {
        addInjury({
          bodyPart: 'Surgery',
          dateOfInjury: null,
          surgeries: [{ id: generatedEventId, date: localYmdDate, type: trimmedDetails, entryType: 'surgery' }],
        });
      } else {
        addInjury({
          bodyPart: 'Injury',
          dateOfInjury: localYmdDate,
          surgeries: [{ id: generatedEventId, date: localYmdDate, type: trimmedDetails, entryType: 'injury' }],
        });
      }
      capture(ANALYTICS_EVENTS.INJURY_ADDED_PROFILE);
    }

    setRecoveryModalVisible(false);
    resetRecoveryModal();
  };

  const detailsLabel =
    recoveryType === 'injury' ? 'Injury details' : recoveryType === 'surgery' ? 'Surgery details' : 'Details';
  const detailsPlaceholder =
    recoveryType === 'injury'
      ? 'For example: ankle sprain'
      : recoveryType === 'surgery'
        ? 'For example: ACL reconstruction'
        : 'Select surgery or injury first';

  const handleDeleteRecoveryEvent = (injury: Injury, event: Surgery) => {
    const isOnlyEvent = injury.surgeries.length === 1;
    Alert.alert(
      isOnlyEvent ? 'Remove recovery?' : getChildDeleteTitle(event),
      isOnlyEvent ? 'Remove this recovery record?' : getChildDeleteMessage(event),
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            capture(ANALYTICS_EVENTS.INJURY_REMOVED);
            if (isOnlyEvent) {
              removeInjury(injury.id);
              return;
            }
            removeSurgery(injury.id, event.id);
            const remaining = useStore.getState().injuries.find((item) => item.id === injury.id)?.surgeries.length;
            if (remaining === 0) {
              removeInjury(injury.id);
            }
          },
        },
      ]
    );
  };

  return (
    <AppBackground glowOpacity={0}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Go back">
            <ChevronLeft size={22} color={APP_COLORS.ink} strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit profile</Text>
          <View style={styles.iconBtn} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Name */}
          <TouchableOpacity style={styles.row} onPress={handleEditName} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel="Edit name">
            <View style={[styles.tile, { backgroundColor: APP_COLORS.mintWash }]}>
              <User size={19} color={APP_COLORS.tealDeep} strokeWidth={2} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Name</Text>
              <Text style={styles.rowSub}>{userName ? `Currently set to ${userName}` : 'Set your display name'}</Text>
            </View>
            <ChevronRight size={18} color={APP_COLORS.inkFaint} strokeWidth={2.2} />
          </TouchableOpacity>

          {/* Recovery records */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>RECOVERY RECORDS</Text>
            <TouchableOpacity onPress={handleOpenAddRecovery} style={styles.addBtn} accessibilityRole="button" accessibilityLabel="Add surgery or injury">
              <Plus size={15} color={APP_COLORS.tealDeep} strokeWidth={2.4} />
              <Text style={styles.addBtnText}>Add</Text>
            </TouchableOpacity>
          </View>

          {injuries.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No recovery records yet. Add one to start tracking your recovery.</Text>
            </View>
          ) : (
            injuries.flatMap((injury) =>
              injury.surgeries.map((event) => (
                <View key={`${injury.id}-${event.id}`} style={styles.row} accessibilityLabel="Recovery record">
                  <View style={[styles.tile, { backgroundColor: '#FBEEDF' }]}>
                    <Calendar size={19} color="#C07A45" strokeWidth={2} />
                  </View>
                  <View style={styles.rowBody}>
                    <Text style={styles.rowTitle}>{getEventCardTitle(event)}</Text>
                    <Text style={styles.rowSub}>{getEventDateRowLabel(event)}</Text>
                  </View>
                  <View style={styles.rowActions}>
                    <TouchableOpacity onPress={() => handleOpenEditRecovery(injury.id, event)} style={styles.actionBtn} accessibilityRole="button" accessibilityLabel="Edit recovery record">
                      <Pencil size={17} color={APP_COLORS.tealDeep} strokeWidth={2} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDeleteRecoveryEvent(injury, event)} style={styles.actionBtn} accessibilityRole="button" accessibilityLabel="Delete recovery record">
                      <Trash2 size={17} color={APP_COLORS.coralText} strokeWidth={2} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )
          )}

          {/* Mantra */}
          <TouchableOpacity style={[styles.row, styles.rowSpaced]} onPress={handleEditMantra} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel="Edit personal mantra">
            <View style={[styles.tile, { backgroundColor: '#F2E6EC' }]}>
              <Heart size={19} color="#996478" strokeWidth={2} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Personal mantra</Text>
              <Text style={styles.rowSub} numberOfLines={1}>{mantraPreview ?? 'Add a personal mantra'}</Text>
            </View>
            <ChevronRight size={18} color={APP_COLORS.inkFaint} strokeWidth={2.2} />
          </TouchableOpacity>

          {/* Profile colour (abstract pebble avatars) */}
          <View style={[styles.pebbleCard, styles.rowSpaced]}>
            <Text style={styles.rowTitle}>Profile colour</Text>
            <View style={styles.pebbleRow}>
              {AVATAR_PEBBLES.map((pebble) => {
                const selected = pebble.key === selectedPebbleKey;
                return (
                  <TouchableOpacity
                    key={pebble.key}
                    onPress={() => setAvatarEmoji(pebble.key)}
                    activeOpacity={0.85}
                    style={[styles.pebbleWrap, selected && styles.pebbleWrapSelected]}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`${pebble.label} profile colour`}
                  >
                    <LinearGradient colors={pebble.colors} start={{ x: 0.2, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.pebble} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </ScrollView>

        {/* Add / edit recovery record modal */}
        <Modal visible={recoveryModalVisible} transparent animationType="fade" onRequestClose={handleCancelRecoveryModal}>
          <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <View style={styles.modalCard}>
              <TouchableOpacity style={styles.modalCloseBtn} onPress={handleCancelRecoveryModal} accessibilityRole="button" accessibilityLabel="Close">
                <X size={20} color={APP_COLORS.inkMuted} strokeWidth={2.2} />
              </TouchableOpacity>

              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <Text style={styles.modalTitle}>{isEditingRecovery ? 'Edit surgery or injury' : 'Add surgery or injury'}</Text>

                <Text style={styles.modalFieldLabel}>What are you adding?</Text>
                <View style={styles.recoveryTypeRow}>
                  {([
                    { value: 'surgery' as const, label: 'Surgery' },
                    { value: 'injury' as const, label: 'Injury' },
                  ]).map(({ value, label }) => {
                    const selected = recoveryType === value;
                    return (
                      <TouchableOpacity
                        key={value}
                        style={[styles.typePill, selected && styles.typePillSelected]}
                        onPress={() => setRecoveryType(value)}
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                      >
                        <Text style={[styles.typePillText, selected && styles.typePillTextSelected]}>{label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.modalFieldLabel}>Date</Text>
                {Platform.OS === 'ios' ? (
                  <View style={styles.modalPickerWrap}>
                    <DateTimePicker
                      value={selectedDate}
                      mode="date"
                      display="spinner"
                      themeVariant="light"
                      accentColor={APP_COLORS.tealDeep}
                      onChange={handleAddRecoveryDateChange}
                      style={styles.modalPicker}
                    />
                  </View>
                ) : (
                  <View style={styles.androidDateBlock}>
                    <TouchableOpacity style={styles.androidDateButton} onPress={() => setShowAndroidPicker(true)} activeOpacity={0.8}>
                      <Text style={styles.androidDateButtonText}>
                        {selectedDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </Text>
                    </TouchableOpacity>
                    {showAndroidPicker && (
                      <DateTimePicker value={selectedDate} mode="date" display="default" onChange={handleAddRecoveryDateChange} />
                    )}
                  </View>
                )}

                <Text style={styles.modalFieldLabel}>{detailsLabel}</Text>
                <TextInput
                  style={styles.modalInput}
                  value={details}
                  onChangeText={setDetails}
                  placeholder={detailsPlaceholder}
                  placeholderTextColor={APP_COLORS.inkFaint}
                  selectionColor={APP_COLORS.tealDeep}
                  editable={recoveryType !== null}
                />

                <View style={styles.modalActions}>
                  <TouchableOpacity style={styles.modalCancelBtn} onPress={handleCancelRecoveryModal} activeOpacity={0.8}>
                    <Text style={styles.modalCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalSaveBtn, !canSaveRecovery && styles.modalSaveBtnDisabled]}
                    onPress={handleSaveRecovery}
                    disabled={!canSaveRecovery}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.modalSaveText, !canSaveRecovery && styles.modalSaveTextDisabled]}>Save</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </SafeAreaView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 8,
  },
  iconBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: APP_FONTS.serif,
    fontSize: 24,
    color: APP_COLORS.ink,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 32,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 15,
    paddingVertical: 13,
    paddingHorizontal: 15,
    marginBottom: 11,
  },
  rowSpaced: { marginTop: 4 },
  tile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: { flex: 1 },
  rowTitle: { fontFamily: APP_FONTS.sansBold, fontSize: 15, color: APP_COLORS.ink },
  rowSub: { fontFamily: APP_FONTS.sans, fontSize: 12.5, color: APP_COLORS.inkMuted, marginTop: 1 },
  rowActions: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  actionBtn: { padding: 6 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 9,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 13,
    letterSpacing: 1.2,
    color: APP_COLORS.inkMuted,
  },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  addBtnText: { fontFamily: APP_FONTS.sansBold, fontSize: 13, color: APP_COLORS.tealDeep },
  emptyCard: {
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 15,
    padding: 16,
    marginBottom: 11,
  },
  emptyText: { fontFamily: APP_FONTS.sans, fontSize: 14, color: APP_COLORS.inkMuted, textAlign: 'center', lineHeight: 20 },
  pebbleCard: {
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 15,
    paddingVertical: 14,
    paddingHorizontal: 15,
  },
  pebbleRow: { flexDirection: 'row', gap: 10, marginTop: 11 },
  pebbleWrap: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  pebbleWrapSelected: { borderColor: APP_COLORS.ink },
  pebble: { width: 42, height: 42, borderRadius: 21 },

  // modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(16,44,62,0.45)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: APP_COLORS.paper, borderRadius: 18, padding: 20, maxHeight: '90%' },
  modalCloseBtn: { position: 'absolute', top: 12, right: 12, zIndex: 2, padding: 8 },
  modalTitle: { fontFamily: APP_FONTS.serif, fontSize: 22, color: APP_COLORS.ink, marginBottom: 16, paddingRight: 36 },
  modalFieldLabel: { fontFamily: APP_FONTS.sansBold, fontSize: 13, color: APP_COLORS.inkMuted, marginBottom: 8 },
  recoveryTypeRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  typePill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    backgroundColor: APP_COLORS.cream,
  },
  typePillSelected: { borderColor: APP_COLORS.tealDeep, backgroundColor: APP_COLORS.mintWash },
  typePillText: { fontFamily: APP_FONTS.sansSemiBold, fontSize: 14, color: APP_COLORS.inkMuted },
  typePillTextSelected: { color: APP_COLORS.tealDeep },
  modalInput: {
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontFamily: APP_FONTS.sans,
    fontSize: 15,
    color: APP_COLORS.ink,
    backgroundColor: APP_COLORS.cream,
    marginBottom: 16,
  },
  modalPickerWrap: { marginBottom: 8 },
  modalPicker: { alignSelf: 'stretch' },
  androidDateBlock: { marginBottom: 16, gap: 8 },
  androidDateButton: {
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    backgroundColor: APP_COLORS.cream,
  },
  androidDateButtonText: { fontFamily: APP_FONTS.sansSemiBold, fontSize: 15, color: APP_COLORS.ink },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 4 },
  modalCancelBtn: { paddingHorizontal: 16, paddingVertical: 12 },
  modalCancelText: { fontFamily: APP_FONTS.sansSemiBold, fontSize: 15, color: APP_COLORS.inkMuted },
  modalSaveBtn: { paddingHorizontal: 22, paddingVertical: 12, borderRadius: 12, backgroundColor: APP_COLORS.teal },
  modalSaveBtnDisabled: { backgroundColor: APP_COLORS.hairline },
  modalSaveText: { fontFamily: APP_FONTS.sansBold, fontSize: 15, color: APP_COLORS.cream },
  modalSaveTextDisabled: { color: APP_COLORS.inkFaint },
});
