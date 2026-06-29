import React, { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, RadialGradient, Stop, Circle, Path } from 'react-native-svg';
import { Share2, Edit3 } from 'lucide-react-native';
import { router } from 'expo-router';
import Animated, {
  useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming, Easing,
} from 'react-native-reanimated';
import { useStore } from '@/store';
import type { Injury } from '@/types/injuries';
import { getMostRecentSurgery, resolveEntryType } from '@/types/injuries';
import { getDaysSinceSurgery } from '@/utils/date';
import { APP_FONTS } from '@/constants/appTheme';
import { resolvePebble } from '@/constants/avatarPebbles';

// Variation A "Warm & gentle" palette — scoped to this card (not in APP_COLORS).
const C = {
  cardTop: '#FCF5E9', cardMid: '#FAEAD3', cardBot: '#F6DEC4', glow: '#F2CC8F',
  avatarTop: '#CFE9DD', avatarBot: '#F1C99A', monogram: '#0E3A38',
  name: '#1B3B33', status: '#8A6A4E', sentence: '#1B3B33', dayCoral: '#C26A3C',
  pillBg: 'rgba(255,255,255,0.66)', pillText: '#2C5048', leaf: '#0F7A6B', coralDot: '#E08A4F',
  ghostBg: 'rgba(255,255,255,0.6)', ghostIcon: '#B07A45',
};
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const H = { top: 8, bottom: 8, left: 8, right: 8 };

type ThemedColors = { bg: string; card: string; text: string; subtext: string; border: string; themeLight: string; themeDark: string; };

type Props = {
  themedColors: ThemedColors;
  avatarUri?: string;
  userName?: string;
  surgeryDate?: string | Date;
  mantra?: string;
  friendCode?: string;
  injuries?: Injury[];
  onEditAvatar?: () => void;
  onEditName: () => void;
  onEditSurgeryDate: () => void;
  onEditMantra: () => void;
  onShare: () => void;
};

/**
 * Profile / recovery card — "Warm & gentle" (Soft variation A): warm apricot
 * card, circular breathing avatar, recovery written as a sentence, and soft
 * pills. Visuals only; all props/handlers/routes preserved.
 */
const ProfileHeader: React.FC<Props> = ({
  avatarUri, userName, surgeryDate, mantra, injuries = [],
  onEditAvatar, onEditName, onEditSurgeryDate, onEditMantra, onShare,
}) => {
  // `avatarEmoji` is repurposed to hold the selected colour-pebble key.
  const pebble = resolvePebble(useStore((s) => s.avatarEmoji));

  const surgeryDateObj = useMemo(() => {
    if (!surgeryDate) return null;
    const d = typeof surgeryDate === 'string' ? new Date(surgeryDate) : surgeryDate;
    return Number.isNaN(d.getTime()) ? null : d;
  }, [surgeryDate]);

  const days = useMemo(() => {
    if (!surgeryDateObj) return null;
    try { return getDaysSinceSurgery(surgeryDateObj.toISOString()); } catch { return null; }
  }, [surgeryDateObj]);

  const recoveryWord = useMemo(
    () => (resolveEntryType(getMostRecentSurgery(injuries)) === 'injury' ? 'injury' : 'surgery'),
    [injuries]
  );

  const startedLabel = surgeryDateObj ? `${surgeryDateObj.getDate()} ${MONTHS[surgeryDateObj.getMonth()]}` : null;
  const initial = userName?.trim()?.[0]?.toUpperCase() || 'H';
  const goToEditPage = () => router.push('/profile-edit');

  // Breathing avatar (matches the comp's hh-breathe: scale 1.05 + lift, 6s loop)
  const scale = useSharedValue(1);
  const ty = useSharedValue(0);
  useEffect(() => {
    scale.value = withRepeat(withSequence(
      withTiming(1.05, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
      withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
    ), -1, false);
    ty.value = withRepeat(withSequence(
      withTiming(-2, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
      withTiming(0, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
    ), -1, false);
  }, []);
  const avatarAnim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }, { translateY: ty.value }] }));

  return (
    <View style={styles.card}>
      <LinearGradient
        colors={[C.cardTop, C.cardMid, C.cardBot]}
        start={{ x: 0.2, y: 0 }} end={{ x: 0.85, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {/* apricot radial glow bleeding off the top-right corner */}
      <Svg style={styles.glow} width={160} height={160} viewBox="0 0 100 100" pointerEvents="none">
        <Defs>
          <RadialGradient id="profGlowA" cx="0.4" cy="0.4" r="0.7">
            <Stop offset="0" stopColor={C.glow} stopOpacity={0.55} />
            <Stop offset="1" stopColor={C.glow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx="55" cy="42" r="46" fill="url(#profGlowA)" />
      </Svg>

      <View style={styles.content}>
        {/* top-right ghost buttons (share + edit) */}
        <View style={styles.actions}>
          <TouchableOpacity onPress={onShare} style={styles.ghostBtn} activeOpacity={0.8} hitSlop={H}
            accessibilityRole="button" accessibilityLabel="Share progress">
            <Share2 size={16} color={C.ghostIcon} strokeWidth={2} />
          </TouchableOpacity>
          <TouchableOpacity onPress={goToEditPage} style={styles.ghostBtn} activeOpacity={0.8} hitSlop={H}
            accessibilityRole="button" accessibilityLabel="Edit profile">
            <Edit3 size={16} color={C.ghostIcon} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        {/* avatar + name */}
        <View style={styles.topRow}>
          <TouchableOpacity onPress={onEditAvatar} activeOpacity={0.85}
            accessibilityRole="button" accessibilityLabel="Edit avatar">
            <Animated.View style={[styles.avatarWrap, avatarAnim]}>
              <LinearGradient colors={pebble.colors} start={{ x: 0.2, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.avatar}>
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
                ) : (
                  <Text style={styles.avatarMonogram}>{initial}</Text>
                )}
              </LinearGradient>
            </Animated.View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.nameBlock} onPress={onEditName} activeOpacity={0.8}
            accessibilityRole="button" accessibilityLabel="Edit name">
            <Text style={styles.name} numberOfLines={1}>{userName || 'Set your name'}</Text>
          </TouchableOpacity>
        </View>

        {/* recovery sentence */}
        <Text style={styles.sentence}>
          {days !== null ? (
            <>
              You&apos;re <Text style={styles.sentenceDays}>{days} {days === 1 ? 'day' : 'days'}</Text> into your {recoveryWord} recovery.
            </>
          ) : (
            'Add your recovery start date to start tracking.'
          )}
        </Text>

        {/* personal mantra — serif-italic, mellow-purple; only when set */}
        {mantra?.trim() ? (
          <TouchableOpacity
            onPress={onEditMantra}
            activeOpacity={0.7}
            hitSlop={H}
            accessibilityRole="button"
            accessibilityLabel="Edit personal mantra"
          >
            <Text style={styles.mantra} numberOfLines={3}>
              “{mantra.trim()}”
            </Text>
          </TouchableOpacity>
        ) : null}

        {/* soft pills */}
        <View style={styles.pills}>
          <TouchableOpacity style={styles.pill} onPress={onEditSurgeryDate} activeOpacity={0.8} hitSlop={H}
            accessibilityRole="button" accessibilityLabel={startedLabel ? 'Edit recovery start date' : 'Add recovery start date'}>
            <Svg width={15} height={15} viewBox="0 0 24 24">
              <Path d="M12 3 C8 8 8 16 12 21 C16 16 16 8 12 3 Z" fill="none" stroke={C.leaf} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            <Text style={styles.pillText}>{startedLabel ? `Started ${startedLabel}` : 'Add start date'}</Text>
          </TouchableOpacity>
          {surgeryDateObj && (
            <View style={styles.pill}>
              <View style={styles.coralDot} />
              <Text style={styles.pillText}>In recovery</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: 28, overflow: 'hidden', boxShadow: '0 12px 30px -18px rgba(176,110,62,0.4)' },
  glow: { position: 'absolute', right: -30, top: -30 },
  content: { padding: 22 },
  actions: { position: 'absolute', top: 16, right: 16, flexDirection: 'row', gap: 8, zIndex: 5 },
  ghostBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.ghostBg, alignItems: 'center', justifyContent: 'center' },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatarWrap: { width: 78, height: 78, borderRadius: 39, boxShadow: '0 8px 20px -8px rgba(176,110,62,0.45)' },
  avatar: { width: 78, height: 78, borderRadius: 39, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarImg: { width: 78, height: 78, borderRadius: 39 },
  avatarMonogram: { fontFamily: APP_FONTS.serif, fontSize: 34, color: C.monogram },
  nameBlock: { flex: 1, paddingRight: 64 },
  name: { fontFamily: APP_FONTS.serif, fontSize: 26, color: C.name, letterSpacing: -0.3 },
  status: { fontFamily: APP_FONTS.sansMedium, fontSize: 14, color: C.status, marginTop: 3 },
  sentence: { fontFamily: APP_FONTS.serifRegular, fontSize: 20, lineHeight: 28, color: C.sentence, marginTop: 18 },
  sentenceDays: { fontFamily: APP_FONTS.serifItalic, color: C.dayCoral },
  mantra: { fontFamily: APP_FONTS.serifItalic, fontStyle: 'italic', fontSize: 16, lineHeight: 23, color: '#996478', marginTop: 12 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 14 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: C.pillBg, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 },
  pillText: { fontFamily: APP_FONTS.sansSemiBold, fontSize: 13, color: C.pillText },
  coralDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.coralDot },
});

export default ProfileHeader;
