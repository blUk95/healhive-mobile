import type { Milestone } from '@/types';
import { getLocalDateKey, coerceRecoveryDateKey, parseSafeRecoveryDate } from '@/utils/date';

/** Local calendar day as ISO date (YYYY-MM-DD). */
export function milestoneDateToLocalISO(d: Date): string {
  return getLocalDateKey(d);
}

export function parseMilestoneLocalISO(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

/** Date used for the picker when editing an existing completed milestone. */
export function milestonePickerInitialDate(m: Milestone): Date {
  if (m.dateAchieved) {
    return parseMilestoneLocalISO(m.dateAchieved);
  }
  if (m.completedAt) {
    return new Date(m.completedAt);
  }
  return new Date();
}

/** Prefer user-set achievement day; otherwise when they marked done in the app. */
export function milestoneEffectiveAchievedAt(m: Milestone): string | null {
  if (!m.completed) return null;
  if (m.dateAchieved) return m.dateAchieved;
  if (m.completedAt) return m.completedAt;
  return null;
}

/**
 * Single-line label for lists: "Achieved on 12 Apr 2026".
 * Returns null if not completed or no date to show.
 */
export function formatMilestoneAchievedOnLabel(m: Milestone): string | null {
  if (!m.completed) return null;
  const raw = milestoneEffectiveAchievedAt(m);
  if (!raw) return null;
  const d = m.dateAchieved ? parseMilestoneLocalISO(m.dateAchieved) : new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  const formatted = d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return `Achieved on ${formatted}`;
}

/**
 * Recovery "day number" a milestone was reached on — days between the surgery/
 * injury date and the achieved date. Returns null when not completed, no
 * surgery date is set, or the achieved date predates the surgery date.
 */
export function getMilestoneRecoveryDay(
  m: Milestone,
  surgeryDate: string | null
): number | null {
  if (!m.completed || !surgeryDate) return null;
  const surgeryKey = coerceRecoveryDateKey(surgeryDate);
  if (!surgeryKey) return null;
  const raw = milestoneEffectiveAchievedAt(m);
  if (!raw) return null;
  const achieved = m.dateAchieved ? parseMilestoneLocalISO(m.dateAchieved) : new Date(raw);
  if (Number.isNaN(achieved.getTime())) return null;
  const surgery = parseSafeRecoveryDate(surgeryKey);
  surgery.setHours(0, 0, 0, 0);
  achieved.setHours(0, 0, 0, 0);
  const diffDays = Math.floor((achieved.getTime() - surgery.getTime()) / 86_400_000);
  return diffDays >= 0 ? diffDays : null;
}

/**
 * Timeline row label: "Reached on day N" when a recovery day is known,
 * otherwise the dated "Achieved on …" fallback, otherwise a plain "Reached".
 */
export function formatMilestoneReachedLabel(
  m: Milestone,
  surgeryDate: string | null
): string | null {
  if (!m.completed) return null;
  const day = getMilestoneRecoveryDay(m, surgeryDate);
  if (day !== null) return `Reached on day ${day}`;
  return formatMilestoneAchievedOnLabel(m) ?? 'Reached';
}
