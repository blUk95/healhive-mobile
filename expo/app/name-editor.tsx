import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '@/store';
import { APP_COLORS, APP_FONTS } from '@/constants/appTheme';
import { AppBackground } from '@/components/app/AppBackground';
import { ChevronLeft, Check, User } from 'lucide-react-native';

const MAX_LEN = 50;

export default function NameEditorScreen() {
  const router = useRouter();
  const { userName, setUserName, onboardingData } = useStore();

  const [name, setName] = useState(
    userName || onboardingData?.userName || onboardingData?.name || ''
  );
  const [focused, setFocused] = useState(false);

  const handleConfirm = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      Alert.alert('Name Required', 'Please enter your name to continue.', [{ text: 'OK' }]);
      return;
    }
    setUserName(trimmedName);
    router.back();
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <AppBackground glowOpacity={0}>
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Go back">
              <ChevronLeft size={22} color={APP_COLORS.ink} strokeWidth={2.2} />
            </TouchableOpacity>
            <Text style={styles.title}>Edit name</Text>
            <TouchableOpacity onPress={handleConfirm} style={styles.confirmBtn} accessibilityRole="button" accessibilityLabel="Save name">
              <Check size={19} color={APP_COLORS.tealDeep} strokeWidth={2.4} />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            <Text style={styles.helper}>This is only used inside HealHive. You can change it any time.</Text>

            <View style={styles.card}>
              <View style={styles.cardLabelRow}>
                <User size={18} color={APP_COLORS.tealDeep} strokeWidth={2} />
                <Text style={styles.cardLabel}>Your name</Text>
              </View>
              <TextInput
                style={[styles.input, focused && styles.inputFocused]}
                value={name}
                onChangeText={setName}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="Your name"
                placeholderTextColor={APP_COLORS.inkFaint}
                selectionColor={APP_COLORS.tealDeep}
                cursorColor={APP_COLORS.tealDeep}
                autoFocus
                autoCapitalize="words"
                autoCorrect={false}
                maxLength={MAX_LEN}
                returnKeyType="done"
                onSubmitEditing={handleConfirm}
              />
            </View>
            <Text style={styles.count}>{name.length} / {MAX_LEN}</Text>
          </View>
        </SafeAreaView>
      </AppBackground>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 8,
    gap: 6,
  },
  iconBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontFamily: APP_FONTS.serif,
    fontSize: 24,
    color: APP_COLORS.ink,
  },
  confirmBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#DCEFE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 26,
    paddingTop: 40,
  },
  helper: {
    fontFamily: APP_FONTS.sans,
    fontSize: 15.5,
    lineHeight: 23,
    color: APP_COLORS.inkMuted,
    textAlign: 'center',
    marginBottom: 26,
  },
  card: {
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 18,
    padding: 18,
    shadowColor: '#102C3E',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 2,
  },
  cardLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  cardLabel: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 13,
    color: APP_COLORS.inkMuted,
  },
  input: {
    backgroundColor: APP_COLORS.cream,
    borderWidth: 1.5,
    borderColor: APP_COLORS.hairline,
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 14,
    fontFamily: APP_FONTS.serif,
    fontSize: 20,
    color: APP_COLORS.ink,
  },
  inputFocused: {
    borderColor: APP_COLORS.tealDeep,
  },
  count: {
    fontFamily: APP_FONTS.sans,
    fontSize: 12,
    color: APP_COLORS.inkFaint,
    textAlign: 'right',
    marginTop: 9,
  },
});
