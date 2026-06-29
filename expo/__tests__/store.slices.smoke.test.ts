import { useStore } from '../store';
import { getLocalDateKey } from '../utils/date';

describe('store slices smoke', () => {
  afterEach(() => {
    jest.useRealTimers();
    useStore.setState({ moods: [], lowMoodPromptDate: null });
  });

  test('store exposes first-check-in onboarding actions', () => {
    const s = useStore.getState() as any;
    expect(typeof s.setIsFirstOpenAfterOnboarding).toBe('function');
    expect(typeof s.setHasCompletedFirstCheckIn).toBe('function');
  });

  test('tour slice: next/skip flow', () => {
    const s1 = useStore.getState() as any;
    expect(s1.currentTourStep).toBe(0);
    s1.nextTourStep();
    const s2 = useStore.getState() as any;
    expect(s2.currentTourStep).toBe(1);
    s2.skipTour();
    const s3 = useStore.getState() as any;
    expect(s3.isTourVisible).toBe(false);
    expect(s3.hasSeenAppTour).toBe(true);
    expect(s3.currentTourStep).toBe(0);
  });

  test('notifications slice: toggle + pause + unpause exist', () => {
    const s = useStore.getState() as any;
    expect(typeof s.toggleNotifications).toBe('function');
    expect(typeof s.pauseNotifications7Days).toBe('function');
    expect(typeof s.unpauseNotifications).toBe('function');
  });

  test('milestones: completeMilestoneWithDate sets dateAchieved and preserves completion stamp', () => {
    const s = useStore.getState() as any;
    expect(typeof s.completeMilestoneWithDate).toBe('function');
    s.setMilestones([
      {
        id: 'smoke-ms-1',
        title: 'Test milestone',
        completed: false,
        targetDays: 1,
        completedAt: null,
      },
    ]);
    s.completeMilestoneWithDate('smoke-ms-1', '2026-04-12');
    const m = useStore.getState().milestones.find((x: { id: string }) => x.id === 'smoke-ms-1');
    expect(m?.completed).toBe(true);
    expect(m?.dateAchieved).toBe('2026-04-12');
    expect(m?.completedAt).toBeTruthy();
    s.toggleMilestone('smoke-ms-1');
    const m2 = useStore.getState().milestones.find((x: { id: string }) => x.id === 'smoke-ms-1');
    expect(m2?.completed).toBe(false);
    expect(m2?.dateAchieved).toBeNull();
  });

  test('moods slice: cap mood growth at 1000', () => {
    jest.useFakeTimers();
    const initialCount = useStore.getState().moods.length;
    for (let i = 0; i < 1100; i++) {
      // Each iteration is a different local day so the one-per-day gate doesn't collapse them.
      jest.setSystemTime(new Date(2024, 0, i + 1, 12, 0, 0));
      useStore.getState().addMood({
        moodValue: 3,
        moodEmoji: '🙂',
        note: null,
        createdAt: new Date().toISOString(),
      });
    }
    const moods = useStore.getState().moods;
    expect(moods.length).toBeLessThanOrEqual(1000);
    expect(moods.length).toBeGreaterThan(initialCount);
  });

  test('moods slice: same-day mood submissions overwrite the existing mood', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 4, 9, 9, 0, 0));

    useStore.getState().addMood({
      moodValue: 2,
      moodEmoji: '😢',
      note: 'morning',
      createdAt: new Date().toISOString(),
    });

    const firstMood = useStore.getState().moods[useStore.getState().moods.length - 1];
    expect(firstMood.localDateKey).toBe(getLocalDateKey());
    const firstId = firstMood.id;
    const beforeCount = useStore.getState().moods.length;

    jest.setSystemTime(new Date(2026, 4, 9, 18, 30, 0));
    useStore.getState().addMood({
      moodValue: 5,
      moodEmoji: '🤩',
      note: 'evening',
      createdAt: new Date().toISOString(),
    });

    const afterMoods = useStore.getState().moods;
    expect(afterMoods.length).toBe(beforeCount);
    const todays = afterMoods.filter((m) => m.localDateKey === getLocalDateKey());
    expect(todays).toHaveLength(1);
    expect(todays[0].id).toBe(firstId);
    expect(todays[0].moodValue).toBe(5);
    expect(todays[0].note).toBe('evening');
  });

  test('moods slice: different local days keep separate mood entries', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 4, 9, 23, 59, 0));

    useStore.getState().addMood({
      moodValue: 2,
      moodEmoji: '😢',
      note: null,
      createdAt: new Date().toISOString(),
    });
    const firstKey = getLocalDateKey();

    jest.setSystemTime(new Date(2026, 4, 10, 0, 1, 0));
    useStore.getState().addMood({
      moodValue: 4,
      moodEmoji: '😄',
      note: null,
      createdAt: new Date().toISOString(),
    });
    const secondKey = getLocalDateKey();

    const moods = useStore.getState().moods;
    const firstDay = moods.filter((m) => m.localDateKey === firstKey);
    const secondDay = moods.filter((m) => m.localDateKey === secondKey);
    expect(firstKey).not.toBe(secondKey);
    expect(firstDay).toHaveLength(1);
    expect(secondDay).toHaveLength(1);
    expect(firstDay[0].moodValue).toBe(2);
    expect(secondDay[0].moodValue).toBe(4);
  });

  test("low mood prompt: markLowMoodPromptShown sets toDateString; same-day blocks repeat; new day allows again", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 3, 15, 10, 0, 0));
    const day1 = new Date().toDateString();

    useStore.setState({ lowMoodPromptDate: null });
    expect(useStore.getState().lowMoodPromptDate).toBeNull();

    useStore.getState().markLowMoodPromptShown();
    expect(useStore.getState().lowMoodPromptDate).toBe(day1);
    expect(useStore.getState().lowMoodPromptDate === new Date().toDateString()).toBe(
      true
    );

    jest.setSystemTime(new Date(2026, 3, 15, 22, 0, 0));
    expect(useStore.getState().lowMoodPromptDate === new Date().toDateString()).toBe(
      true
    );

    jest.setSystemTime(new Date(2026, 3, 16, 8, 0, 0));
    expect(useStore.getState().lowMoodPromptDate === new Date().toDateString()).toBe(
      false
    );

    jest.useRealTimers();
  });
});
