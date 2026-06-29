// Shared animation constants for consistent animations across the app

export const ANIMATION_DURATION = {
  FAST: 200,
  NORMAL: 300,
  SLOW: 500,
  VERY_SLOW: 800,
} as const;

export const ANIMATION_EASING = {
  EASE_OUT: { easing: require('react-native').Easing.out(require('react-native').Easing.cubic) },
  EASE_IN_OUT: { easing: require('react-native').Easing.inOut(require('react-native').Easing.cubic) },
  BOUNCE: { easing: require('react-native').Easing.bounce },
} as const;

export const ANIMATION_VALUES = {
  SCALE_SMALL: 0.8,
  SCALE_NORMAL: 1,
  SCALE_LARGE: 1.1,
  OPACITY_HIDDEN: 0,
  OPACITY_VISIBLE: 1,
  SLIDE_OFFSET: 20,
} as const;

export const STAGGER_DELAY = 100; // ms between staggered animations 