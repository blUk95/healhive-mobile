import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { useTheme } from '@/src/ui/theme';
import { getHitSlop, MIN_TAP_TARGET } from '@/src/ui/layout';

/**
 * Primary Button Component
 */
const PrimaryButton: React.FC<{
  title: string;
  onPress: () => void;
  disabled?: boolean;
}> = ({ title, onPress, disabled = false }) => {
  const { colors, spacing } = useTheme();
  
  return (
    <TouchableOpacity
      style={[
        styles.button,
        {
          backgroundColor: disabled ? colors.disabled : colors.primary,
          paddingVertical: spacing.MD,
          paddingHorizontal: spacing.XL,
          minHeight: MIN_TAP_TARGET,
        },
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={title}
      hitSlop={getHitSlop()}
    >
      <Text
        style={[
          styles.buttonText,
          {
            color: colors.backgroundSecondary,
            fontSize: 16,
          },
        ]}
        allowFontScaling={true}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
};

/**
 * Secondary Button Component
 */
const SecondaryButton: React.FC<{
  title: string;
  onPress: () => void;
  disabled?: boolean;
}> = ({ title, onPress, disabled = false }) => {
  const { colors, spacing } = useTheme();
  
  return (
    <TouchableOpacity
      style={[
        styles.button,
        {
          backgroundColor: 'transparent',
          borderWidth: 1,
          borderColor: disabled ? colors.disabled : colors.primary,
          paddingVertical: spacing.MD,
          paddingHorizontal: spacing.XL,
          minHeight: MIN_TAP_TARGET,
        },
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={title}
      hitSlop={getHitSlop()}
    >
      <Text
        style={[
          styles.buttonText,
          {
            color: disabled ? colors.disabledText : colors.primary,
            fontSize: 16,
          },
        ]}
        allowFontScaling={true}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontWeight: '600',
  },
});

export default {
  title: 'UI/Button',
  component: PrimaryButton,
};

export const Primary = () => (
  <View style={{ padding: 20 }}>
    <PrimaryButton title="Primary Button" onPress={() => {}} />
  </View>
);

export const Secondary = () => (
  <View style={{ padding: 20 }}>
    <SecondaryButton title="Secondary Button" onPress={() => {}} />
  </View>
);

export const Disabled = () => (
  <View style={{ padding: 20, gap: 16 }}>
    <PrimaryButton title="Disabled Primary" onPress={() => {}} disabled />
    <SecondaryButton title="Disabled Secondary" onPress={() => {}} disabled />
  </View>
);

export const AllSizes = () => {
  const { spacing } = useTheme();
  
  return (
    <View style={{ padding: 20, gap: 16 }}>
      <Text style={{ marginBottom: 8 }}>All button sizes maintain 44pt minimum tap target</Text>
      <PrimaryButton title="Small Button" onPress={() => {}} />
      <PrimaryButton title="Medium Button" onPress={() => {}} />
      <PrimaryButton title="Long Text Button That Wraps" onPress={() => {}} />
    </View>
  );
};

