import React, { useState } from 'react';
import { TextInput, View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/src/ui/theme';
import { MIN_TAP_TARGET } from '@/src/ui/layout';

/**
 * Text Input Component
 */
const Input: React.FC<{
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  secureTextEntry?: boolean;
}> = ({ label, placeholder, value, onChangeText, error, secureTextEntry = false }) => {
  const { colors, spacing } = useTheme();
  
  return (
    <View style={styles.container}>
      <Text
        style={[
          styles.label,
          {
            color: colors.text,
            fontSize: 14,
            marginBottom: spacing.XS,
          },
        ]}
        allowFontScaling={true}
      >
        {label}
      </Text>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: colors.backgroundSecondary,
            borderColor: error ? colors.error : colors.border,
            color: colors.text,
            paddingVertical: spacing.MD,
            paddingHorizontal: spacing.MD,
            minHeight: MIN_TAP_TARGET,
            fontSize: 16,
          },
        ]}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        allowFontScaling={true}
        accessibilityLabel={label}
        accessibilityRole="text"
      />
      {error && (
        <Text
          style={[
            styles.errorText,
            {
              color: colors.error,
              fontSize: 12,
              marginTop: spacing.XS,
            },
          ]}
          allowFontScaling={true}
        >
          {error}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
  },
  errorText: {
    fontWeight: '500',
  },
});

export default {
  title: 'UI/Input',
  component: Input,
};

export const TextInputExample = () => {
  const [value, setValue] = useState('');
  return (
    <View style={{ padding: 20 }}>
      <Input
        label="Name"
        placeholder="Enter your name"
        value={value}
        onChangeText={setValue}
      />
    </View>
  );
};

export const EmailInput = () => {
  const [value, setValue] = useState('');
  return (
    <View style={{ padding: 20 }}>
      <Input
        label="Email"
        placeholder="Enter your email"
        value={value}
        onChangeText={setValue}
      />
    </View>
  );
};

export const PasswordInput = () => {
  const [value, setValue] = useState('');
  return (
    <View style={{ padding: 20 }}>
      <Input
        label="Password"
        placeholder="Enter your password"
        value={value}
        onChangeText={setValue}
        secureTextEntry={true}
      />
    </View>
  );
};

export const ErrorState = () => {
  const [value, setValue] = useState('');
  return (
    <View style={{ padding: 20 }}>
      <Input
        label="Email"
        placeholder="Enter your email"
        value={value}
        onChangeText={setValue}
        error="Please enter a valid email address"
      />
    </View>
  );
};

export const FormExample = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  return (
    <View style={{ padding: 20 }}>
      <Input
        label="Name"
        placeholder="Enter your name"
        value={name}
        onChangeText={setName}
      />
      <Input
        label="Email"
        placeholder="Enter your email"
        value={email}
        onChangeText={setEmail}
      />
      <Input
        label="Password"
        placeholder="Enter your password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry={true}
      />
    </View>
  );
};

