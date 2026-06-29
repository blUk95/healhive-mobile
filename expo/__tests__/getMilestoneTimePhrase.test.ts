import { getMilestoneTimePhrase } from '../utils/date';

function recoveryDateDaysAgo(days: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

describe('getMilestoneTimePhrase', () => {
  test('uses surgery wording for surgery entries', () => {
    expect(getMilestoneTimePhrase(recoveryDateDaysAgo(10), 'surgery')).toBe(
      '1 week post-surgery'
    );
  });

  test('uses injury wording for injury entries', () => {
    expect(getMilestoneTimePhrase(recoveryDateDaysAgo(10), 'injury')).toBe(
      '1 week since injury'
    );
  });

  test('uses recovery day for injury on day zero', () => {
    expect(getMilestoneTimePhrase(recoveryDateDaysAgo(0), 'injury')).toBe(
      'on recovery day'
    );
  });

  test('uses surgery day for surgery on day zero', () => {
    expect(getMilestoneTimePhrase(recoveryDateDaysAgo(0), 'surgery')).toBe(
      'on surgery day'
    );
  });
});
