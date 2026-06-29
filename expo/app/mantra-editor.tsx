import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useStore } from '@/store';
import { APP_COLORS, APP_FONTS } from '@/constants/appTheme';
import { ChevronLeft, Check } from 'lucide-react-native';

// Mellow purple is the accent for the mantra only (it's personal).
const PURPLE = '#996478';
const MAX_LEN = 200;
const LEGACY_DEFAULT = 'I am healing and getting stronger every day';
const STARTERS = [
  'One steady day at a time.',
  'Rest is part of getting better.',
  'Small and steady is still progress.',
  "Today doesn't have to be perfect.",
];

export default function MantraEditorScreen() {
  const router = useRouter();
  const { onboardingData, setOnboardingData } = useStore();

  // Read: strip any legacy "text|emoji" suffix; treat the old default as empty.
  const initial = (() => {
    const raw = (onboardingData?.dailyAffirmation?.split('|')[0] ?? '').trim();
    return raw === LEGACY_DEFAULT ? '' : raw;
  })();

  const [text, setText] = useState(initial);
  const [focused, setFocused] = useState(false);

  const hasValid = text.trim().length > 0;

  const handleConfirm = () => {
    if (!hasValid) return;
    // Save plain text only — the |emoji convention is dropped entirely.
    setOnboardingData({ dailyAffirmation: text.trim() });
    router.back();
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <LinearGradient colors={['#F6F0EE', '#EFE3E6']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={styles.container}>
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Go back">
              <ChevronLeft size={22} color={APP_COLORS.ink} strokeWidth={2.2} />
            </TouchableOpacity>
            <Text style={styles.title}>Personal mantra</Text>
            <TouchableOpacity
              onPress={handleConfirm}
              disabled={!hasValid}
              style={[styles.confirmBtn, !hasValid && styles.confirmBtnDisabled]}
              accessibilityRole="button"
              accessibilityLabel="Save mantra"
            >
              <Check size={19} color={PURPLE} strokeWidth={2.4} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={styles.helper}>A short phrase to land on when you open the app. Just for you.</Text>

            <View style={[styles.inputCard, focused && styles.inputCardFocused]}>
              <TextInput
                style={styles.input}
                value={text}
                onChangeText={setText}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="Write your own…"
                placeholderTextColor={APP_COLORS.inkFaint}
                selectionColor={PURPLE}
                cursorColor={PURPLE}
                multiline
                autoFocus
                maxLength={MAX_LEN}
                textAlignVertical="top"
              />
            </View>
            <Text style={styles.count}>{text.length} / {MAX_LEN}</Text>

            <Text style={styles.startersLabel}>Need a starting point?</Text>
            <View style={styles.starters}>
              {STARTERS.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={styles.starter}
                  onPress={() => setText(s)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={`Use: ${s}`}
                >
                  <Text style={styles.starterText}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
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
    backgroundColor: '#EAD9E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnDisabled: {
    opacity: 0.45,
  },
  content: {
    paddingHorizontal: 26,
    paddingTop: 30,
    paddingBottom: 40,
  },
  helper: {
    fontFamily: APP_FONTS.sans,
    fontSize: 15.5,
    lineHeight: 23,
    color: APP_COLORS.inkMuted,
    textAlign: 'center',
    marginBottom: 22,
  },
  inputCard: {
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: '#E7D6DF',
    borderRadius: 18,
    padding: 18,
    minHeight: 120,
    shadowColor: '#102C3E',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 2,
  },
  inputCardFocused: {
    borderColor: PURPLE,
  },
  input: {
    fontFamily: APP_FONTS.serifItalic,
    fontStyle: 'italic',
    fontSize: 21,
    lineHeight: 29,
    color: APP_COLORS.ink,
    padding: 0,
    minHeight: 84,
  },
  count: {
    fontFamily: APP_FONTS.sans,
    fontSize: 12,
    color: APP_COLORS.inkFaint,
    textAlign: 'right',
    marginTop: 9,
  },
  startersLabel: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 13,
    color: APP_COLORS.inkMuted,
    marginTop: 20,
    marginBottom: 11,
  },
  starters: {
    gap: 9,
  },
  starter: {
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderWidth: 1,
    borderColor: '#E7D6DF',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 15,
  },
  starterText: {
    fontFamily: APP_FONTS.serifItalic,
    fontStyle: 'italic',
    fontSize: 15,
    color: APP_COLORS.inkSecondary,
  },
});
