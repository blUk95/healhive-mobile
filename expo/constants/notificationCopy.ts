/** Copy for daily push reminders — edit titles here. */

export const MORNING_REMINDER_TITLES = [
  'Time to check in',
  "How's today starting?",
  'A moment for you',
  'Morning check-in',
] as const;

export const AFTERNOON_REMINDER_TITLES = [
  'Time for some light movement',
  'A little stretch?',
  'Your body called',
  "Move when you're ready",
] as const;

export const EVENING_REMINDER_TITLES = [
  'Wind down with some yoga',
  'Evening stretch?',
  'End the day softly',
  'Time to slow down',
] as const;

/** Expo Router paths when the user taps a notification. */
export const NOTIFICATION_ROUTES = {
  morning: '/(tabs)/mood',
  /** No dedicated yoga route — home tab. */
  afternoon: '/(tabs)',
  evening: '/(tabs)/calm-kit',
} as const;

export type NotificationSlot = 'morning' | 'afternoon' | 'evening';

export function pickRandomTitle<T extends readonly string[]>(pool: T): T[number] {
  return pool[Math.floor(Math.random() * pool.length)] as T[number];
}
