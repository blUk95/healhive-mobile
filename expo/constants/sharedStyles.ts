import { StyleSheet } from 'react-native';
import { COLORS } from './colors';
import { SPACING, BORDER_RADIUS, SHADOW } from './layout';

export const sharedStyles = StyleSheet.create({
  // Full-bleed background behind status bar / home indicator (SafeAreaView only insets children)
  screenRoot: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },

  // Common container styles
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  
  // Gradient styles
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  
  // Icon glow effect
  iconGlow: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.peach,
    opacity: 0.3,
    zIndex: -1,
  },
  
  // Common header styles
  header: {
    alignItems: 'center',
    marginBottom: SPACING.XL,
  },
  
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.peach,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.LG,
    ...SHADOW.MEDIUM,
    position: 'relative',
  },
  
  // Common text styles
  title: {
    fontSize: 24,
    fontWeight: '300',
    color: COLORS.text,
    textAlign: 'center',
    lineHeight: 32,
    letterSpacing: 0.5,
    marginBottom: 16,
  },
  
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  
  // Common content area
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
    justifyContent: 'center',
  },
  
  // Common footer
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 20,
  },
  
  // Common button styles
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.XL,
    paddingVertical: SPACING.MD,
    paddingHorizontal: SPACING.XL,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.LIGHT,
  },
  
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
  
  secondaryButton: {
    backgroundColor: 'transparent',
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  
  secondaryButtonText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  
  // Common scroll view styles
  scrollView: {
    flex: 1,
  },
  
  scrollContent: {
    flexGrow: 1,
  },
}); 