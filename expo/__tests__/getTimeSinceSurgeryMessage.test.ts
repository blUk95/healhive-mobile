import { getTimeSinceSurgeryMessage } from '../utils/date';

/** Local YYYY-MM-DD for a date exactly `days` before today (midnight-normalised). */
function surgeryDateDaysAgo(days: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

describe('getTimeSinceSurgeryMessage month boundaries', () => {
  test('29 elapsed days uses week wording, not months', () => {
    expect(getTimeSinceSurgeryMessage(surgeryDateDaysAgo(29))).toBe('4 weeks post-surgery');
  });

  test.each([
    [30, 'about 1 month post-surgery'],
    [59, 'about 2 months post-surgery'],
    [60, 'about 2 months post-surgery'],
    [89, 'about 3 months post-surgery'],
    [90, 'about 3 months post-surgery'],
    [364, 'about 12 months post-surgery'],
  ])('%i elapsed days -> %s', (days, expected) => {
    expect(getTimeSinceSurgeryMessage(surgeryDateDaysAgo(days))).toBe(expected);
  });

  test('89 elapsed days injury wording', () => {
    expect(getTimeSinceSurgeryMessage(surgeryDateDaysAgo(89), 'injury')).toBe(
      'about 3 months since injury'
    );
  });
});

describe('getTimeSinceSurgeryMessage exact calendar-month anniversaries', () => {
  const recoveryDate = '2026-03-31';

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('exact 2-month anniversary omits "about" for surgery', () => {
    jest.setSystemTime(new Date(2026, 4, 31, 12, 0, 0));
    expect(getTimeSinceSurgeryMessage(recoveryDate)).toBe('2 months post-surgery');
  });

  test('exact 2-month anniversary omits "about" for injury', () => {
    jest.setSystemTime(new Date(2026, 4, 31, 12, 0, 0));
    expect(getTimeSinceSurgeryMessage(recoveryDate, 'injury')).toBe('2 months since injury');
  });

  test('one day before anniversary keeps "about"', () => {
    jest.setSystemTime(new Date(2026, 4, 30, 12, 0, 0));
    expect(getTimeSinceSurgeryMessage(recoveryDate)).toBe('about 2 months post-surgery');
  });

  test('one day after anniversary keeps "about"', () => {
    jest.setSystemTime(new Date(2026, 5, 1, 12, 0, 0));
    expect(getTimeSinceSurgeryMessage(recoveryDate)).toBe('about 2 months post-surgery');
  });
});
