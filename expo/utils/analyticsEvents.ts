// ─── Event name constants ─────────────────────────────────────────────────────
// All PostHog event names live here. Never use raw strings in screens.
// To add a new event: add the constant here + the type in EventProperties below.

export const ANALYTICS_EVENTS = {
  SCREEN_VIEWED: 'screen_viewed',
  ONBOARDING_COMPLETED: 'onboarding_completed',
  MOOD_LOGGED: 'mood_logged',
  BREATHING_STARTED: 'breathing_exercise_started',
  BREATHING_COMPLETED: 'breathing_exercise_completed',
  MEDITATION_STARTED: 'meditation_started',
  ARTICLE_OPENED: 'article_opened',
  ARTICLE_BOOKMARKED: 'article_bookmarked',
  MILESTONE_COMPLETED: 'milestone_completed',
  REMINDER_ENABLED: 'reminder_enabled',
  SURGERY_ADDED_ONBOARDING: 'surgery_added_onboarding',
  JOURNAL_ENTRY_CREATED: 'journal_entry_created',
  JOURNAL_ENTRY_EDITED: 'journal_entry_edited',
  INJURY_ADDED_PROFILE: 'injury_added_profile',
  INJURY_REMOVED: 'injury_removed',
  APP_RESET: 'app_reset',
  LOW_MOOD_PROMPT_SHOWN: 'low_mood_prompt_shown',
  LOW_MOOD_PROMPT_ACTION: 'low_mood_prompt_action',
} as const

// ─── Property shapes ──────────────────────────────────────────────────────────
// TypeScript enforces correct properties at every call site.
// To add a new event: add its Props type and map it in EventProperties.

type ScreenViewedProps = { screen_name: string }
type OnboardingCompletedProps = { surgery_type_set: boolean; milestones_count: number }
type MoodLoggedProps = { has_note: boolean }
type BreathingStartedProps = {
  exercise_id: string
  source?: 'calm_kit_featured' | 'calm_kit_practice' | 'breathing_list'
}
type BreathingCompletedProps = { exercise_id: string; duration_seconds: number }
type MeditationStartedProps = {
  track_id: string
  minutes: number
  source?: 'calm_kit_featured' | 'calm_kit_practice'
}
type ArticleOpenedProps = { article_id: string; article_title: string }
type ArticleBookmarkedProps = { article_id: string }
type SurgeryAddedOnboardingProps = { surgery_count: number }
type JournalEntryCreatedProps = { word_count: number }
type JournalEntryEditedProps = { word_count: number }
type EmptyProps = Record<string, never>
type LowMoodPromptShownProps = { source: 'daily_prompt' | 'mood_tab' }
type LowMoodPromptActionProps = { action: 'open_calm_kit' | 'dismiss' }

export type EventProperties = {
  [ANALYTICS_EVENTS.SCREEN_VIEWED]: ScreenViewedProps
  [ANALYTICS_EVENTS.ONBOARDING_COMPLETED]: OnboardingCompletedProps
  [ANALYTICS_EVENTS.MOOD_LOGGED]: MoodLoggedProps
  [ANALYTICS_EVENTS.BREATHING_STARTED]: BreathingStartedProps
  [ANALYTICS_EVENTS.BREATHING_COMPLETED]: BreathingCompletedProps
  [ANALYTICS_EVENTS.MEDITATION_STARTED]: MeditationStartedProps
  [ANALYTICS_EVENTS.ARTICLE_OPENED]: ArticleOpenedProps
  [ANALYTICS_EVENTS.ARTICLE_BOOKMARKED]: ArticleBookmarkedProps
  [ANALYTICS_EVENTS.MILESTONE_COMPLETED]: EmptyProps
  [ANALYTICS_EVENTS.REMINDER_ENABLED]: EmptyProps
  [ANALYTICS_EVENTS.SURGERY_ADDED_ONBOARDING]: SurgeryAddedOnboardingProps
  [ANALYTICS_EVENTS.JOURNAL_ENTRY_CREATED]: JournalEntryCreatedProps
  [ANALYTICS_EVENTS.JOURNAL_ENTRY_EDITED]: JournalEntryEditedProps
  [ANALYTICS_EVENTS.INJURY_ADDED_PROFILE]: EmptyProps
  [ANALYTICS_EVENTS.INJURY_REMOVED]: EmptyProps,
  [ANALYTICS_EVENTS.APP_RESET]: EmptyProps,
  [ANALYTICS_EVENTS.LOW_MOOD_PROMPT_SHOWN]: LowMoodPromptShownProps,
  [ANALYTICS_EVENTS.LOW_MOOD_PROMPT_ACTION]: LowMoodPromptActionProps
}
