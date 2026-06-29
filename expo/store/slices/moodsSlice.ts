import { logger } from '@/utils/logger';
import type { Mood } from '@/types';
import { getLocalDateKey } from '@/utils/date';

const MAX_MOOD_ENTRIES = 1000;

export const getMoodLocalDateKey = (mood: Pick<Mood, 'createdAt' | 'localDateKey'>): string | null => {
  if (mood.localDateKey) return mood.localDateKey;
  const createdAt = new Date(mood.createdAt);
  if (Number.isNaN(createdAt.getTime())) return null;
  return getLocalDateKey(createdAt);
};

export const selectTodaysMood = (state: { moods: Mood[] }): Mood | null => {
  const todayKey = getLocalDateKey();
  for (let index = state.moods.length - 1; index >= 0; index--) {
    const mood = state.moods[index];
    if (getMoodLocalDateKey(mood) === todayKey) {
      return mood;
    }
  }
  return null;
};

const addOrUpdateTodaysMood = (set: any, mood: Omit<Mood, 'id'>, logLabel: string) => {
  try {
    const now = new Date();
    const todayKey = getLocalDateKey(now);
    const nextMood = {
      ...mood,
      createdAt: mood.createdAt || now.toISOString(),
      localDateKey: todayKey,
    };

    set((state: any) => {
      let existingIndex = -1;
      for (let index = state.moods.length - 1; index >= 0; index--) {
        if (getMoodLocalDateKey(state.moods[index]) === todayKey) {
          existingIndex = index;
          break;
        }
      }

      if (existingIndex >= 0) {
        const existingMood = state.moods[existingIndex];
        return {
          moods: state.moods.map((entry: Mood, index: number) =>
            index === existingIndex
              ? { ...nextMood, id: existingMood.id }
              : entry
          ),
        };
      }

      const next = [
        ...state.moods,
        { ...nextMood, id: Math.random().toString(36).substr(2, 9) },
      ];
      return { moods: next.length > MAX_MOOD_ENTRIES ? next.slice(-MAX_MOOD_ENTRIES) : next };
    });
  } catch (error) {
    logger.error(`Error ${logLabel}`, error as any);
  }
};

export const createMoodsSlice = (set: any, _get: any) => ({
  addMoodEntry: (mood: Omit<Mood, 'id'>) => {
    addOrUpdateTodaysMood(set, mood, 'adding mood entry');
  },

  addMood: (mood: Omit<Mood, 'id'>) => {
    addOrUpdateTodaysMood(set, mood, 'adding mood');
  },
});
