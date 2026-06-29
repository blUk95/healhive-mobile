export const COLORS = {
  // Healing-centered warm palette
  primary: "#8B7355", // Warm brown
  primaryLight: "#D4C5B0",
  secondary: "#A67B5B", // Deeper warm brown
  
  // Text colors - warm browns
  text: "#5D4E37", // Primary warm brown
  textSecondary: "#1F1F1F", // High-contrast secondary (Flo-style near-black)
  textLight: "#A0916B", // Light warm brown
  
  // Healing background colors - soft gradients
  background: "#FAF7F0", // Warm cream
  backgroundLight: "#F5E6D3", // Light peach
  backgroundWarm: "#E8D5C4", // Warm beige
  cardBackground: "#FFFFFF",
  
  // Pastel feature colors
  sage: "#B8E6B8", // Soft sage green
  peach: "#F4C2C2", // Soft peach
  lavender: "#D4C5F9", // Soft lavender
  skyBlue: "#B8D4F1", // Soft sky blue
  warmPink: "#F0C5C5", // Warm pink
  softYellow: "#F5E6A3", // Soft yellow
  
  // Status colors - muted
  success: "#A8D5A8",
  successBackground: "#F0F8F0",
  error: "#E8A8A8",
  errorLight: "#F8F0F0",
  warning: "#F4C2C2", // Soft peach for warnings
  info: "#B8D4F1", // Soft sky blue for info
  disabled: "#D0C0A8", // Muted warm gray
  
  // UI elements - soft
  border: "#E8DDD0",
  shadow: "#5D4E37",
  white: "#FFFFFF",
  
  // Gradients - healing tones
  cardGradientStart: "#FFFFFF",
  cardGradientEnd: "#F8F5F0",
  
  // Time-based theme colors - softer
  daytime: "#F5E6A3", // Soft warm yellow
  evening: "#D4C5F9", // Soft lavender
};

// Returns true when a hex background is dark enough to need light foreground text.
// Uses perceived luminance (ITU-R BT.601) so we branch on the actual colour, not the time period.
const DARK_LUMINANCE_THRESHOLD = 0.78; // backgrounds below this use white text
export function isColorDark(hex: string): boolean {
  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < DARK_LUMINANCE_THRESHOLD;
}

// Helper function to get current theme color based on time
export const getThemeColor = () => {
  const hour = new Date().getHours();
  return hour >= 6 && hour < 18 ? COLORS.daytime : COLORS.evening;
};

// Helper function to get theme-aware colors
export const getThemedColors = () => {
  const themeColor = getThemeColor();
  const isEvening = themeColor === COLORS.evening;
  
  return {
    theme: themeColor,
    themeLight: isEvening ? "#E8DDF9" : "#F8F0B3", // Lighter version
    themeDark: isEvening ? "#B8A5E9" : "#E6D366", // Darker version
    themeAccent: isEvening ? "#DDD0F9" : "#F0E699", // Accent version
  };
};

// Healing feature colors for rotating content
export const FEATURE_COLORS = {
  breathwork: COLORS.skyBlue,
  yoga: COLORS.sage,
  reflection: COLORS.lavender,
  affirmation: COLORS.peach,
  community: COLORS.warmPink,
  progress: COLORS.softYellow,
};