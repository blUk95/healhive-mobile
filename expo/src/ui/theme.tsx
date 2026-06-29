import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { lightColors, darkColors, type ThemeColors } from './colors';
import { SPACING } from './spacing';
import { TYPOGRAPHY, scaleFont, getLineHeight } from './typography';

/**
 * Theme context type
 */
interface ThemeContextType {
  colors: ThemeColors;
  spacing: typeof SPACING;
  typography: typeof TYPOGRAPHY;
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (isDark: boolean) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

/**
 * Theme provider props
 */
interface ThemeProviderProps {
  children: ReactNode;
  /** Force dark mode (overrides system preference) */
  forceDark?: boolean;
  /** Force light mode (overrides system preference) */
  forceLight?: boolean;
}

/**
 * Theme provider component
 * Wraps app with theme context, supports system preference and manual override
 */
export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  children,
  forceDark = false,
  forceLight = false,
}) => {
  const systemColorScheme = useColorScheme();
  const [manualTheme, setManualTheme] = useState<boolean | null>(null);
  
  // Determine theme based on props and state
  const isDark = forceDark
    ? true
    : forceLight
    ? false
    : manualTheme !== null
    ? manualTheme
    : systemColorScheme === 'dark';
  
  const colors = isDark ? darkColors : lightColors;
  
  const toggleTheme = () => {
    setManualTheme(!isDark);
  };
  
  const setTheme = (dark: boolean) => {
    setManualTheme(dark);
  };
  
  const value: ThemeContextType = {
    colors,
    spacing: SPACING,
    typography: TYPOGRAPHY,
    isDark,
    toggleTheme,
    setTheme,
  };
  
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

/**
 * Hook to use theme context
 * @returns Theme context values
 */
export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};

/**
 * Helper to get theme-aware style with font scaling
 */
export const getThemedTextStyle = (size: keyof typeof TYPOGRAPHY) => {
  const fontSize = scaleFont(TYPOGRAPHY[size]);
  return {
    fontSize,
    lineHeight: getLineHeight(fontSize),
    allowFontScaling: true,
  };
};

