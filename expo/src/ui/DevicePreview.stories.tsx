import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from './theme';
import { TYPOGRAPHY } from './typography';

/**
 * DevicePreview component shows a screen in all viewports
 * Used for visual testing across device sizes
 */
const DevicePreview: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { colors, spacing } = useTheme();
  
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <View style={[styles.content, { padding: spacing.MD }]}>
        {children}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});

/**
 * Example screen content for preview
 */
const ExampleScreen: React.FC = () => {
  const { colors, spacing } = useTheme();
  
  return (
    <View style={styles.exampleContainer}>
      <Text style={[styles.title, { color: colors.text, fontSize: TYPOGRAPHY.h1 }]}>
        Device Preview
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary, fontSize: TYPOGRAPHY.body }]}>
        This component demonstrates how screens look across different device sizes.
      </Text>
      <View style={[styles.card, { backgroundColor: colors.backgroundSecondary, padding: spacing.MD }]}>
        <Text style={[styles.cardText, { color: colors.text }]}>
          Content should adapt to different screen sizes while maintaining proper safe areas.
        </Text>
      </View>
    </View>
  );
};

const exampleStyles = StyleSheet.create({
  exampleContainer: {
    flex: 1,
  },
  title: {
    fontWeight: 'bold',
    marginBottom: 16,
  },
  body: {
    marginBottom: 24,
    lineHeight: 24,
  },
  card: {
    borderRadius: 12,
    marginTop: 16,
  },
  cardText: {
    fontSize: 14,
    lineHeight: 20,
  },
});

export default {
  title: 'UI/DevicePreview',
  component: DevicePreview,
  parameters: {
    viewport: {
      defaultViewport: 'iPhone15',
    },
  },
};

export const AllViewports = () => (
  <DevicePreview>
    <ExampleScreen />
  </DevicePreview>
);

AllViewports.parameters = {
  viewport: {
    viewports: {
      iPhoneSE: {
        name: 'iPhone SE',
        styles: { width: '375px', height: '667px' },
      },
      iPhone13Mini: {
        name: 'iPhone 13 mini',
        styles: { width: '375px', height: '812px' },
      },
      iPhone15: {
        name: 'iPhone 15',
        styles: { width: '393px', height: '852px' },
      },
      iPhone15ProMax: {
        name: 'iPhone 15 Pro Max',
        styles: { width: '430px', height: '932px' },
      },
    },
  },
};

