// Shared layout constants for consistent spacing and dimensions

export const SPACING = {
  XS: 4,
  SM: 8,
  MD: 16,
  LG: 24,
  XL: 32,
  XXL: 48,
} as const;

export const BORDER_RADIUS = {
  SM: 8,
  MD: 12,
  LG: 16,
  XL: 24,
  FULL: 9999,
} as const;

export const ELEVATION = {
  LOW: 2,
  MEDIUM: 4,
  HIGH: 8,
  VERY_HIGH: 12,
} as const;

export const SHADOW = {
  LIGHT: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: ELEVATION.LOW,
  },
  MEDIUM: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: ELEVATION.MEDIUM,
  },
  HEAVY: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: ELEVATION.HIGH,
  },
} as const; 