/** App Store link for share-out messages (single link at end of each template). */
export const HEALHIVE_APP_STORE_URL = 'https://apps.apple.com/app/id6751166353';

export type ShareTemplateId = 1 | 2 | 3;

/**
 * Templates eligible for random rotation.
 * - Template 3 always included.
 * - Template 2 only if days since surgery > 0.
 * - Template 1 only if days > 0 and at least one completed milestone.
 */
export function getEligibleShareTemplates(
  daysSinceSurgery: number,
  completedMilestoneCount: number
): ShareTemplateId[] {
  const eligible: ShareTemplateId[] = [3];
  if (daysSinceSurgery > 0) {
    eligible.push(2);
    if (completedMilestoneCount > 0) {
      eligible.push(1);
    }
  }
  return eligible;
}

export function pickRandomShareTemplate(
  daysSinceSurgery: number,
  completedMilestoneCount: number
): ShareTemplateId {
  const eligible = getEligibleShareTemplates(daysSinceSurgery, completedMilestoneCount);
  return eligible[Math.floor(Math.random() * eligible.length)];
}

export type ShareEntryType = 'surgery' | 'injury';

const durationIncludesEntryPhrase = (duration: string): boolean =>
  duration.includes('post-surgery') || duration.includes('since injury');

const parseLocalDateKey = (dateKey: string): Date => {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day);
};

/** Calendar months when today is an exact month anniversary (same day-of-month). */
const getExactCalendarMonthDelta = (
  startDateKey: string,
  today: Date = new Date()
): number | null => {
  const start = parseLocalDateKey(startDateKey);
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

/** Human-readable duration for Share Progress copy only (input days unchanged elsewhere). */
export function formatRecoveryDurationForShare(
  days: number,
  recoveryDate: string | null | undefined,
  entryType: ShareEntryType = 'surgery',
  today: Date = new Date()
): string {
  if (recoveryDate) {
    const exactMonths = getExactCalendarMonthDelta(recoveryDate, today);
    if (exactMonths !== null && exactMonths >= 1) {
      const monthLabel = exactMonths > 1 ? 'months' : 'month';
      return entryType === 'injury'
        ? `${exactMonths} ${monthLabel} since injury`
        : `${exactMonths} ${monthLabel} post-surgery`;
    }
    if (days >= 30 && days < 365) {
      const months = Math.max(1, Math.round(days / 30));
      const prefix = months === 1 ? 'about 1 month' : `about ${months} months`;
      return entryType === 'injury' ? `${prefix} since injury` : `${prefix} post-surgery`;
    }
  }

  if (days <= 0) return 'today';
  if (days <= 30) return days === 1 ? '1 day' : `${days} days`;
  if (days <= 83) {
    const weeks = Math.round(days / 7);
    return weeks === 1 ? 'about 1 week' : `about ${weeks} weeks`;
  }
  if (days <= 150) {
    const months = Math.round(days / 30);
    const prefix = months === 1 ? 'about 1 month' : `about ${months} months`;
    return entryType === 'injury' ? `${prefix} since injury` : `${prefix} post-surgery`;
  }
  if (days <= 181) return 'almost half a year';
  if (days <= 329) {
    const months = Math.round(days / 30);
    const prefix = months === 1 ? 'about 1 month' : `about ${months} months`;
    return entryType === 'injury' ? `${prefix} since injury` : `${prefix} post-surgery`;
  }
  if (days <= 364) return 'almost a year';
  const years = Math.round(days / 365);
  if (years <= 1) return 'over a year';
  return `about ${years} years`;
}

export function buildShareProgressMessage(
  templateId: ShareTemplateId,
  daysSinceSurgery: number,
  completedMilestoneCount: number,
  entryType: ShareEntryType = 'surgery',
  recoveryDate: string | null = null,
  today: Date = new Date()
): string {
  const sinceProcedure =
    entryType === 'injury' ? 'since my injury' : 'since my surgery';
  const recoveringFrom =
    entryType === 'injury' ? 'recovering from injury' : 'recovering from surgery';
  const duration = formatRecoveryDurationForShare(
    daysSinceSurgery,
    recoveryDate,
    entryType,
    today
  );

  switch (templateId) {
    case 1:
      return durationIncludesEntryPhrase(duration)
        ? `It's been ${duration} and I've hit ${completedMilestoneCount} milestones I'd written down. Tracking it has actually made a difference. Using HealHive, free in the App Store: ${HEALHIVE_APP_STORE_URL}`
        : `It's been ${duration} ${sinceProcedure} and I've hit ${completedMilestoneCount} milestones I'd written down. Tracking it has actually made a difference. Using HealHive, free in the App Store: ${HEALHIVE_APP_STORE_URL}`;
    case 2:
      return `At ${duration}, I'm logging how recovery actually feels, the bad days as much as the good. Using a small app called HealHive that's been quietly helpful: ${HEALHIVE_APP_STORE_URL}`;
    case 3:
    default:
      return `If anyone else is ${recoveringFrom} and just wants something that helps on the rough days, I've been using HealHive. Breathing exercises, mood tracking, and the rest. Free: ${HEALHIVE_APP_STORE_URL}`;
  }
}
