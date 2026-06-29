import { getDaysSinceSurgery, getTimeInMonths } from '../utils/date';

describe('utils/date', () => {
  test('getDaysSinceSurgery returns 0 for null', () => {
    expect(getDaysSinceSurgery(null)).toBe(0);
  });

  test('getDaysSinceSurgery returns negative for future dates', () => {
    const today = new Date();
    const inThreeDays = new Date(today);
    inThreeDays.setDate(today.getDate() + 3);
    const result = getDaysSinceSurgery(inThreeDays.toISOString());
    expect(result).toBeLessThan(0);
    expect(Math.abs(result)).toBeGreaterThanOrEqual(2);
  });

  test('getDaysSinceSurgery computes whole days (UTC-safe)', () => {
    const today = new Date();
    const twoDaysAgo = new Date(today);
    twoDaysAgo.setDate(today.getDate() - 2);
    const iso = twoDaysAgo.toISOString();
    const result = getDaysSinceSurgery(iso);
    expect(result === 1 || result === 2).toBe(true); // guard TZ variance in CI
  });

  test('getTimeInMonths formats months and years phrases', () => {
    const today = new Date();
    const ninetyDaysAgo = new Date(today);
    ninetyDaysAgo.setDate(today.getDate() - 90);
    const iso = ninetyDaysAgo.toISOString();
    const label = getTimeInMonths(iso);
    expect(label).toMatch(/month|months|year/);
  });
});


