import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/src/ui/theme';
import { SafeAreaView } from 'react-native-safe-area-context';

/**
 * Basic Card Component
 */
const Card: React.FC<{
  title: string;
  content: string;
  longContent?: boolean;
}> = ({ title, content, longContent = false }) => {
  const { colors, spacing } = useTheme();
  
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.backgroundSecondary,
          padding: spacing.MD,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: colors.border,
        },
      ]}
    >
      <Text
        style={[
          styles.title,
          {
            color: colors.text,
            fontSize: 20,
            marginBottom: spacing.SM,
          },
        ]}
        numberOfLines={longContent ? undefined : 2}
        allowFontScaling={true}
      >
        {title}
      </Text>
      <Text
        style={[
          styles.content,
          {
            color: colors.textSecondary,
            fontSize: 16,
          },
        ]}
        numberOfLines={longContent ? undefined : 3}
        allowFontScaling={true}
      >
        {content}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  title: {
    fontWeight: '600',
  },
  content: {
    lineHeight: 24,
  },
});

export default {
  title: 'UI/Card',
  component: Card,
};

export const Basic = () => (
  <View style={{ padding: 20 }}>
    <Card
      title="Card Title"
      content="This is a basic card component with title and content."
    />
  </View>
);

export const LongContent = () => (
  <View style={{ padding: 20 }}>
    <Card
      title="Card with Long Content"
      content="This card demonstrates how long content is handled. The text should wrap properly and not overflow. It should maintain proper spacing and readability across all device sizes. This is important for ensuring content is accessible and readable on smaller screens like iPhone SE."
      longContent={true}
    />
  </View>
);

export const MultipleCards = () => (
  <View style={{ padding: 20, gap: 16 }}>
    <Card
      title="First Card"
      content="This is the first card in a list."
    />
    <Card
      title="Second Card"
      content="This is the second card with different content."
    />
    <Card
      title="Third Card"
      content="This is the third card demonstrating how multiple cards look together."
    />
  </View>
);

