import { LogBox } from 'react-native';

/**
 * Layout overflow monitoring utility
 * Monitors console for layout overflow warnings and fails in CI
 */

// Ignore non-layout warnings
LogBox.ignoreLogs([
  // Add any non-critical warnings to ignore here
  // Example: 'Warning: AsyncStorage has been extracted',
]);

/**
 * Monitor for layout overflow warnings
 * In development, logs warnings
 * In CI, throws errors to fail builds
 */
const setupLayoutMonitoring = () => {
  const isCI = process.env.CI === 'true';
  const originalWarn = console.warn;
  const originalError = console.error;
  
  const checkForLayoutIssues = (message: string | unknown) => {
    const messageStr = typeof message === 'string' ? message : String(message);
    
    // Check for layout-related warnings
    const layoutKeywords = [
      'overflow',
      'layout',
      'View with id',
      'flex',
      'width',
      'height',
      'boundary',
      'clipping',
    ];
    
    const hasLayoutIssue = layoutKeywords.some((keyword) =>
      messageStr.toLowerCase().includes(keyword.toLowerCase())
    );
    
    if (hasLayoutIssue) {
      const errorMessage = `Layout issue detected: ${messageStr}`;
      
      if (isCI) {
        // In CI, throw error to fail build
        throw new Error(errorMessage);
      } else {
        // In development, log as error for visibility
        console.error('⚠️ Layout Issue:', errorMessage);
      }
    }
  };
  
  // Override console.warn
  console.warn = (...args: unknown[]) => {
    args.forEach((arg) => checkForLayoutIssues(arg));
    originalWarn.apply(console, args);
  };
  
  // Override console.error
  console.error = (...args: unknown[]) => {
    args.forEach((arg) => checkForLayoutIssues(arg));
    originalError.apply(console, args);
  };
  
  // Monitor LogBox warnings
  LogBox.install();
};

/**
 * Initialize layout monitoring
 * Call this in app entry point (app/_layout.tsx)
 */
export const initLayoutMonitoring = () => {
  if (__DEV__) {
    setupLayoutMonitoring();
  }
};

export default initLayoutMonitoring;

