import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, Redirect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { COLORS, getThemedColors } from '@/constants/colors';
import { setAdminPassword, checkAdminPassword, isAdminPasswordSet } from '@/utils/localStorage';
import { Lock, Eye, EyeOff } from 'lucide-react-native';

export default function AdminLoginScreen() {
  // Block access in production builds. Routes can be reached via deep link
  // even if the Settings entry point is hidden, so guard at the screen level.
  if (!__DEV__) {
    return <Redirect href="/" />;
  }
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const themedColors = getThemedColors();
  
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSettingPassword, setIsSettingPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  React.useEffect(() => {
    checkIfPasswordSet();
  }, []);

  const checkIfPasswordSet = async () => {
    const passwordSet = await isAdminPasswordSet();
    setIsSettingPassword(!passwordSet);
  };

  const handleLogin = async () => {
    if (!password.trim()) {
      Alert.alert('Error', 'Please enter a password');
      return;
    }

    setIsLoading(true);
    try {
      const isValid = await checkAdminPassword(password);
      if (isValid) {
        router.push('/admin-editor');
      } else {
        Alert.alert('Error', 'Incorrect password');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to authenticate');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSetPassword = async () => {
    if (!password.trim()) {
      Alert.alert('Error', 'Please enter a password');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (password.length < 4) {
      Alert.alert('Error', 'Password must be at least 4 characters');
      return;
    }

    setIsLoading(true);
    try {
      await setAdminPassword(password);
      Alert.alert('Success', 'Admin password set successfully', [
        { text: 'OK', onPress: () => router.push('/admin-editor') }
      ]);
    } catch (error) {
      Alert.alert('Error', 'Failed to set password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView 
        style={[styles.container, { paddingTop: insets.top }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <Lock size={48} color={COLORS.primary} />
            <Text style={styles.title}>
              {isSettingPassword ? 'Set Admin Password' : 'Admin Login'}
            </Text>
            <Text style={styles.subtitle}>
              {isSettingPassword 
                ? 'Set a password to access the article editor'
                : 'Enter your password to access the article editor'
              }
            </Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <TextInput
                style={[styles.input, { 
                  backgroundColor: COLORS.cardBackground,
                  color: COLORS.text,
                  borderColor: COLORS.border
                }]}
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={COLORS.textSecondary}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff size={20} color={COLORS.textSecondary} />
                ) : (
                  <Eye size={20} color={COLORS.textSecondary} />
                )}
              </TouchableOpacity>
            </View>

            {isSettingPassword && (
              <View style={styles.inputContainer}>
                <TextInput
                  style={[styles.input, { 
                    backgroundColor: COLORS.cardBackground,
                    color: COLORS.text,
                    borderColor: COLORS.border
                  }]}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Confirm Password"
                  placeholderTextColor={COLORS.textSecondary}
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? (
                    <EyeOff size={20} color={COLORS.textSecondary} />
                  ) : (
                    <Eye size={20} color={COLORS.textSecondary} />
                  )}
                </TouchableOpacity>
              </View>
            )}

            <TouchableOpacity
              style={[
                styles.button,
                { backgroundColor: COLORS.primary },
                isLoading && styles.buttonDisabled
              ]}
              onPress={isSettingPassword ? handleSetPassword : handleLogin}
              disabled={isLoading}
            >
              <Text style={styles.buttonText}>
                {isLoading 
                  ? 'Loading...' 
                  : isSettingPassword 
                    ? 'Set Password' 
                    : 'Login'
                }
              </Text>
            </TouchableOpacity>

            {!isSettingPassword && (
              <TouchableOpacity
                style={styles.resetButton}
                onPress={() => setIsSettingPassword(true)}
              >
                <Text style={[styles.resetButtonText, { color: COLORS.textSecondary }]}>
                  Reset Password
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 48,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.text,
    marginTop: 16,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  form: {
    gap: 16,
  },
  inputContainer: {
    position: 'relative',
  },
  input: {
    height: 56,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingRight: 48,
    fontSize: 16,
  },
  eyeButton: {
    position: 'absolute',
    right: 16,
    top: 18,
  },
  button: {
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  resetButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  resetButtonText: {
    fontSize: 14,
  },
});
