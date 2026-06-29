import { getRecoveryCopyContext } from '../types/injuries';
import type { Injury } from '../types/injuries';

function injuryWithEntries(
  entries: Array<{ date: string; entryType?: 'surgery' | 'injury' }>
): Injury[] {
  return [
    {
      id: 'primary',
      bodyPart: 'Primary',
      dateOfInjury: null,
      surgeries: entries.map((entry, index) => ({
        id: String(index + 1),
        date: entry.date,
        type: entry.entryType === 'injury' ? 'Injury' : 'Surgery',
        entryType: entry.entryType,
      })),
    },
  ];
}

describe('getRecoveryCopyContext', () => {
  test('returns none when there are no entries', () => {
    expect(getRecoveryCopyContext([])).toBe('none');
    expect(getRecoveryCopyContext(injuryWithEntries([]))).toBe('none');
  });

  test('returns surgery when only surgery entries exist', () => {
    expect(
      getRecoveryCopyContext(
        injuryWithEntries([{ date: '2026-03-31', entryType: 'surgery' }])
      )
    ).toBe('surgery');
  });

  test('returns injury when only injury entries exist', () => {
    expect(
      getRecoveryCopyContext(
        injuryWithEntries([{ date: '2026-05-31', entryType: 'injury' }])
      )
    ).toBe('injury');
  });

  test('returns mixed when both surgery and injury entries exist', () => {
    expect(
      getRecoveryCopyContext(
        injuryWithEntries([
          { date: '2026-03-31', entryType: 'surgery' },
          { date: '2026-05-31', entryType: 'injury' },
        ])
      )
    ).toBe('mixed');
  });

  test('returns mixed when an older surgery and newer injury both exist', () => {
    expect(
      getRecoveryCopyContext(
        injuryWithEntries([
          { date: '2026-03-31', entryType: 'surgery' },
          { date: '2026-05-31', entryType: 'injury' },
        ])
      )
    ).toBe('mixed');
  });

  test('returns none when entries have no valid dates', () => {
    expect(
      getRecoveryCopyContext(
        injuryWithEntries([
          { date: '', entryType: 'surgery' },
          { date: 'not-a-date', entryType: 'injury' },
        ])
      )
    ).toBe('none');
  });

  test('treats missing entryType as surgery', () => {
    expect(
      getRecoveryCopyContext(
        injuryWithEntries([
          { date: '2026-03-31' },
          { date: '2026-05-31', entryType: 'injury' },
        ])
      )
    ).toBe('mixed');
  });
});
