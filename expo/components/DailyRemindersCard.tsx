import React, { useState, useEffect } from 'react';
import { View, Text, Switch, Pressable, StyleSheet, Linking, Alert } from 'react-native';
import { Bell } from 'lucide-react-native';
import { useStore } from '@/store';
import { COLORS } from '@/constants/colors';
import { APP_COLORS, APP_FONTS } from '@/constants/appTheme';
import { logger } from '@/utils/logger';
import { useAnalytics } from '@/utils/analytics';

export default function DailyRemindersCard() {
  const notificationsEnabled = useStore((s) => s.notificationsEnabled);
  const toggleNotifications = useStore((s) => s.toggleNotifications);
  const pauseNotifications7Days = useStore((s) => s.pauseNotifications7Days);
  const unpauseNotifications = useStore((s) => s.unpauseNotifications);
  const pausedUntil = useStore((s) => s.notificationsPausedUntil);
  const isPaused = !!(pausedUntil && new Date(pausedUntil).getTime() > Date.now());

  const { capture, EVENTS } = useAnalytics();

  const [inFlight, setInFlight] = useState(false);

  const [uiValue, setUiValue] = useState(notificationsEnabled);

  useEffect(() => {
    if (!inFlight) setUiValue(notificationsEnabled);
  }, [notificationsEnabled, inFlight]);

  async function handleToggle(next: boolean) {
    if (isPaused || inFlight) return;
    setInFlight(true);
    setUiValue(next);
    try {
      const ok = await toggleNotifications();
      if (next && ok) {
        capture(EVENTS.REMINDER_ENABLED);
      }
      if (!ok) {
        setUiValue(false);
        Alert.alert(
          'Enable notifications',
          'Notifications are off in your system settings.',
          [
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
            { text: 'Not now', style: 'cancel' },
          ]
        );
      }
    } catch (e) {
      logger.error('Toggle notifications failed', e as any);
      setUiValue(notificationsEnabled);
    } finally {
      setInFlight(false);
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.iconWrap}>
          <Bell size={19} color={APP_COLORS.tealDeep} strokeWidth={2} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Daily reminders</Text>
          <Text style={styles.subtitle}>
            Morning, afternoon & evening
          </Text>
        </View>
        <Switch
          value={!isPaused && uiValue}
          onValueChange={handleToggle}
          disabled={isPaused}
          trackColor={{ false: APP_COLORS.hairline, true: APP_COLORS.tealDeep }}
          thumbColor={APP_COLORS.white}
          ios_backgroundColor={APP_COLORS.hairline}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        />
      </View>

      {notificationsEnabled &&
        (isPaused ? (
          <View style={styles.pauseSection}>
            <Text style={[styles.pauseUntilLabel, { color: COLORS.textSecondary }]}>
              Paused until {new Date(pausedUntil!).toLocaleDateString()}
            </Text>
            <Pressable
              onPress={() => void unpauseNotifications()}
              style={[styles.pauseButton, { backgroundColor: COLORS.cardBackground, borderColor: COLORS.border }]}
            >
              <Text style={[styles.pauseButtonText, { color: COLORS.text }]}>Unpause</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={() => void pauseNotifications7Days()}
            style={[
              styles.pauseButton,
              styles.pauseButtonFirst,
              { backgroundColor: COLORS.cardBackground, borderColor: COLORS.border },
            ]}
          >
            <Text style={[styles.pauseButtonText, { color: COLORS.text }]}>Pause 7 days</Text>
          </Pressable>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: APP_COLORS.white,
    borderColor: APP_COLORS.hairline,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    boxShadow: '0 6px 16px -12px rgba(16, 44, 62, 0.24)',
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: APP_COLORS.mintWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 15,
    color: APP_COLORS.ink,
  },
  subtitle: {
    fontFamily: APP_FONTS.sans,
    fontSize: 12.5,
    color: APP_COLORS.inkMuted,
    marginTop: 1,
  },
  pauseSection: {
    marginTop: 12,
    gap: 8,
  },
  pauseUntilLabel: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  pauseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  pauseButtonFirst: {
    marginTop: 12,
  },
  pauseButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
