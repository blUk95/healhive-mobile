import { logger } from '@/utils/logger';
import type { ROMEntry } from '@/types';
import { getLocalDateKey } from '@/utils/date';

const MAX_ROM_ENTRIES = 730;

export const getROMLocalDateKey = (entry: Pick<ROMEntry, 'createdAt' | 'localDateKey'>): string | null => {
  if (entry.localDateKey) return entry.localDateKey;
  const createdAt = new Date(entry.createdAt);
  if (Number.isNaN(createdAt.getTime())) return null;
  return getLocalDateKey(createdAt);
};

export const selectTodaysROM = (state: { romEntries: ROMEntry[] }): ROMEntry | null => {
  const todayKey = getLocalDateKey();
  for (let index = state.romEntries.length - 1; index >= 0; index--) {
    const entry = state.romEntries[index];
    if (getROMLocalDateKey(entry) === todayKey) {
      return entry;
    }
  }
  return null;
};

export interface ROMSeriesDay {
  dateKey: string;
  date: Date;
  extension: number;
  flexion: number;
}

export interface ROMSeries {
  days: ROMSeriesDay[];
  maxExtension: number;
  maxFlexion: number;
}

// Factory: returns a selector for the last `period` calendar days (oldest -> newest),
// one entry per day with missing days defaulted to 0/0, plus the window's per-metric
// maxima (for chart scaling). Mirrors the per-day, last-write-wins shape the charts use.
export const selectROMSeries = (period: number) => (state: { romEntries: ROMEntry[] }): ROMSeries => {
  const byDate = new Map<string, { extension: number; flexion: number }>();
  for (const entry of state.romEntries) {
    const key = getROMLocalDateKey(entry);
    if (key) byDate.set(key, { extension: entry.extension, flexion: entry.flexion }); // last-write-wins
  }

  const days: ROMSeriesDay[] = [];
  let maxExtension = 0;
  let maxFlexion = 0;
  for (let offset = period - 1; offset >= 0; offset--) {
    const date = new Date();
    date.setDate(date.getDate() - offset);
    const dateKey = getLocalDateKey(date);
    const value = byDate.get(dateKey) ?? { extension: 0, flexion: 0 };
    if (value.extension > maxExtension) maxExtension = value.extension;
    if (value.flexion > maxFlexion) maxFlexion = value.flexion;
    days.push({ dateKey, date, extension: value.extension, flexion: value.flexion });
  }

  return { days, maxExtension, maxFlexion };
};

const addOrUpdateTodaysROMEntry = (
  set: any,
  extension: number,
  flexion: number,
  logLabel: string
) => {
  try {
    const now = new Date();
    const todayKey = getLocalDateKey(now);
    const nextEntry = {
      extension,
      flexion,
      createdAt: now.toISOString(),
      localDateKey: todayKey,
    };

    set((state: any) => {
      let existingIndex = -1;
      for (let index = state.romEntries.length - 1; index >= 0; index--) {
        if (getROMLocalDateKey(state.romEntries[index]) === todayKey) {
          existingIndex = index;
          break;
        }
      }

      if (existingIndex >= 0) {
        const existingEntry = state.romEntries[existingIndex];
        return {
          romEntries: state.romEntries.map((entry: ROMEntry, index: number) =>
            index === existingIndex
              ? { ...nextEntry, id: existingEntry.id }
              : entry
          ),
        };
      }

      const next = [
        ...state.romEntries,
        { ...nextEntry, id: Math.random().toString(36).substr(2, 9) },
      ];
      return { romEntries: next.length > MAX_ROM_ENTRIES ? next.slice(-MAX_ROM_ENTRIES) : next };
    });
  } catch (error) {
    logger.error(`Error ${logLabel}`, error as any);
  }
};

export const createROMSlice = (set: any, _get: any) => ({
  addOrUpdateTodaysROM: (extension: number, flexion: number) => {
    addOrUpdateTodaysROMEntry(set, extension, flexion, 'adding ROM entry');
  },
});
