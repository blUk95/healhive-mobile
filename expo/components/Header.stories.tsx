import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/src/ui/theme';
import { getHitSlop } from '@/src/ui/layout';
import { ArrowLeft } from 'lucide-react-native';

/**
 * Header Component with Safe Area
 */
const Header: React.FC<{
  title: string;
  showBack?: boolean;
  onBack?: () => void;
}> = ({ title, showBack = false, onBack }) => {
  const { colors, spacing } = useTheme();
  
  return (
    <SafeAreaView edges={['top']} style={{ backgroundColor: colors.background }}>
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.background,
            paddingHorizontal: spacing.MD,
            paddingVertical: spacing.MD,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
          },
        ]}
      >
        {showBack && (
          <TouchableOpacity
            onPress={onBack}
            style={styles.backButton}
            hitSlop={getHitSlop()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={24} color={colors.text} />
          </TouchableOpacity>
        )}
        <Text
          style={[
            styles.title,
            {
              color: colors.text,
              fontSize: 20,
              fontWeight: '600',
            },
          ]}
          numberOfLines={1}
          allowFontScaling={true}
        >
          {title}
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
  },
  backButton: {
    marginRight: 12,
    padding: 4,
  },
  title: {
    flex: 1,
  },
});

export default {
  title: 'UI/Header',
  component: Header,
};

export const Basic = () => (
  <View style={{ flex: 1 }}>
    <Header title="Screen Title" />
  </View>
);

export const WithBackButton = () => (
  <View style={{ flex: 1 }}>
    <Header title="Screen Title" showBack onBack={() => {}} />
  </View>
);

export const LongTitle = () => (
  <View style={{ flex: 1 }}>
    <Header title="This is a very long title that should truncate properly" />
  </View>
);

