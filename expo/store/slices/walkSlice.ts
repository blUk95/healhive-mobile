import { logger } from '@/utils/logger';
import type { Walk } from '@/types';
import { getLocalDateKey } from '@/utils/date';

const MAX_WALK_ENTRIES = 730;

export const getWalkLocalDateKey = (walk: Pick<Walk, 'createdAt' | 'localDateKey'>): string | null => {
  if (walk.localDateKey) return walk.localDateKey;
  const createdAt = new Date(walk.createdAt);
  if (Number.isNaN(createdAt.getTime())) return null;
  return getLocalDateKey(createdAt);
};

export const selectTodaysWalk = (state: { walks: Walk[] }): Walk | null => {
  const todayKey = getLocalDateKey();
  for (let index = state.walks.length - 1; index >= 0; index--) {
    const walk = state.walks[index];
    if (getWalkLocalDateKey(walk) === todayKey) {
      return walk;
    }
  }
  return null;
};

export const selectWalkStreak = (state: { walks: Walk[] }): number => {
  const loggedDays = new Set<string>();
  for (const walk of state.walks) {
    const key = getWalkLocalDateKey(walk);
    if (key) loggedDays.add(key);
  }

  let streak = 0;
  const cursor = new Date();
  // Count consecutive days up to today that have an entry; break on the first missing day.
  while (loggedDays.has(getLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
};

export interface WalkSeriesDay {
  dateKey: string;
  date: Date;
  minutes: number;
}

export interface WalkSeries {
  days: WalkSeriesDay[];
  maxMinutes: number;
}

// Factory: returns a selector for the last `period` calendar days (oldest -> newest),
// one entry per day with missing days defaulted to 0, plus the window's max minutes
// (for bar scaling). Mirrors the per-day, last-write-wins shape used by the charts.
export const selectWalkSeries = (period: number) => (state: { walks: Walk[] }): WalkSeries => {
  const minutesByDate = new Map<string, number>();
  for (const walk of state.walks) {
    const key = getWalkLocalDateKey(walk);
    if (key) minutesByDate.set(key, walk.minutes); // last-write-wins
  }

  const days: WalkSeriesDay[] = [];
  let maxMinutes = 0;
  for (let offset = period - 1; offset >= 0; offset--) {
    const date = new Date();
    date.setDate(date.getDate() - offset);
    const dateKey = getLocalDateKey(date);
    const minutes = minutesByDate.get(dateKey) ?? 0;
    if (minutes > maxMinutes) maxMinutes = minutes;
    days.push({ dateKey, date, minutes });
  }

  return { days, maxMinutes };
};

const addOrUpdateTodaysWalkEntry = (set: any, minutes: number, logLabel: string) => {
  try {
    const now = new Date();
    const todayKey = getLocalDateKey(now);
    const nextWalk = {
      minutes,
      createdAt: now.toISOString(),
      localDateKey: todayKey,
    };

    set((state: any) => {
      let existingIndex = -1;
      for (let index = state.walks.length - 1; index >= 0; index--) {
        if (getWalkLocalDateKey(state.walks[index]) === todayKey) {
          existingIndex = index;
          break;
        }
      }

      if (existingIndex >= 0) {
        const existingWalk = state.walks[existingIndex];
        return {
          walks: state.walks.map((entry: Walk, index: number) =>
            index === existingIndex
              ? { ...nextWalk, id: existingWalk.id }
              : entry
          ),
        };
      }

      const next = [
        ...state.walks,
        { ...nextWalk, id: Math.random().toString(36).substr(2, 9) },
      ];
      return { walks: next.length > MAX_WALK_ENTRIES ? next.slice(-MAX_WALK_ENTRIES) : next };
    });
  } catch (error) {
    logger.error(`Error ${logLabel}`, error as any);
  }
};

export const createWalkSlice = (set: any, _get: any) => ({
  addOrUpdateTodaysWalk: (minutes: number) => {
    addOrUpdateTodaysWalkEntry(set, minutes, 'adding walk entry');
  },
});
