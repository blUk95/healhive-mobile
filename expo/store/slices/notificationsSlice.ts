import { ensureNotificationPermission, scheduleAllDailyReminders, cancelEveningReminders } from '@/utils/notifications';

export const createNotificationsSlice = (_set: any, _get: any) => ({
  pauseNotifications7Days: async () => {
    const until = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    await cancelEveningReminders();
    _set({ notificationsPausedUntil: until });
  },

  unpauseNotifications: async () => {
    _set({ notificationsPausedUntil: null });
    const st = _get();
    if (st.notificationsEnabled) {
      await scheduleAllDailyReminders();
    }
  },

  toggleNotifications: async () => {
    const st = _get();
    const newValue = !st.notificationsEnabled;

    if (newValue) {
      const ok = await ensureNotificationPermission();
      if (!ok) return false;
      if (st.notificationsPausedUntil) {
        _set({ notificationsPausedUntil: null });
      }
      await scheduleAllDailyReminders();
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      _set({ notificationsTimezone: tz });
    } else {
      await cancelEveningReminders();
    }
    _set({ notificationsEnabled: newValue });
    return true;
  },
});
