import { pluralize } from "./string";
import { logger } from '@/utils/logger';

export const getLocalDateKey = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const MIN_RECOVERY_DATE_KEY = '2000-01-01';

const RECOVERY_DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const parseRecoveryDateKeyParts = (
  value: string
): { year: number; month: number; day: number } | null => {
  const match = value.match(RECOVERY_DATE_KEY_PATTERN);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
};

export const formatLocalDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const isValidRecoveryDateKey = (value: unknown): value is string => {
  if (typeof value !== 'string') return false;

  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed === '1970-01-01') return false;

  const parts = parseRecoveryDateKeyParts(trimmed);
  if (!parts) return false;
  if (trimmed < MIN_RECOVERY_DATE_KEY) return false;

  return true;
};

/** Normalize stored recovery values to a local YYYY-MM-DD key (handles legacy ISO prefixes). */
export const coerceRecoveryDateKey = (value: unknown): string | null => {
  if (isValidRecoveryDateKey(value)) {
    return (value as string).trim();
  }
  if (typeof value === 'string') {
    const candidate = value.trim().slice(0, 10);
    if (isValidRecoveryDateKey(candidate)) {
      return candidate;
    }
  }
  return null;
};

export const parseSafeRecoveryDate = (
  value: unknown,
  fallback: Date = new Date()
): Date => {
  const key = coerceRecoveryDateKey(value);
  if (!key) {
    return new Date(fallback.getTime());
  }

  const parts = parseRecoveryDateKeyParts(key)!;
  return new Date(parts.year, parts.month - 1, parts.day);
};

export const getDaysSinceSurgery = (surgeryDate: string | null): number => {
  if (!surgeryDate) return 0;

  const key = coerceRecoveryDateKey(surgeryDate);
  if (!key) return 0;

  try {
    const surgery = parseSafeRecoveryDate(key);
    const today = new Date();

    surgery.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    const diffTime = today.getTime() - surgery.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  } catch (error) {
    logger.error('Error calculating days since surgery', error as any);
    return 0;
  }
};

export type RecoveryEntryType = 'surgery' | 'injury';

const parseLocalDateKey = (dateKey: string): Date | null => {
  const key = coerceRecoveryDateKey(dateKey);
  if (!key) return null;
  const parts = parseRecoveryDateKeyParts(key)!;
  return new Date(parts.year, parts.month - 1, parts.day);
};

/** Calendar months since start when today is an exact month anniversary (same day-of-month). */
const getExactCalendarMonthDelta = (
  startDateKey: string,
  today: Date = new Date()
): number | null => {
  const start = parseLocalDateKey(startDateKey);
  if (!start) return null;
  const end = new Date(today);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  const monthDelta =
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth());

  if (monthDelta <= 0) return null;
  if (end.getDate() !== start.getDate()) return null;

  return monthDelta;
};

export const getTimeSinceSurgeryMessage = (
  surgeryDate: string,
  entryType: RecoveryEntryType = 'surgery'
): string => {
  const days = getDaysSinceSurgery(surgeryDate);
  const isInjury = entryType === 'injury';

  if (days < 0) {
    const until = Math.abs(days);
    if (isInjury) {
      return until === 1 ? "1 day until your injury" : `${until} days until your injury`;
    }
    return until === 1 ? "1 day until surgery" : `${until} days until surgery`;
  }

  if (days === 0) {
    return isInjury ? "Recovery day" : "Surgery day";
  }
  if (days === 1) {
    return isInjury ? "1 day since injury" : "1 day post-surgery";
  }
  if (days < 7) {
    return isInjury ? `${days} days since injury` : `${days} days post-surgery`;
  }
  if (days < 14) {
    const weeks = Math.floor(days / 7);
    const weekLabel = weeks > 1 ? 'weeks' : 'week';
    return isInjury
      ? `${weeks} ${weekLabel} since injury`
      : `${weeks} ${weekLabel} post-surgery`;
  }
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return isInjury ? `${weeks} weeks since injury` : `${weeks} weeks post-surgery`;
  }
  if (days < 365) {
    const exactMonths = getExactCalendarMonthDelta(surgeryDate);
    if (exactMonths !== null) {
      const monthLabel = exactMonths > 1 ? 'months' : 'month';
      return isInjury
        ? `${exactMonths} ${monthLabel} since injury`
        : `${exactMonths} ${monthLabel} post-surgery`;
    }
    const months = Math.max(1, Math.round(days / 30));
    const monthLabel = months > 1 ? 'months' : 'month';
    return isInjury
      ? `about ${months} ${monthLabel} since injury`
      : `about ${months} ${monthLabel} post-surgery`;
  }
  const years = Math.floor(days / 365);
  const remainingMonths = Math.floor((days % 365) / 30);
  if (remainingMonths > 0) {
    const yearLabel = years > 1 ? 'years' : 'year';
    const monthLabel = remainingMonths > 1 ? 'months' : 'month';
    return isInjury
      ? `${years} ${yearLabel} and ${remainingMonths} ${monthLabel} since injury`
      : `${years} ${yearLabel} and ${remainingMonths} ${monthLabel} post-surgery`;
  }
  const yearLabel = years > 1 ? 'years' : 'year';
  return isInjury ? `${years} ${yearLabel} since injury` : `${years} ${yearLabel} post-surgery`;
};

export const getTimeInMonths = (
  surgeryDate: string,
  entryType: RecoveryEntryType = 'surgery'
): string => {
  const days = getDaysSinceSurgery(surgeryDate);
  const isInjury = entryType === 'injury';

  if (days === 0) {
    return isInjury ? "on recovery day" : "on surgery day";
  } else if (days === 1) {
    return "1 day";
  } else if (days < 7) {
    return `${days} days`;
  } else if (days < 30) {
    const weeks = Math.floor(days / 7);
    return `${weeks} week${weeks > 1 ? 's' : ''}`;
  } else if (days < 365) {
    const months = Math.max(1, Math.round(days / 30));
    return `about ${months} month${months > 1 ? 's' : ''}`;
  } else {
    const years = Math.floor(days / 365);
    const remainingMonths = Math.floor((days % 365) / 30);
    if (remainingMonths > 0) {
      return `${years} year${years > 1 ? 's' : ''} and ${remainingMonths} month${remainingMonths > 1 ? 's' : ''}`;
    }
    return `${years} year${years > 1 ? 's' : ''}`;
  }
};

export const getTimeSince = (
  surgeryDate: string,
  entryType: RecoveryEntryType = 'surgery'
): string => {
  return getTimeSinceSurgeryMessage(surgeryDate, entryType);
};

/** Lowercase phrase for "As you are …" onboarding milestone copy (single entry type). */
export const getMilestoneTimePhrase = (
  recoveryDate: string,
  entryType: RecoveryEntryType = 'surgery'
): string => {
  const daysSinceSurgery = getDaysSinceSurgery(recoveryDate);
  const isPreSurgery = daysSinceSurgery < 0;
  const daysUntil = isPreSurgery ? Math.abs(daysSinceSurgery) : 0;
  const isInjury = entryType === 'injury';

  if (isPreSurgery) {
    if (isInjury) {
      if (daysUntil === 0) return 'on recovery day';
      if (daysUntil === 1) return '1 day until your injury';
      if (daysUntil <= 7) return `${daysUntil} days until your injury`;
      if (daysUntil <= 14) {
        const weeks = Math.floor(daysUntil / 7);
        return `${weeks} week${weeks > 1 ? 's' : ''} until your injury`;
      }
      if (daysUntil <= 30) {
        const weeks = Math.floor(daysUntil / 7);
        return `${weeks} weeks until your injury`;
      }
      const months = Math.floor(daysUntil / 30);
      return `${months} month${months > 1 ? 's' : ''} until your injury`;
    }

    if (daysUntil === 0) return 'on surgery day';
    if (daysUntil === 1) return '1 day until surgery';
    if (daysUntil <= 7) return `${daysUntil} days until surgery`;
    if (daysUntil <= 14) {
      const weeks = Math.floor(daysUntil / 7);
      return `${weeks} week${weeks > 1 ? 's' : ''} until surgery`;
    }
    if (daysUntil <= 30) {
      const weeks = Math.floor(daysUntil / 7);
      return `${weeks} weeks until surgery`;
    }
    const months = Math.floor(daysUntil / 30);
    return `${months} month${months > 1 ? 's' : ''} until surgery`;
  }

  if (isInjury) {
    if (daysSinceSurgery === 0) return 'on recovery day';
    if (daysSinceSurgery >= 1 && daysSinceSurgery <= 2) {
      return `${daysSinceSurgery} day${daysSinceSurgery > 1 ? 's' : ''} since injury`;
    }
    if (daysSinceSurgery >= 3 && daysSinceSurgery <= 6) {
      return `${daysSinceSurgery} days since injury`;
    }
    if (daysSinceSurgery >= 7 && daysSinceSurgery <= 13) {
      const weeks = Math.floor(daysSinceSurgery / 7);
      return `${weeks} week${weeks > 1 ? 's' : ''} since injury`;
    }
    if (daysSinceSurgery >= 14 && daysSinceSurgery <= 27) {
      return `${Math.floor(daysSinceSurgery / 7)} weeks since injury`;
    }
    if (daysSinceSurgery >= 28 && daysSinceSurgery <= 89) {
      return `${Math.floor(daysSinceSurgery / 7)} weeks since injury`;
    }
    if (daysSinceSurgery >= 90 && daysSinceSurgery <= 179) {
      const months = Math.floor(daysSinceSurgery / 30);
      return `${months} month${months > 1 ? 's' : ''} since injury`;
    }
    if (daysSinceSurgery >= 180) {
      const months = Math.floor(daysSinceSurgery / 30);
      return `${months} months since injury`;
    }
    return `${daysSinceSurgery} days since injury`;
  }

  if (daysSinceSurgery === 0) return 'on surgery day';
  if (daysSinceSurgery >= 1 && daysSinceSurgery <= 2) {
    return `${daysSinceSurgery} day${daysSinceSurgery > 1 ? 's' : ''} post-surgery`;
  }
  if (daysSinceSurgery >= 3 && daysSinceSurgery <= 6) {
    return `${daysSinceSurgery} days post-surgery`;
  }
  if (daysSinceSurgery >= 7 && daysSinceSurgery <= 13) {
    const weeks = Math.floor(daysSinceSurgery / 7);
    return `${weeks} week${weeks > 1 ? 's' : ''} post-surgery`;
  }
  if (daysSinceSurgery >= 14 && daysSinceSurgery <= 27) {
    return `${Math.floor(daysSinceSurgery / 7)} weeks post-surgery`;
  }
  if (daysSinceSurgery >= 28 && daysSinceSurgery <= 89) {
    return `${Math.floor(daysSinceSurgery / 7)} weeks post-surgery`;
  }
  if (daysSinceSurgery >= 90 && daysSinceSurgery <= 179) {
    const months = Math.floor(daysSinceSurgery / 30);
    return `${months} month${months > 1 ? 's' : ''} post-surgery`;
  }
  if (daysSinceSurgery >= 180) {
    const months = Math.floor(daysSinceSurgery / 30);
    return `${months} months post-surgery`;
  }
  return `${daysSinceSurgery} days post-surgery`;
};

export const formatDate = (date: Date): string => {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

export const isToday = (date: string): boolean => {
  const today = new Date();
  const checkDate = new Date(date);
  
  return today.toDateString() === checkDate.toDateString();
};

export const isYesterday = (date: string): boolean => {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const checkDate = new Date(date);
  
  return yesterday.toDateString() === checkDate.toDateString();
};

export const getChartLabels = (periodDays: Date[], selectedPeriod: number): (string | { day: string; month: string } | { week: string; dates: string })[] => {
  if (selectedPeriod === 7) {
    // Show last 7 days from today
    return periodDays.map((date, index) => {
      // Show "Today" for the most recent day (last in array)
      if (index === periodDays.length - 1) {
        return 'Today';
      }
      const weekday = date.toLocaleDateString('en-US', { weekday: 'short' });
      return weekday;
    });
  } else if (selectedPeriod === 14) {
    // Show last 14 days from today
    return periodDays.map((date, index) => {
      const weekday = date.toLocaleDateString('en-US', { weekday: 'narrow' });
      return weekday;
    });
  } else if (selectedPeriod === 30) {
    // Weekly labels for 30-day view with date ranges
    const weekLabels: (string | { week: string; dates: string })[] = [];
    for (let i = 0; i < 4; i++) {
      const weekStart = periodDays[i * 7];
      const weekEnd = periodDays[i * 7 + 6];
      if (weekStart && weekEnd) {
        const weekNumber = i + 1;
        const startDate = weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const endDate = weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const weekAgoNumber = 4 - weekNumber;
        weekLabels.push({
          week: weekAgoNumber === 0 ? `This\nweek`: `${weekAgoNumber} ${pluralize('week', weekAgoNumber)} ago`,
          dates: ''
        });
      }
    }
    return weekLabels;
  }
  
  return [];
};