import {
  buildShareProgressMessage,
  formatRecoveryDurationForShare,
} from '../utils/shareProgressMessage';

const RECOVERY_DATE = '2026-03-31';

const TEMPLATE_2_BAD_PHRASES = [
  'for 2 months since injury now',
  'for 2 months post-surgery now',
  'for about 2 months since injury now',
  'for about 2 months post-surgery now',
  "I'm 2 months since injury now",
  "I'm 2 months post-surgery now",
  "I'm about 2 months since injury now",
  "I'm about 2 months post-surgery now",
] as const;

const expectTemplate2AvoidsBadPhrasing = (message: string) => {
  for (const phrase of TEMPLATE_2_BAD_PHRASES) {
    expect(message).not.toContain(phrase);
  }
};

describe('formatRecoveryDurationForShare exact calendar months', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('surgery exact 2-month anniversary omits "about"', () => {
    const today = new Date(2026, 4, 31, 12, 0, 0);
    jest.setSystemTime(today);
    expect(formatRecoveryDurationForShare(61, RECOVERY_DATE, 'surgery', today)).toBe(
      '2 months post-surgery'
    );
  });

  test('injury exact 2-month anniversary omits "about"', () => {
    const today = new Date(2026, 4, 31, 12, 0, 0);
    jest.setSystemTime(today);
    expect(formatRecoveryDurationForShare(61, RECOVERY_DATE, 'injury', today)).toBe(
      '2 months since injury'
    );
  });

  test('one day before anniversary keeps approximate month wording', () => {
    const today = new Date(2026, 4, 30, 12, 0, 0);
    jest.setSystemTime(today);
    expect(formatRecoveryDurationForShare(60, RECOVERY_DATE, 'surgery', today)).toBe(
      'about 2 months post-surgery'
    );
  });

  test('one day after anniversary keeps approximate month wording', () => {
    const today = new Date(2026, 5, 1, 12, 0, 0);
    jest.setSystemTime(today);
    expect(formatRecoveryDurationForShare(62, RECOVERY_DATE, 'surgery', today)).toBe(
      'about 2 months post-surgery'
    );
  });
});

describe('buildShareProgressMessage duration wording', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const exactAnniversary = new Date(2026, 4, 31, 12, 0, 0);
  const dayBeforeAnniversary = new Date(2026, 4, 30, 12, 0, 0);

  test('template 1 surgery exact month avoids duplicate since my surgery', () => {
    jest.setSystemTime(exactAnniversary);
    const message = buildShareProgressMessage(
      1,
      61,
      2,
      'surgery',
      RECOVERY_DATE,
      exactAnniversary
    );
    expect(message).toContain('2 months post-surgery');
    expect(message).not.toContain('about 2 months');
    expect(message).not.toContain('since my surgery');
    expect(message).toMatch(/It's been 2 months post-surgery and I've hit/);
  });

  test('template 1 injury exact month avoids duplicate since my injury', () => {
    jest.setSystemTime(exactAnniversary);
    const message = buildShareProgressMessage(
      1,
      61,
      2,
      'injury',
      RECOVERY_DATE,
      exactAnniversary
    );
    expect(message).toContain('2 months since injury');
    expect(message).not.toContain('about 2 months');
    expect(message).not.toContain('since my injury');
    expect(message).toMatch(/It's been 2 months since injury and I've hit/);
  });

  test('template 2 surgery exact month uses natural At-duration wording', () => {
    jest.setSystemTime(exactAnniversary);
    const message = buildShareProgressMessage(
      2,
      61,
      0,
      'surgery',
      RECOVERY_DATE,
      exactAnniversary
    );
    expect(message).toContain(
      "At 2 months post-surgery, I'm logging how recovery actually feels"
    );
    expect(message).not.toContain('about 2 months');
    expectTemplate2AvoidsBadPhrasing(message);
  });

  test('template 2 injury exact month uses natural At-duration wording', () => {
    jest.setSystemTime(exactAnniversary);
    const message = buildShareProgressMessage(
      2,
      61,
      0,
      'injury',
      RECOVERY_DATE,
      exactAnniversary
    );
    expect(message).toContain(
      "At 2 months since injury, I'm logging how recovery actually feels"
    );
    expect(message).not.toContain('about 2 months');
    expectTemplate2AvoidsBadPhrasing(message);
  });

  test('template 2 approximate surgery uses natural At-duration wording', () => {
    jest.setSystemTime(dayBeforeAnniversary);
    const message = buildShareProgressMessage(
      2,
      60,
      0,
      'surgery',
      RECOVERY_DATE,
      dayBeforeAnniversary
    );
    expect(message).toContain(
      "At about 2 months post-surgery, I'm logging how recovery actually feels"
    );
    expectTemplate2AvoidsBadPhrasing(message);
  });

  test('template 1 approximate month avoids duplicate since my surgery', () => {
    jest.setSystemTime(dayBeforeAnniversary);
    const message = buildShareProgressMessage(
      1,
      60,
      2,
      'surgery',
      RECOVERY_DATE,
      dayBeforeAnniversary
    );
    expect(message).toContain('about 2 months post-surgery');
    expect(message).not.toContain('since my surgery');
    expect(message).not.toMatch(/It's been 2 months post-surgery and/);
  });

  test('app-style share call passes recoveryDate for exact month template 2', () => {
    jest.setSystemTime(exactAnniversary);
    const effectiveSurgeryDate = RECOVERY_DATE;
    const daysSinceSurgery = 61;
    const message = buildShareProgressMessage(
      2,
      daysSinceSurgery,
      0,
      'surgery',
      effectiveSurgeryDate,
      exactAnniversary
    );
    expect(message).toContain(
      "At 2 months post-surgery, I'm logging how recovery actually feels"
    );
    expect(message).not.toContain('about 2 months');
  });

  test('app-style share call without recoveryDate keeps non-month duration fallback', () => {
    jest.setSystemTime(exactAnniversary);
    const daysSinceSurgery = 61;
    const message = buildShareProgressMessage(2, daysSinceSurgery, 0, 'surgery', null, exactAnniversary);
    expect(message).toContain("At about 9 weeks, I'm logging how recovery actually feels");
    expect(message).not.toContain('post-surgery');
  });

  test('template 2 approximate injury uses natural At-duration wording', () => {
    const dayAfter = new Date(2026, 5, 1, 12, 0, 0);
    jest.setSystemTime(dayAfter);
    const message = buildShareProgressMessage(
      2,
      62,
      0,
      'injury',
      RECOVERY_DATE,
      dayAfter
    );
    expect(message).toContain(
      "At about 2 months since injury, I'm logging how recovery actually feels"
    );
    expectTemplate2AvoidsBadPhrasing(message);
  });
});
