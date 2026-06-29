import { logger } from '@/utils/logger';
import type { ExerciseEntry } from '@/types';
import { getLocalDateKey } from '@/utils/date';

const MAX_EXERCISE_ENTRIES = 365;

// Append-only log: multiple entries per day are allowed (no per-day dedup).
//
// Stable selector: `.sort()` returns a fresh array, which would make Zustand's
// getSnapshot fail its reference-equality check and re-render forever. We cache
// the sorted result keyed by the `exerciseEntries` array reference. The slice
// replaces that reference on every mutation (`[...state.exerciseEntries, entry]`),
// so the cache invalidates exactly when the data changes and returns the same
// reference otherwise.
let sortCacheInput: ExerciseEntry[] | null = null;
let sortCacheOutput: ExerciseEntry[] = [];

export const selectRecentExerciseEntries = (
  state: { exerciseEntries: ExerciseEntry[] }
): ExerciseEntry[] => {
  if (state.exerciseEntries !== sortCacheInput) {
    sortCacheInput = state.exerciseEntries;
    sortCacheOutput = state.exerciseEntries
      .slice()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
  return sortCacheOutput;
};

const addExerciseEntryToState = (
  set: any,
  title: string,
  durationSeconds: number,
  notes: string,
  logLabel: string
) => {
  try {
    const now = new Date();
    const entry: ExerciseEntry = {
      id: Math.random().toString(36).substr(2, 9),
      title,
      durationSeconds,
      notes,
      createdAt: now.toISOString(),
      localDateKey: getLocalDateKey(now),
    };

    set((state: any) => {
      const next = [...state.exerciseEntries, entry];
      return {
        exerciseEntries:
          next.length > MAX_EXERCISE_ENTRIES ? next.slice(-MAX_EXERCISE_ENTRIES) : next,
      };
    });
  } catch (error) {
    logger.error(`Error ${logLabel}`, error as any);
  }
};

export const createExerciseSlice = (set: any, _get: any) => ({
  addExerciseEntry: (title: string, durationSeconds: number, notes: string) => {
    addExerciseEntryToState(set, title, durationSeconds, notes, 'adding exercise entry');
  },
});
