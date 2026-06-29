import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Milestone, Mood, OnboardingData, Quote, Walk, ROMEntry, ExerciseEntry } from '@/types';
import { handleForegroundNotificationMaintenance } from '@/utils/notifications';
import { logger } from '@/utils/logger';
import { createRatingSlice } from '@/store/slices/ratingSlice';
import { createNotificationsSlice } from '@/store/slices/notificationsSlice';
import { createMilestonesSlice } from '@/store/slices/milestonesSlice';
import { createMoodsSlice } from '@/store/slices/moodsSlice';
import { createWalkSlice } from '@/store/slices/walkSlice';
import { createROMSlice } from '@/store/slices/romSlice';
import { createExerciseSlice } from '@/store/slices/exerciseSlice';
import { createUiSlice } from '@/store/slices/uiSlice';
import { createPrivacySlice } from '@/store/slices/privacySlice';
import { createJournalSlice, JournalEntry } from '@/store/slices/journalSlice';
import type { Injury, Surgery } from '@/types/injuries';

// Default milestones with proper structure
const DEFAULT_MILESTONES: Milestone[] = [
  {
    id: 'first-day',
    title: 'First day post-surgery',
    description: 'You made it through the first day',
    completed: false,
    completedAt: null,
    targetDays: 1,
  },
  {
    id: 'first-shower',
    title: 'First proper shower',
    description: 'Feeling clean and back to yourself',
    completed: false,
    completedAt: null,
    targetDays: 3,
  },
  {
    id: 'first-walk-out',
    title: 'First walk outside',
    description: 'Fresh air, even just to the front door',
    completed: false,
    completedAt: null,
    targetDays: 5,
  },
  {
    id: 'first-meal-cooked',
    title: 'Cook a meal yourself',
    description: 'Even something simple counts',
    completed: false,
    completedAt: null,
    targetDays: 7,
  },
  {
    id: 'first-rehab',
    title: 'First rehab or follow-up appointment',
    description: 'An important checkpoint',
    completed: false,
    completedAt: null,
    targetDays: 7,
  },
  {
    id: 'see-friends',
    title: 'See friends or family in person',
    description: 'Social connection matters in recovery',
    completed: false,
    completedAt: null,
    targetDays: 10,
  },
  {
    id: 'full-night-sleep',
    title: 'First full night of sleep',
    description: "A real night's rest",
    completed: false,
    completedAt: null,
    targetDays: 14,
  },
  {
    id: 'back-to-routine',
    title: 'Return to your daily routine',
    description: 'Work, school, or normal pattern',
    completed: false,
    completedAt: null,
    targetDays: 21,
  },
  {
    id: 'off-medication',
    title: 'Off pain medication',
    description: 'Only if your clinician agrees — listen to your body',
    completed: false,
    completedAt: null,
    targetDays: 21,
  },
  {
    id: 'drive-short',
    title: 'Drive a short distance',
    description: 'Independence on small trips',
    completed: false,
    completedAt: null,
    targetDays: 28,
  },
  {
    id: 'light-exercise',
    title: 'Light exercise or movement',
    description: 'Moving again, in your own time',
    completed: false,
    completedAt: null,
    targetDays: 35,
  },
  {
    id: 'back-to-hobby',
    title: 'Return to a hobby you missed',
    description: 'Something just for you',
    completed: false,
    completedAt: null,
    targetDays: 60,
  },
];

export interface RecoveryState {
  // Onboarding data
  onboardingData: OnboardingData;
  isOnboardingComplete: boolean;
  hasOnboarded: boolean;
  
  // Surgery data
  surgeryDate: string | null;
  surgeryType: string | null;
  
  // User data
  userId: string | null;
  userName: string | null;
  avatarEmoji?: string | null;
  injuries: Injury[];
  
  // Milestones
  milestones: Milestone[];
  
  // Moods
  moods: Mood[];

  // Walks (minutes walked per day)
  walks: Walk[];

  // ROM (range of motion: extension + flexion degrees per day)
  romEntries: ROMEntry[];

  // Exercise sessions (append-only log, multiple per day)
  exerciseEntries: ExerciseEntry[];

  // Journal
  journalEntries: JournalEntry[];
  
  // Daily prompt tracking
  lastPromptDate: string | null;
  lastDailyPromptDate: string | null;
  // Morning/Evening prompt tracking
  dailyPromptMorningDate: string | null;
  dailyPromptEveningDate: string | null;
  /** Local calendar day when low-mood nudge was shown (`Date.toDateString()`). */
  lowMoodPromptDate: string | null;

  // Current daily quote for continuity
  currentDailyQuote: Quote | null;
  currentDailyQuoteDate: string | null;
  // Favorites
  favoriteQuotes: Quote[];
  
  // Bookmarked articles
  bookmarkedArticles: string[]; // Array of article IDs
  
  // Search history
  searchHistory: string[]; // Array of search queries
  
  // Daily activity tracking
  dailyActivityCount: number;
  lastActivityResetDate: string | null;
  
  // Rating prompt tracking
  appOpenCount: number;
  totalTimeSpent: number;
  sessionStartTime: number | null;
  hasPromptedForReview: boolean;
  lastRatingPromptDate: string | null;
  // Enhanced rating/store keys
  installDate: string | null;
  sessionCount: number;
  rate_lastPromptAt?: string | null;
  rate_promptCount?: number;
  rate_promptCountYear?: number;
  rate_neverAsk?: boolean;
  rate_lastTriggerType?: null | 'milestone' | 'positive_mood' | 'streak' | 'export' | 'manual';
  lastCrashAt?: string | null;
  lastPurchaseFailAt?: string | null;
  
  // Notifications (daily reminders — fixed schedule in notifications.ts)
  notificationsEnabled: boolean;
  notificationsTimezone: string;
  notificationIds: string[];
  notificationsPausedUntil: string | null;
  
  // Surgery prompt dismissal
  surgeryPromptDismissed: boolean;
  
  // First open after onboarding
  isFirstOpenAfterOnboarding: boolean;
  
  // First check-in completion
  hasCompletedFirstCheckIn: boolean;
  
  // Daily task shuffle tracking
  dailyShuffleCount: number;
  lastShuffleResetDate: string | null;
  currentDailyTask: string | null;
  
  // App tour tracking
  hasSeenAppTour: boolean;
  isTourVisible: boolean;
  isTourActuallyRendering: boolean;
  currentTourStep: number;
  
  // Breathing exercise preferences
  breathingGongEnabled: boolean;

  // Privacy / analytics (PostHog)
  analyticsEnabled: boolean;
  
  // Actions
  setOnboardingData: (data: Partial<OnboardingData>) => void;
  completeOnboarding: () => void;
  setHasOnboarded: (value: boolean) => void;
  setOnboardingComplete: (value: boolean) => void;
  setSurgeryDate: (date: string | null) => void;
  setSurgeryType: (type: string) => void;
  setUserId: (id: string) => void;
  setUserName: (name: string) => void;
  setAvatarEmoji: (emoji: string | null) => void;
  addInjury: (injury: Omit<Injury, 'id'>) => void;
  updateInjury: (id: string, updates: Partial<Omit<Injury, 'id'>>) => void;
  removeInjury: (id: string) => void;
  addSurgeryToInjury: (injuryId: string, surgery: Omit<Surgery, 'id'>) => void;
  updateSurgery: (injuryId: string, surgeryId: string, updates: Partial<Omit<Surgery, 'id'>>) => void;
  removeSurgery: (injuryId: string, surgeryId: string) => void;
  setMilestones: (milestones: Milestone[]) => void;
  addMilestone: (milestone: Milestone) => void;
  updateMilestone: (id: string, updates: Partial<Milestone>) => void;
  toggleMilestone: (id: string) => void;
  completeMilestoneWithDate: (id: string, dateAchieved: string | null) => void;
  removeMilestone: (id: string) => void;
  addMoodEntry: (mood: Omit<Mood, 'id'>) => void;
  addMood: (mood: Omit<Mood, 'id'>) => void;
  addOrUpdateTodaysWalk: (minutes: number) => void;
  addOrUpdateTodaysROM: (extension: number, flexion: number) => void;
  addExerciseEntry: (title: string, durationSeconds: number, notes: string) => void;
  setLastPromptDate: (date: string) => void;
  setLastDailyPromptDate: (date: string) => void;
  // Morning/Evening prompt actions
  markDailyPromptShown: (period: 'morning' | 'evening') => void;
  resetDailyPromptFlags: () => void;
  markLowMoodPromptShown: () => void;

  // Daily quote actions
  setCurrentDailyQuote: (quote: Quote) => void;
  getCurrentDailyQuote: () => Quote | null;
  clearCurrentDailyQuote: () => void;
  // Favorite quotes actions
  addFavoriteQuote: (quote: Quote) => void;
  removeFavoriteQuote: (quote: Quote) => void;
  isQuoteFavorited: (quote: Quote) => boolean;
  
  incrementDailyActivityCount: () => void;
  resetDailyActivityCount: () => void;
  pauseNotifications7Days: () => Promise<void>;
  unpauseNotifications: () => Promise<void>;
  toggleNotifications: () => Promise<boolean>;
  setSurgeryPromptDismissed: (dismissed: boolean) => void;
  setIsFirstOpenAfterOnboarding: (value: boolean) => void;
  setHasCompletedFirstCheckIn: (value: boolean) => void;
  
  // Daily task shuffle actions
  shuffleDailyTask: () => void;
  resetDailyShuffleCount: () => void;
  
  // App tour actions
  setHasSeenAppTour: (value: boolean) => void;
  setIsTourVisible: (value: boolean) => void;
  setIsTourActuallyRendering: (value: boolean) => void;
  setCurrentTourStep: (step: number) => void;
  nextTourStep: () => void;
  skipTour: () => void;
  
  // Rating prompt actions
  incrementAppOpenCount: () => void;
  startSession: () => void;
  endSession: () => void;
  shouldShowRatingPrompt: () => boolean;
  setHasPromptedForReview: (value: boolean) => void;
  setLastRatingPromptDate: (date: string) => void;
  
  // Breathing exercise actions
  setBreathingGongEnabled: (value: boolean) => void;

  setAnalyticsEnabled: (value: boolean) => void;
  
  // Modal state reset
  resetModalState: () => void;
  
  resetApp: () => void;
  
  // Bookmark management
  toggleBookmark: (articleId: string) => void;
  isBookmarked: (articleId: string) => boolean;
  
  // Search history management
  addToSearchHistory: (query: string) => void;
  removeFromSearchHistory: (query: string) => void;
  clearSearchHistory: () => void;
}

const initialState = {
  onboardingData: {},
  isOnboardingComplete: false,
  hasOnboarded: false,
  surgeryDate: null,
  surgeryType: null,
  userId: null,
  userName: null,
  avatarEmoji: null,
  injuries: [],
  milestones: [],
  moods: [],
  walks: [],
  romEntries: [],
  exerciseEntries: [],
  lastPromptDate: null,
  lastDailyPromptDate: null,
  dailyPromptMorningDate: null,
  dailyPromptEveningDate: null,
  lowMoodPromptDate: null,
  currentDailyQuote: null,
  currentDailyQuoteDate: null,
  favoriteQuotes: [],
  bookmarkedArticles: [],
  searchHistory: [],
  dailyActivityCount: 0,
  lastActivityResetDate: null,
  notificationsEnabled: false,
  notificationsTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  notificationIds: [],
  notificationsPausedUntil: null,
  
  // Rating prompt initial state
  appOpenCount: 0,
  totalTimeSpent: 0,
  sessionStartTime: null,
  hasPromptedForReview: false,
  lastRatingPromptDate: null,
  installDate: new Date().toISOString(),
  sessionCount: 0,
  rate_lastPromptAt: null,
  rate_promptCount: 0,
  rate_promptCountYear: 0,
  rate_neverAsk: false,
  rate_lastTriggerType: null,
  lastCrashAt: null,
  lastPurchaseFailAt: null,
  surgeryPromptDismissed: false,
  isFirstOpenAfterOnboarding: false,
  hasCompletedFirstCheckIn: false,
  
  // Daily task shuffle initial state
  dailyShuffleCount: 0,
  lastShuffleResetDate: null,
  currentDailyTask: null,
  
  // App tour initial state
  hasSeenAppTour: false,
  isTourVisible: false,
  isTourActuallyRendering: false,
  currentTourStep: 0,
  
  // Breathing exercise preferences
  breathingGongEnabled: true,

  analyticsEnabled: true,
};

const useStore = create<RecoveryState>()(
  persist(
    (set, get) => ({
      ...initialState,
      ...createRatingSlice(set, get),
      ...createNotificationsSlice(set, get),
      ...createMilestonesSlice(set, get),
      ...createMoodsSlice(set, get),
      ...createWalkSlice(set, get),
      ...createROMSlice(set, get),
      ...createExerciseSlice(set, get),
      ...createUiSlice(set, get),
      ...createPrivacySlice(set),
      ...createJournalSlice(set, get),
      
      setAvatarEmoji: (emoji: string | null) => set({ avatarEmoji: emoji }),

      setOnboardingData: (data: Partial<OnboardingData>) => {
        try {
          const currentState = get();
          // Only update if the data is actually different
          const newData = { ...currentState.onboardingData, ...data };
          const hasChanged = JSON.stringify(currentState.onboardingData) !== JSON.stringify(newData);
          
          if (hasChanged) {
            set((state) => ({
              onboardingData: newData
            }));
          }
        } catch (error) {
          logger.error('Error setting onboarding data:', error as any);
        }
      },
      
      completeOnboarding: () => {
        try {
          logger.info('🎵 [MUSIC DEBUG] completeOnboarding() called');
          const { onboardingData } = get();
          
          // Process selected milestones from onboarding
          let finalMilestones: Milestone[] = [];
          
          if (onboardingData.selectedMilestones && onboardingData.selectedMilestones.length > 0) {
            const selectedMilestones: Milestone[] = onboardingData.selectedMilestones.map((title, index) => ({
              id: `custom-${Date.now()}-${index}`,
              title,
              description: 'Custom milestone from onboarding',
              completed: false,
              completedAt: null,
              targetDays: 0,
            }));
            
            finalMilestones = selectedMilestones;
          } else {
            // Fallback to default milestones if no milestones were selected
            finalMilestones = [...DEFAULT_MILESTONES];
          }
          
          logger.info('Selected milestones from onboarding', onboardingData.selectedMilestones);
          logger.info('Final milestones to be set', { count: finalMilestones.length });
          
          logger.info('🎵 [MUSIC DEBUG] Setting onboarding completion state', {
            isOnboardingComplete: true,
            hasOnboarded: true,
            isFirstOpenAfterOnboarding: true
          });

          set({
            isOnboardingComplete: true,
            hasOnboarded: true,
            surgeryDate: onboardingData?.surgeryDate || null,
            surgeryType: onboardingData?.surgeryType || null,
            userName: onboardingData?.userName || onboardingData?.name || null,
            milestones: finalMilestones,
            isFirstOpenAfterOnboarding: true,
          });

          logger.info('🎵 [MUSIC DEBUG] Onboarding state updated successfully');
          
          logger.event('Onboarding completed', {
            milestonesCount: finalMilestones.length
          });
        } catch (error) {
          logger.error('Error completing onboarding', error as any);
        }
      },
      
      setHasOnboarded: (value: boolean) => set({ hasOnboarded: value }),
      setOnboardingComplete: (value: boolean) => set({ isOnboardingComplete: value, hasOnboarded: value }),
      
      setSurgeryDate: (date: string | null) => set({ surgeryDate: date }),
      setSurgeryType: (type: string) => set({ surgeryType: type }),
      setUserId: (id: string) => set({ userId: id }),
      setUserName: (name: string) => set({ userName: name }),
      addInjury: (injury) => set((state) => ({
        injuries: [...state.injuries, { ...injury, id: Date.now().toString() }]
      })),
      updateInjury: (id, updates) => set((state) => ({
        injuries: state.injuries.map(i => i.id === id ? { ...i, ...updates } : i)
      })),
      removeInjury: (id) => set((state) => ({
        injuries: state.injuries.filter(i => i.id !== id)
      })),
      addSurgeryToInjury: (injuryId, surgery) => set((state) => ({
        injuries: state.injuries.map(i =>
          i.id === injuryId
            ? { ...i, surgeries: [...i.surgeries, { ...surgery, id: Date.now().toString() }] }
            : i
        )
      })),
      updateSurgery: (injuryId, surgeryId, updates) => set((state) => ({
        injuries: state.injuries.map(i =>
          i.id === injuryId
            ? { ...i, surgeries: i.surgeries.map(s => 
                s.id === surgeryId ? { ...s, ...updates } : s
              )}
            : i
        )
      })),
      removeSurgery: (injuryId, surgeryId) => set((state) => ({
        injuries: state.injuries.map(i =>
          i.id === injuryId
            ? { ...i, surgeries: i.surgeries.filter(s => s.id !== surgeryId) }
            : i
        )
      })),
      
      setLastPromptDate: (date: string) => set({ lastPromptDate: date }),
      setLastDailyPromptDate: (date: string) => set({ lastDailyPromptDate: date }),
      markDailyPromptShown: (period: 'morning' | 'evening') => {
        try {
          const todayStr = new Date().toDateString();
          if (period === 'morning') {
            set({ dailyPromptMorningDate: todayStr, lastDailyPromptDate: new Date().toISOString() });
          } else {
            set({ dailyPromptEveningDate: todayStr, lastDailyPromptDate: new Date().toISOString() });
          }
        } catch (error) {
          logger.error('Error marking daily prompt shown', error as any);
        }
      },
      resetDailyPromptFlags: () => {
        try {
          set({ dailyPromptMorningDate: null, dailyPromptEveningDate: null, lastDailyPromptDate: null });
        } catch (error) {
          logger.error('Error resetting daily prompt flags', error as any);
        }
      },
      markLowMoodPromptShown: () => {
        try {
          const todayStr = new Date().toDateString();
          set({ lowMoodPromptDate: todayStr });
        } catch (error) {
          logger.error('Error marking low mood prompt shown', error as any);
        }
      },

      // Daily quote actions
      setCurrentDailyQuote: (quote: Quote) => {
        try {
          const today = new Date().toDateString();
          set({
            currentDailyQuote: quote,
            currentDailyQuoteDate: today
          });
        } catch (error) {
          logger.error('Error setting current daily quote', error as any);
        }
      },
      
      getCurrentDailyQuote: () => {
        try {
          const state = get();
          const today = new Date().toDateString();
          
          // Return the stored quote if it's from today
          if (state.currentDailyQuote && state.currentDailyQuoteDate === today) {
            return state.currentDailyQuote;
          }
          
          return null;
        } catch (error) {
          logger.error('Error getting current daily quote', error as any);
          return null;
        }
      },
      
      clearCurrentDailyQuote: () => {
        set({
          currentDailyQuote: null,
          currentDailyQuoteDate: null
        });
      },

      // Favorite quotes actions
      addFavoriteQuote: (quote: Quote) => {
        try {
          const normalize = (q: Quote) => ({
            quote: (q.quote || '').trim(),
            author: (q.author || '').trim(),
          });
          const target = normalize(quote);
          set((state) => {
            const exists = state.favoriteQuotes.some((q: Quote) => {
              const n = normalize(q);
              return n.quote === target.quote && n.author === target.author;
            });
            if (exists) return {} as any;
            return { favoriteQuotes: [...state.favoriteQuotes, quote] } as any;
          });
        } catch (error) {
          logger.error('Error adding favorite quote', error as any);
        }
      },
      removeFavoriteQuote: (quote: Quote) => {
        try {
          const normalize = (q: Quote) => ({
            quote: (q.quote || '').trim(),
            author: (q.author || '').trim(),
          });
          const target = normalize(quote);
          set((state) => ({
            favoriteQuotes: state.favoriteQuotes.filter((q: Quote) => {
              const n = normalize(q);
              return !(n.quote === target.quote && n.author === target.author);
            })
          }));
        } catch (error) {
          logger.error('Error removing favorite quote', error as any);
        }
      },
      isQuoteFavorited: (quote: Quote) => {
        try {
          const state = get();
          const normalize = (q: Quote) => ({
            quote: (q.quote || '').trim(),
            author: (q.author || '').trim(),
          });
          const target = normalize(quote);
          return state.favoriteQuotes.some((q: Quote) => {
            const n = normalize(q);
            return n.quote === target.quote && n.author === target.author;
          });
        } catch (error) {
          logger.error('Error checking favorite quote', error as any);
          return false;
        }
      },
      
      incrementDailyActivityCount: () => 
        set((state) => ({
          dailyActivityCount: state.dailyActivityCount + 1
        })),
      
      resetDailyActivityCount: () => 
        set({
          dailyActivityCount: 0,
          lastActivityResetDate: new Date().toISOString()
        }),
      
      // notifications slice methods are injected via createNotificationsSlice

      // smart scheduling methods are injected via createNotificationsSlice
      
      setSurgeryPromptDismissed: (dismissed: boolean) => 
        set({ surgeryPromptDismissed: dismissed }),
      
      setIsFirstOpenAfterOnboarding: (value: boolean) => 
        set({ isFirstOpenAfterOnboarding: value }),
      
      setHasCompletedFirstCheckIn: (value: boolean) => 
        set({ hasCompletedFirstCheckIn: value }),
      
      // Daily task shuffle actions
      shuffleDailyTask: () => {
        try {
          const state = get();
          const today = new Date().toDateString();
          
          // Check if we need to reset daily count
          if (state.lastShuffleResetDate !== today) {
            set({
              dailyShuffleCount: 0,
              lastShuffleResetDate: today
            });
          }
          
          // Only allow shuffle if under daily limit or if no task exists yet
          if (state.dailyShuffleCount < 3 || !state.currentDailyTask) {
            // Import activities here to avoid circular dependency
            const { ACTIVITIES } = require('@/constants/activities');

            // Pick a random activity, avoiding the current one so "Something
            // else" always changes the suggestion (bounded retry as a safety net).
            let newTask = ACTIVITIES[Math.floor(Math.random() * ACTIVITIES.length)].text;
            let attempts = 0;
            while (
              newTask === state.currentDailyTask &&
              ACTIVITIES.length > 1 &&
              attempts < 20
            ) {
              newTask = ACTIVITIES[Math.floor(Math.random() * ACTIVITIES.length)].text;
              attempts++;
            }

            set((state) => ({
              currentDailyTask: newTask,
              dailyShuffleCount: state.currentDailyTask ? state.dailyShuffleCount + 1 : 1
            }));
          }
        } catch (error) {
          logger.error('Error shuffling daily task', error as any);
        }
      },
      
      resetDailyShuffleCount: () => {
        const today = new Date().toDateString();
        set({
          dailyShuffleCount: 0,
          lastShuffleResetDate: today
        });
      },
      
      // rating slice methods are injected via createRatingSlice
      
      // tour/ui methods are injected via createUiSlice
      
      // Reset modal states that might cause dimming issues
      resetModalState: () => {
        try {
          set({
            isFirstOpenAfterOnboarding: false,
            hasCompletedFirstCheckIn: true,
          });
        } catch (error) {
          logger.error('Error resetting modal state', error as any);
        }
      },
      
      resetApp: () => set((state) => ({
        ...initialState,
        analyticsEnabled: state.analyticsEnabled
      })),
      
      // Bookmark management
      toggleBookmark: (articleId: string) => {
        set((state) => {
          const isBookmarked = state.bookmarkedArticles.includes(articleId);
          return {
            bookmarkedArticles: isBookmarked
              ? state.bookmarkedArticles.filter(id => id !== articleId)
              : [...state.bookmarkedArticles, articleId]
          };
        });
      },
      
      isBookmarked: (articleId: string) => {
        return get().bookmarkedArticles.includes(articleId);
      },
      
      // Search history management
      addToSearchHistory: (query: string) => {
        set((state) => {
          const trimmedQuery = query.trim();
          if (!trimmedQuery) return state;
          
          // Remove if already exists to avoid duplicates
          const filteredHistory = state.searchHistory.filter(q => q !== trimmedQuery);
          // Add to beginning and limit to 10 items
          const newHistory = [trimmedQuery, ...filteredHistory].slice(0, 10);
          
          return {
            searchHistory: newHistory,
          };
        });
      },
      
      removeFromSearchHistory: (query: string) => {
        set((state) => ({
          searchHistory: state.searchHistory.filter(q => q !== query),
        }));
      },
      
      clearSearchHistory: () => {
        set({ searchHistory: [] });
      },
    }),
    {
      name: 'recovery-tracker-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        isOnboardingComplete: state.isOnboardingComplete,
        analyticsEnabled: state.analyticsEnabled,
        hasOnboarded: state.hasOnboarded,
        surgeryDate: state.surgeryDate,
        surgeryType: state.surgeryType,
        userId: state.userId,
        userName: state.userName,
        avatarEmoji: state.avatarEmoji,
        injuries: state.injuries,
        milestones: state.milestones,
        moods: state.moods,
        walks: state.walks,
        romEntries: state.romEntries,
        exerciseEntries: state.exerciseEntries,
        journalEntries: state.journalEntries,
        lastPromptDate: state.lastPromptDate,
        lastDailyPromptDate: state.lastDailyPromptDate,
        dailyPromptMorningDate: state.dailyPromptMorningDate,
        dailyPromptEveningDate: state.dailyPromptEveningDate,
        lowMoodPromptDate: state.lowMoodPromptDate,
        currentDailyQuote: state.currentDailyQuote,
        currentDailyQuoteDate: state.currentDailyQuoteDate,
        favoriteQuotes: state.favoriteQuotes,
        bookmarkedArticles: state.bookmarkedArticles,
        searchHistory: state.searchHistory,
        dailyActivityCount: state.dailyActivityCount,
        lastActivityResetDate: state.lastActivityResetDate,
        appOpenCount: state.appOpenCount,
        sessionCount: state.sessionCount,
        installDate: state.installDate,
        totalTimeSpent: state.totalTimeSpent,
        hasPromptedForReview: state.hasPromptedForReview,
        lastRatingPromptDate: state.lastRatingPromptDate,
        rate_lastPromptAt: state.rate_lastPromptAt,
        rate_promptCount: state.rate_promptCount,
        rate_promptCountYear: state.rate_promptCountYear,
        rate_neverAsk: state.rate_neverAsk,
        rate_lastTriggerType: state.rate_lastTriggerType,
        lastCrashAt: state.lastCrashAt,
        lastPurchaseFailAt: state.lastPurchaseFailAt,
        onboardingData: state.onboardingData,
        notificationsEnabled: state.notificationsEnabled,
        notificationsTimezone: state.notificationsTimezone,
        notificationIds: state.notificationIds,
        notificationsPausedUntil: state.notificationsPausedUntil,
        surgeryPromptDismissed: state.surgeryPromptDismissed,
        isFirstOpenAfterOnboarding: state.isFirstOpenAfterOnboarding,
        hasCompletedFirstCheckIn: state.hasCompletedFirstCheckIn,
        dailyShuffleCount: state.dailyShuffleCount,
        lastShuffleResetDate: state.lastShuffleResetDate,
        currentDailyTask: state.currentDailyTask,
        hasSeenAppTour: state.hasSeenAppTour,
        isTourVisible: state.isTourVisible,
        currentTourStep: state.currentTourStep,
        breathingGongEnabled: state.breathingGongEnabled,
      }),
      onRehydrateStorage: () => (state, error) => {
        if (error || !state) return
        // Migrate existing users who have surgeryDate but no injuries
        if (
          Array.isArray(state.injuries) &&
          state.injuries.length === 0 &&
          state.surgeryDate
        ) {
          const migratedInjury = {
            id: 'migrated-' + Date.now().toString(),
            bodyPart: 'Primary',
            dateOfInjury: null,
            surgeries: [{
              id: 'migrated-surgery-' + Date.now().toString(),
              date: state.surgeryDate.split('T')[0],
              type: state.surgeryType || 'Surgery',
            }]
          }
          // Use setTimeout to run after hydration completes
          setTimeout(() => {
            useStore.getState().addInjury({
              bodyPart: migratedInjury.bodyPart,
              dateOfInjury: migratedInjury.dateOfInjury,
              surgeries: migratedInjury.surgeries,
            })
          }, 0)
        }
      },
    }
  )
);

export { useStore };