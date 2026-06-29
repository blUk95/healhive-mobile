export interface Milestone {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  targetDays: number;
  completedAt?: string | null;
  completedDate?: string;
  /** Local calendar day when the event happened (YYYY-MM-DD). Null/omit = show completion time instead. */
  dateAchieved?: string | null;
}

export interface MoodOption {
  value: number;
  emoji: string;
  label: string;
}

export interface Mood {
  id: string;
  moodValue: number; // 1-5 scale
  moodEmoji: string;
  note?: string | null;
  createdAt: string;
  /** Local calendar day when the mood was logged (YYYY-MM-DD). Optional for backward compatibility with pre-gate entries. */
  localDateKey?: string;
}

export interface Walk {
  id: string;
  minutes: number;
  createdAt: string;
  /** Local calendar day when the walk was logged (YYYY-MM-DD). Optional for backward compatibility with pre-gate entries. */
  localDateKey?: string;
}

export interface ROMEntry {
  id: string;
  extension: number; // degrees, trends toward 0 (better)
  flexion: number; // degrees, trends toward 130+ (better)
  createdAt: string; // ISO string
  localDateKey?: string; // YYYY-MM-DD, local time
}

export interface ExerciseEntry {
  id: string;
  title: string; // e.g. "Morning exercise" — auto-generated
  durationSeconds: number; // total seconds, 0 is valid (no duration)
  notes: string; // free-form, may be empty string
  createdAt: string; // ISO string
  localDateKey: string; // YYYY-MM-DD, local time
}

export interface Quote {
  quote: string;
  author: string;
}

export interface OnboardingData {
  userName?: string;
  name?: string; // Add name property for backward compatibility
  surgeryDate?: string | null;
  surgeryType?: string;
  lookingForward?: string;
  currentFeeling?: {
    value: number;
    emoji: string;
    label: string;
  };
  selectedMilestones?: string[];
  dailyAffirmation?: string;
  lastReflectionIndex?: number;
}

export interface DailyPromptProps {
  visible: boolean;
  onClose: () => void;
}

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
  
  // Milestones
  milestones: Milestone[];
  
  // Moods
  moods: Mood[];
  
  // Daily prompt tracking
  lastPromptDate: string | null;
  lastDailyPromptDate: string | null;
  
  // Daily activity tracking
  dailyActivityCount: number;
  lastActivityResetDate: string | null;
  
  // Rating prompt tracking
  appOpenCount: number;
  totalTimeSpent: number;
  sessionStartTime: number | null;
  hasPromptedForReview: boolean;
  lastRatingPromptDate: string | null;
  
  // Actions
  setOnboardingData: (data: Partial<OnboardingData>) => void;
  completeOnboarding: () => void;
  setHasOnboarded: (value: boolean) => void;
  setOnboardingComplete: (value: boolean) => void;
  setSurgeryDate: (date: string) => void;
  setSurgeryType: (type: string) => void;
  setUserId: (id: string) => void;
  setUserName: (name: string) => void;
  setMilestones: (milestones: Milestone[]) => void;
  addMilestone: (milestone: Milestone) => void;
  updateMilestone: (id: string, updates: Partial<Milestone>) => void;
  toggleMilestone: (id: string) => void;
  completeMilestoneWithDate: (id: string, dateAchieved: string | null) => void;
  addMoodEntry: (mood: Omit<Mood, 'id'>) => void;
  addMood: (mood: Omit<Mood, 'id'>) => void;
  setLastPromptDate: (date: string) => void;
  setLastDailyPromptDate: (date: string) => void;
  incrementDailyActivityCount: () => void;
  resetDailyActivityCount: () => void;
  
  // Rating prompt actions
  incrementAppOpenCount: () => void;
  startSession: () => void;
  endSession: () => void;
  shouldShowRatingPrompt: () => boolean;
  setHasPromptedForReview: (value: boolean) => void;
  setLastRatingPromptDate: (date: string) => void;
  
  resetApp: () => void;
}