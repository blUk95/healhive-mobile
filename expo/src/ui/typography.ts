import { PixelRatio, Platform } from 'react-native';

/**
 * Typography scale for consistent font sizes
 * Values in points (pt)
 */
export const TYPOGRAPHY = {
  h1: 32,
  h2: 24,
  h3: 20,
  body: 16,
  caption: 14,
  small: 12,
} as const;

/**
 * Scale font size based on device font scale (accessibility)
 * @param baseSize - Base font size in points
 * @param maxScale - Maximum scale factor (default: 1.5)
 * @returns Scaled font size
 */
export const scaleFont = (baseSize: number, maxScale: number = 1.5): number => {
  const fontScale = PixelRatio.getFontScale();
  const scaledSize = baseSize * Math.min(fontScale, maxScale);
  return PixelRatio.roundToNearestPixel(scaledSize);
};

/**
 * Get line height for a given font size
 * Uses 1.5x ratio for optimal readability
 * @param fontSize - Font size in points
 * @returns Line height in points
 */
export const getLineHeight = (fontSize: number): number => {
  return Math.round(fontSize * 1.5);
};

/**
 * Typography styles with accessibility support
 */
export const typographyStyles = {
  h1: {
    fontSize: scaleFont(TYPOGRAPHY.h1),
    lineHeight: getLineHeight(TYPOGRAPHY.h1),
    allowFontScaling: true,
  },
  h2: {
    fontSize: scaleFont(TYPOGRAPHY.h2),
    lineHeight: getLineHeight(TYPOGRAPHY.h2),
    allowFontScaling: true,
  },
  h3: {
    fontSize: scaleFont(TYPOGRAPHY.h3),
    lineHeight: getLineHeight(TYPOGRAPHY.h3),
    allowFontScaling: true,
  },
  body: {
    fontSize: scaleFont(TYPOGRAPHY.body),
    lineHeight: getLineHeight(TYPOGRAPHY.body),
    allowFontScaling: true,
  },
  caption: {
    fontSize: scaleFont(TYPOGRAPHY.caption),
    lineHeight: getLineHeight(TYPOGRAPHY.caption),
    allowFontScaling: true,
  },
  small: {
    fontSize: scaleFont(TYPOGRAPHY.small),
    lineHeight: getLineHeight(TYPOGRAPHY.small),
    allowFontScaling: true,
  },
} as const;

/**
 * Default font family preferences
 */
export const FONT_FAMILY = {
  regular: Platform.select({
    ios: 'System',
    android: 'Roboto',
    default: 'System',
  }),
  bold: Platform.select({
    ios: 'System',
    android: 'Roboto',
    default: 'System',
  }),
  semibold: Platform.select({
    ios: 'System',
    android: 'Roboto',
    default: 'System',
  }),
} as const;

