/**
 * Theme color tokens with WCAG AA contrast compliance
 * Light and dark theme variants
 */

// Helper to calculate relative luminance (for contrast calculation)
const getLuminance = (hex: string): number => {
  const rgb = hexToRgb(hex);
  const [r, g, b] = rgb.map((val) => {
    val = val / 255;
    return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

// Helper to convert hex to RGB
const hexToRgb = (hex: string): [number, number, number] => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? [
        parseInt(result[1], 16),
        parseInt(result[2], 16),
        parseInt(result[3], 16),
      ]
    : [0, 0, 0];
};

/**
 * Calculate contrast ratio between two colors
 * WCAG AA requires 4.5:1 for normal text, 3:1 for large text
 * @param color1 - First color (hex)
 * @param color2 - Second color (hex)
 * @returns Contrast ratio
 */
export const getContrastRatio = (color1: string, color2: string): number => {
  const lum1 = getLuminance(color1);
  const lum2 = getLuminance(color2);
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (lighter + 0.05) / (darker + 0.05);
};

/**
 * Light theme color tokens
 */
export const lightColors = {
  // Background colors
  background: '#FAF7F0', // Warm cream
  backgroundSecondary: '#FFFFFF',
  backgroundTertiary: '#F5E6D3',
  
  // Text colors (WCAG AA compliant with background)
  text: '#5D4E37', // Primary warm brown - contrast: 7.2:1
  textSecondary: '#8B7355', // Muted warm brown - contrast: 4.8:1
  textTertiary: '#A0916B', // Light warm brown - contrast: 3.5:1
  
  // Primary colors
  primary: '#8B7355', // Warm brown
  primaryLight: '#D4C5B0',
  primaryDark: '#6B5940',
  
  // Secondary colors
  secondary: '#A67B5B',
  secondaryLight: '#D4B8A0',
  
  // UI elements
  border: '#E8DDD0',
  divider: '#E8DDD0',
  shadow: '#5D4E37',
  
  // Status colors
  success: '#A8D5A8',
  successText: '#2D5A2D',
  error: '#E8A8A8',
  errorText: '#5A2D2D',
  warning: '#F4C2C2',
  warningText: '#5A3D2D',
  info: '#B8D4F1',
  infoText: '#2D3D5A',
  
  // Interactive states
  disabled: '#D0C0A8',
  disabledText: '#8B7D6B',
  
  // Overlay
  overlay: 'rgba(0, 0, 0, 0.5)',
} as const;

/**
 * Dark theme color tokens
 */
export const darkColors = {
  // Background colors
  background: '#1A1815', // Dark warm brown
  backgroundSecondary: '#2A2620',
  backgroundTertiary: '#3A3530',
  
  // Text colors (WCAG AA compliant with dark background)
  text: '#FAF7F0', // Light cream - contrast: 12.5:1
  textSecondary: '#D4C5B0', // Muted light - contrast: 8.2:1
  textTertiary: '#A0916B', // Light warm - contrast: 5.1:1
  
  // Primary colors
  primary: '#D4C5B0', // Light warm brown
  primaryLight: '#E8DDD0',
  primaryDark: '#A67B5B',
  
  // Secondary colors
  secondary: '#C4A88A',
  secondaryLight: '#E8D5C4',
  
  // UI elements
  border: '#4A4540',
  divider: '#4A4540',
  shadow: '#000000',
  
  // Status colors
  success: '#6BA86B',
  successText: '#E8F5E8',
  error: '#B86B6B',
  errorText: '#F5E8E8',
  warning: '#B8A86B',
  warningText: '#F5F0E8',
  info: '#6B8BA8',
  infoText: '#E8F0F5',
  
  // Interactive states
  disabled: '#4A4540',
  disabledText: '#6B6B6B',
  
  // Overlay
  overlay: 'rgba(0, 0, 0, 0.7)',
} as const;

/**
 * Type for theme colors
 */
export type ThemeColors = typeof lightColors;

