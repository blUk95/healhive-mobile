// Breathing phase timing configurations for each exercise
// Each exercise has a pattern of phases that repeat throughout the video
// Note: Videos have a 3-second countdown before the first phase begins

export type BreathingPhase = {
  type: 'inhale' | 'exhale' | 'hold';
  duration: number; // in seconds
};

export type BreathingPattern = {
  id: string;
  phases: BreathingPhase[];
};

// Timing patterns for all breathing exercises
export const BREATHING_TIMINGS: Record<string, BreathingPhase[]> = {
  'calm-breathing': [
    { type: 'inhale', duration: 4 },
    { type: 'exhale', duration: 6 },
  ],
  'relaxation-breathing': [
    { type: 'inhale', duration: 5 },
    { type: 'exhale', duration: 10 },
  ],
  'sleep-breathing': [
    { type: 'inhale', duration: 4 },
    { type: 'hold', duration: 7 },
    { type: 'exhale', duration: 8 },
  ],
  'unwind-breathing': [
    { type: 'inhale', duration: 4 },
    { type: 'hold', duration: 14 },
    { type: 'exhale', duration: 8 },
  ],
  'dream-breathing': [
    { type: 'inhale', duration: 4 },
    { type: 'hold', duration: 12 },
    { type: 'exhale', duration: 8 },
  ],
  'alert-breathing': [
    { type: 'inhale', duration: 4 },
    { type: 'exhale', duration: 2 },
  ],
  'focus-breathing': [
    { type: 'inhale', duration: 4 },
    { type: 'hold', duration: 4 },
    { type: 'exhale', duration: 4 },
    { type: 'hold', duration: 4 },
  ],
  'destress-breathing': [
    { type: 'inhale', duration: 4 },
    { type: 'hold', duration: 4 },
    { type: 'exhale', duration: 6 },
    { type: 'hold', duration: 3 },
  ],
  'stamina-breathing': [
    { type: 'inhale', duration: 6 },
    { type: 'hold', duration: 12 },
    { type: 'exhale', duration: 6 },
  ],
};

// Helper function to get timing pattern for an exercise
export const getBreathingPattern = (exerciseId: string): BreathingPhase[] | null => {
  return BREATHING_TIMINGS[exerciseId] || null;
};

// Calculate total cycle duration for a pattern
export const getCycleDuration = (pattern: BreathingPhase[]): number => {
  return pattern.reduce((total, phase) => total + phase.duration, 0);
};

