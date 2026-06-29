/**
 * UI Foundation System
 * Centralized exports for spacing, typography, colors, layout, and theme
 */

// Spacing
export { SPACING, getSafeSpacing, useSafeSpacing } from './spacing';

// Typography
export {
  TYPOGRAPHY,
  scaleFont,
  getLineHeight,
  typographyStyles,
  FONT_FAMILY,
} from './typography';

// Colors
export {
  lightColors,
  darkColors,
  getContrastRatio,
  type ThemeColors,
} from './colors';

// Layout
export {
  MIN_TAP_TARGET,
  getSafeAreaPadding,
  useSafeLayout,
  getHitSlop,
  scaleWidth,
  scaleHeight,
  aspectRatio,
  ASPECT_RATIOS,
} from './layout';

// Theme
export {
  ThemeProvider,
  useTheme,
  getThemedTextStyle,
  type ThemeContextType,
} from './theme';

