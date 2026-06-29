import { logger } from '@/utils/logger';

// Minimal slice creator for rating-related state/actions.
// Types intentionally loose to avoid circular imports with store/index.
export const createRatingSlice = (set: any, get: any) => ({
  incrementAppOpenCount: () => 
    set((state: any) => ({
      appOpenCount: state.appOpenCount + 1,
      sessionCount: (state.sessionCount ?? 0) + 1
    })),

  startSession: () => 
    set({
      sessionStartTime: Date.now()
    }),

  endSession: () => 
    set((state: any) => {
      const sessionTime = state.sessionStartTime ? Date.now() - state.sessionStartTime : 0;
      return {
        totalTimeSpent: state.totalTimeSpent + sessionTime,
        sessionStartTime: null
      };
    }),

  shouldShowRatingPrompt: () => {
    try {
      const state = get();
      if (state.hasPromptedForReview) return false;
      if (state.lastRatingPromptDate) {
        const daysSinceLastPrompt = (Date.now() - new Date(state.lastRatingPromptDate).getTime()) / (1000 * 60 * 60 * 24);
        if (daysSinceLastPrompt < 30) return false;
      }
      if (state.appOpenCount >= 5) return true;
      if (state.totalTimeSpent >= 600000) return true;
      return false;
    } catch (error) {
      logger.error('Error checking rating prompt', error as any);
      return false;
    }
  },

  setHasPromptedForReview: (value: boolean) => 
    set({ hasPromptedForReview: value }),

  setLastRatingPromptDate: (date: string) => 
    set({ lastRatingPromptDate: date }),
});


