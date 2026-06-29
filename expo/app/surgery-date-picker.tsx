import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Alert, Platform } from 'react-native';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useStore } from '@/store';
import { getMostRecentSurgery, getMostRecentSurgeryDate } from '@/types/injuries';
import { APP_COLORS, APP_FONTS, APP_RADIUS } from '@/constants/appTheme';
import { AppBackground } from '@/components/app/AppBackground';
import { ChevronLeft, Check, ShieldCheck } from 'lucide-react-native';
import {
  formatLocalDateKey,
  isValidRecoveryDateKey,
  parseSafeRecoveryDate,
} from '@/utils/date';

export default function SurgeryDatePickerScreen() {
  const router = useRouter();
  const { injuryId } = useLocalSearchParams<{ injuryId?: string }>();
  const { surgeryDate, injuries, setSurgeryDate } = useStore();
  const addSurgeryToInjury = useStore((state) => state.addSurgeryToInjury);
  const updateSurgery = useStore((state) => state.updateSurgery);
  const mostRecentSurgery = getMostRecentSurgery(injuries);
  const effectiveSurgeryDate = mostRecentSurgery?.date ?? surgeryDate;

  const [selectedDate, setSelectedDate] = useState(() =>
    parseSafeRecoveryDate(effectiveSurgeryDate, new Date())
  );
  const [showPicker, setShowPicker] = useState(Platform.OS === 'ios');

  const handleDateChange = (_event: unknown, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowPicker(false);
    }
    if (date) {
      const key = formatLocalDateKey(date);
      setSelectedDate(isValidRecoveryDateKey(key) ? date : new Date());
    }
  };

  const recoveryDateKeyForSave = (date: Date): string | null => {
    const key = formatLocalDateKey(date);
    return isValidRecoveryDateKey(key) ? key : null;
  };

  const handleConfirm = () => {
    const dateYmd = recoveryDateKeyForSave(selectedDate);
    if (!dateYmd) return;

    if (injuryId) {
      Alert.prompt(
        'Surgery type',
        'What type of surgery? (e.g. ACL repair, Meniscus repair)',
        (type) => {
          addSurgeryToInjury(injuryId, {
            date: dateYmd,
            type: type?.trim() || 'Surgery',
          });
          const latestDate = getMostRecentSurgeryDate(useStore.getState().injuries);
          if (latestDate && isValidRecoveryDateKey(latestDate)) {
            setSurgeryDate(latestDate);
          }
          router.back();
        },
        'plain-text',
        ''
      );
    } else {
      const recent = getMostRecentSurgery(injuries);
      if (recent) {
        const ownerInjury = injuries.find((injury) =>
          injury.surgeries.some((s) => s.id === recent.id)
        );
        if (ownerInjury) {
          updateSurgery(ownerInjury.id, recent.id, { date: dateYmd });
        }
      }
      setSurgeryDate(dateYmd);
      router.back();
    }
  };

  const heroDate = selectedDate.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <AppBackground glowOpacity={0}>
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Go back">
              <ChevronLeft size={22} color={APP_COLORS.ink} strokeWidth={2.2} />
            </TouchableOpacity>
            <Text style={styles.title}>{injuryId ? 'Add surgery date' : 'Surgery date'}</Text>
            <TouchableOpacity onPress={handleConfirm} style={styles.confirmBtn} accessibilityRole="button" accessibilityLabel="Save date">
              <Check size={19} color={APP_COLORS.tealDeep} strokeWidth={2.4} />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            {/* selected date hero */}
            <LinearGradient
              colors={['#DAF0EC', '#C9E7E0']}
              start={{ x: 0.15, y: 0 }}
              end={{ x: 0.9, y: 1 }}
              style={styles.hero}
            >
              <Text style={styles.heroEyebrow}>RECOVERY STARTED</Text>
              <Text style={styles.heroDate}>{heroDate}</Text>
            </LinearGradient>

            {/* spinner */}
            {Platform.OS === 'ios' ? (
              <View style={styles.pickerCard}>
                <DateTimePicker
                  value={selectedDate}
                  mode="date"
                  display="spinner"
                  themeVariant="light"
                  accentColor={APP_COLORS.tealDeep}
                  onChange={handleDateChange}
                  style={styles.picker}
                />
              </View>
            ) : (
              <>
                <TouchableOpacity style={styles.androidButton} onPress={() => setShowPicker(true)} activeOpacity={0.85}>
                  <Text style={styles.androidButtonText}>Choose a date</Text>
                </TouchableOpacity>
                {showPicker && (
                  <DateTimePicker
                    value={selectedDate}
                    mode="date"
                    display="default"
                    onChange={handleDateChange}
                  />
                )}
              </>
            )}

            {/* privacy */}
            <View style={styles.privacy}>
              <ShieldCheck size={20} color="#4A6B52" strokeWidth={2} />
              <Text style={styles.privacyText}>
                This date stays on your device. Nothing is synced or shared.
              </Text>
            </View>
          </View>
        </SafeAreaView>
      </AppBackground>
    </>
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
    gap: 6,
  },
  iconBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontFamily: APP_FONTS.serif,
    fontSize: 24,
    color: APP_COLORS.ink,
  },
  confirmBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#DCEFE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 26,
    paddingTop: 30,
  },
  hero: {
    borderRadius: APP_RADIUS.card,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#102C3E',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 2,
  },
  heroEyebrow: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 12,
    letterSpacing: 0.6,
    color: '#0F7A6B',
  },
  heroDate: {
    fontFamily: APP_FONTS.serif,
    fontSize: 30,
    color: APP_COLORS.ink,
    marginTop: 6,
  },
  pickerCard: {
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 18,
    marginTop: 18,
    paddingVertical: 8,
    overflow: 'hidden',
    shadowColor: '#102C3E',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 2,
  },
  picker: {
    width: '100%',
  },
  androidButton: {
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 18,
    marginTop: 18,
    paddingVertical: 16,
    alignItems: 'center',
  },
  androidButtonText: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 15,
    color: APP_COLORS.ink,
  },
  privacy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginTop: 18,
    backgroundColor: '#DAF0EC',
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 15,
  },
  privacyText: {
    flex: 1,
    fontFamily: APP_FONTS.sans,
    fontSize: 13,
    lineHeight: 18,
    color: APP_COLORS.ink,
  },
});
