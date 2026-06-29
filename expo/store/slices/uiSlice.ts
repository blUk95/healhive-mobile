export const createUiSlice = (set: any, get: any) => ({
  // App tour flags
  hasSeenAppTour: false,
  isTourVisible: false,
  /** True only while GlobalTourOverlay has mounted its Modal (not when it early-returns null). Drives tab bar visibility. */
  isTourActuallyRendering: false,
  currentTourStep: 0,

  setHasSeenAppTour: (value: boolean) => set({ hasSeenAppTour: value }),
  setIsTourVisible: (value: boolean) => set({ isTourVisible: value }),
  setIsTourActuallyRendering: (value: boolean) => set({ isTourActuallyRendering: value }),
  setCurrentTourStep: (step: number) => set({ currentTourStep: step }),
  nextTourStep: () => {
    const state = get();
    const prevStep = state.currentTourStep ?? 0;
    const nextStep = prevStep + 1;
    if (nextStep >= 10) {
      set({ isTourVisible: false, hasSeenAppTour: true, currentTourStep: 0 });
    } else {
      set({ currentTourStep: nextStep });
    }
  },
  skipTour: () => set({ isTourVisible: false, hasSeenAppTour: true, currentTourStep: 0 }),

  // Breathing exercise preferences
  breathingGongEnabled: true,
  setBreathingGongEnabled: (value: boolean) => set({ breathingGongEnabled: value }),
});

