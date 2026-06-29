import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import { useStore } from '@/store';
import { logger } from '@/utils/logger';
import {
  MORNING_REMINDER_TITLES,
  AFTERNOON_REMINDER_TITLES,
  EVENING_REMINDER_TITLES,
  NOTIFICATION_ROUTES,
  type NotificationSlot,
  pickRandomTitle,
} from '@/constants/notificationCopy';

let androidChannelConfigured = false;

function logNotifEvent(name: string, params?: Record<string, unknown>) {
  try {
    logger.event(`[notif] ${name}`, params || {});
  } catch {
    /* noop */
  }
}

/** How many one-shot afternoon notifications to queue (every other calendar day at 16:00). */
export const AFTERNOON_ONE_SHOT_COUNT = 8;

/** Reschedule when fewer than this many afternoon fires remain in the OS queue. */
const AFTERNOON_RESCHEDULE_THRESHOLD = 4;

Notifications.setNotificationHandler({
  handleNotification: async () =>
    ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }) as any,
});

export async function ensureNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  logNotifEvent('notif_permission_requested');
  const isGranted =
    current.granted || current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
  if (isGranted) return true;
  const req = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  const granted =
    req.granted || req.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
  logNotifEvent('notif_permission_result', { granted });
  return granted;
}

export async function configureAndroidChannel() {
  if (Platform.OS !== 'android' || androidChannelConfigured) return;
  await Notifications.setNotificationChannelAsync('daily-wellbeing', {
    name: 'Daily Wellbeing',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: 'default',
    vibrationPattern: [0, 250, 250, 250],
    enableVibrate: true,
  });
  androidChannelConfigured = true;
}

function androidChannelTriggerExtra() {
  return Platform.OS === 'android' ? ({ channelId: 'daily-wellbeing' } as const) : {};
}

/** Next N occurrences of 16:00 local time, every other calendar day (first fire = next valid 16:00, then +2 days each). */
export function computeAfternoonFireDates(): Date[] {
  const dates: Date[] = [];
  const cursor = new Date();
  cursor.setHours(16, 0, 0, 0);
  if (cursor.getTime() <= Date.now()) {
    cursor.setDate(cursor.getDate() + 1);
  }
  for (let i = 0; i < AFTERNOON_ONE_SHOT_COUNT; i++) {
    dates.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 2);
  }
  const now = Date.now();
  return dates.filter((d) => d.getTime() > now);
}

async function countScheduledBySlot(): Promise<Record<NotificationSlot, number>> {
  const counts: Record<NotificationSlot, number> = {
    morning: 0,
    afternoon: 0,
    evening: 0,
  };
  try {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    for (const n of all) {
      const data = (n as { content?: { data?: unknown } }).content?.data as
        | { slot?: NotificationSlot }
        | undefined;
      const slot = data?.slot;
      if (slot === 'morning' || slot === 'afternoon' || slot === 'evening') {
        counts[slot] += 1;
      }
    }
  } catch {
    /* noop */
  }
  return counts;
}

async function needsReminderReschedule(): Promise<boolean> {
  const c = await countScheduledBySlot();
  return (
    c.morning < 1 ||
    c.evening < 1 ||
    c.afternoon < AFTERNOON_RESCHEDULE_THRESHOLD
  );
}

/** Cancel all scheduled notifications for this app and clear tracked ids. */
export async function cancelEveningReminders() {
  await Notifications.cancelAllScheduledNotificationsAsync();
  useStore.setState({ notificationIds: [] });
}

/**
 * Schedule morning (09:00 daily), afternoon (16:00 every other day via date triggers), evening (20:00 daily).
 * Clears OS schedule first, then replaces notificationIds.
 */
export async function scheduleAllDailyReminders() {
  await configureAndroidChannel();
  await Notifications.cancelAllScheduledNotificationsAsync();
  useStore.setState({ notificationIds: [] });
  const ch = androidChannelTriggerExtra();

  const morningTitle = pickRandomTitle(MORNING_REMINDER_TITLES);
  const afternoonTitle = pickRandomTitle(AFTERNOON_REMINDER_TITLES);
  const eveningTitle = pickRandomTitle(EVENING_REMINDER_TITLES);

  const ids: string[] = [];

  const idMorning = await Notifications.scheduleNotificationAsync({
    content: {
      title: morningTitle,
      body: '',
      sound: 'default',
      data: { route: NOTIFICATION_ROUTES.morning, slot: 'morning' as const },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 9, minute: 0, ...ch },
  });
  ids.push(idMorning);

  const idEvening = await Notifications.scheduleNotificationAsync({
    content: {
      title: eveningTitle,
      body: '',
      sound: 'default',
      data: { route: NOTIFICATION_ROUTES.evening, slot: 'evening' as const },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 20, minute: 0, ...ch },
  });
  ids.push(idEvening);

  for (const fireDate of computeAfternoonFireDates()) {
    const idAfternoon = await Notifications.scheduleNotificationAsync({
      content: {
        title: afternoonTitle,
        body: '',
        sound: 'default',
        data: { route: NOTIFICATION_ROUTES.afternoon, slot: 'afternoon' as const },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fireDate, ...ch },
    });
    ids.push(idAfternoon);
  }

  useStore.setState({ notificationIds: ids });
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  logNotifEvent('notif_scheduled_triple', { tz, afternoonBatch: AFTERNOON_ONE_SHOT_COUNT });
}

export function wireNotificationListeners() {
  configureAndroidChannel().catch(() => {});
  const sub = Notifications.addNotificationResponseReceivedListener((res) => {
    logNotifEvent('notif_tapped', { action: res.actionIdentifier || 'DEFAULT' });
    const data = res.notification.request.content.data as
      | { route?: string }
      | undefined;
    const route = data?.route ?? '/(tabs)';
    try {
      router.push(route as any);
    } catch {
      /* noop */
    }
  });
  return () => sub.remove();
}

export const sendTestNotification = async () => {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Daily Motivation 🌟',
      body: "You're doing amazing! Keep up the great work on your recovery journey.",
      data: { type: 'daily_motivation' },
    },
    trigger: null,
  });
};

export const cancelAllNotifications = async () => {
  await Notifications.cancelAllScheduledNotificationsAsync();
};

export const requestNotificationPermissions = async () => {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
};

export const checkNotificationPermissions = async () => {
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
};

export async function handleForegroundNotificationMaintenance() {
  const state = useStore.getState() as {
    notificationsEnabled: boolean;
    notificationsTimezone: string;
    notificationsPausedUntil: string | null;
  };
  const tzNow = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const tzSaved = state.notificationsTimezone;
  const pausedUntil = state.notificationsPausedUntil
    ? new Date(state.notificationsPausedUntil)
    : null;
  const enabled = state.notificationsEnabled;
  const now = new Date();
  const isPaused = pausedUntil !== null && now < pausedUntil;

  if (enabled && pausedUntil !== null && now >= pausedUntil) {
    await scheduleAllDailyReminders();
    useStore.setState({ notificationsPausedUntil: null });
    logNotifEvent('notif_paused_7d_resumed');
    return;
  }

  if (!enabled || isPaused) return;

  if (tzSaved && tzSaved !== tzNow) {
    await scheduleAllDailyReminders();
    useStore.setState({ notificationsTimezone: tzNow });
    logNotifEvent('notif_rescheduled_timezone', { tz: tzNow });
    return;
  }

  if (await needsReminderReschedule()) {
    await scheduleAllDailyReminders();
    logNotifEvent('notif_maintenance_topoff');
  }
}
