import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Alert, Animated, PanResponder, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, Stack } from 'expo-router';
import { APP_COLORS, APP_FONTS } from '@/constants/appTheme';
import { AppBackground } from '@/components/app/AppBackground';
import { useStore } from '@/store';
import type { Quote } from '@/types';
import { ChevronLeft } from 'lucide-react-native';

const SwipeableQuoteRow = ({ item, onDelete }: { item: Quote; onDelete: (item: Quote) => void }) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const [, setIsSwipeOpen] = useState(false);

  const panResponder = PanResponder.create({
    onMoveShouldSetPanResponder: (_, gestureState) => {
      return Math.abs(gestureState.dx) > 10;
    },
    onPanResponderMove: (_, gestureState) => {
      if (gestureState.dx < 0) {
        translateX.setValue(Math.max(gestureState.dx, -80));
      }
    },
    onPanResponderRelease: (_, gestureState) => {
      if (gestureState.dx < -40) {
        Animated.spring(translateX, { toValue: -80, useNativeDriver: true }).start();
        setIsSwipeOpen(true);
      } else {
        Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start();
        setIsSwipeOpen(false);
      }
    },
  });

  const handleDelete = () => {
    Alert.alert(
      'Delete Quote',
      'Are you sure you want to remove this quote from your favorites?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => {
            Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start();
            setIsSwipeOpen(false);
          },
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete(item),
        },
      ]
    );
  };

  return (
    <View style={styles.swipeContainer}>
      {/* Delete action revealed on swipe-left */}
      <View style={styles.deleteBackground}>
        <TouchableOpacity style={styles.deleteButton} onPress={handleDelete} accessibilityRole="button" accessibilityLabel="Delete quote">
          <Text style={styles.deleteText}>Delete</Text>
        </TouchableOpacity>
      </View>

      <Animated.View
        style={[styles.quoteCard, { transform: [{ translateX }] }]}
        {...panResponder.panHandlers}
      >
        <Text style={styles.quoteText}>{item.quote}</Text>
        {item.author ? <Text style={styles.quoteAuthor}>— {item.author}</Text> : null}
      </Animated.View>
    </View>
  );
};

export default function YourQuotesScreen() {
  const { favoriteQuotes, removeFavoriteQuote } = useStore();

  const handleDeleteQuote = (item: Quote) => {
    removeFavoriteQuote(item);
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <AppBackground glow={{ cx: 240, cy: 120, rx: 240, ry: 150 }} glowColor={APP_COLORS.apricot} glowOpacity={0.16}>
        <SafeAreaView style={styles.container} edges={['top']}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Go back">
              <ChevronLeft size={22} color={APP_COLORS.ink} strokeWidth={2.2} />
            </TouchableOpacity>
            <Text style={styles.title}>Your quotes</Text>
            <View style={styles.iconBtn} />
          </View>

          {favoriteQuotes.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No saved quotes yet</Text>
              <Text style={styles.emptyText}>Tap the star on the morning or evening prompt to save a quote here.</Text>
            </View>
          ) : (
            <FlatList
              contentContainerStyle={styles.list}
              data={favoriteQuotes}
              keyExtractor={(item, index) => `${item.quote}-${item.author ?? ''}-${index}`}
              renderItem={({ item }) => <SwipeableQuoteRow item={item} onDelete={handleDeleteQuote} />}
              showsVerticalScrollIndicator={false}
            />
          )}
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
  iconBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  title: {
    flex: 1,
    textAlign: 'center',
    fontFamily: APP_FONTS.serif,
    fontSize: 26,
    color: APP_COLORS.ink,
  },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  emptyTitle: {
    fontFamily: APP_FONTS.serif,
    fontSize: 20,
    color: APP_COLORS.ink,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontFamily: APP_FONTS.sans,
    fontSize: 14,
    lineHeight: 21,
    color: APP_COLORS.inkMuted,
    textAlign: 'center',
  },
  list: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 32, gap: 13 },
  swipeContainer: { position: 'relative', overflow: 'hidden', borderRadius: 18 },
  deleteBackground: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 80,
    backgroundColor: APP_COLORS.coral,
    justifyContent: 'center',
    alignItems: 'center',
    borderTopRightRadius: 18,
    borderBottomRightRadius: 18,
  },
  deleteButton: { flex: 1, justifyContent: 'center', alignItems: 'center', width: '100%' },
  deleteText: { color: APP_COLORS.white, fontSize: 14, fontFamily: APP_FONTS.sansSemiBold },
  quoteCard: {
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 18,
    paddingTop: 18,
    paddingBottom: 14,
    paddingHorizontal: 16,
    ...Platform.select({
      ios: {
        shadowColor: APP_COLORS.ink,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.12,
        shadowRadius: 14,
      },
      android: { elevation: 2 },
    }),
  },
  quoteText: {
    fontFamily: APP_FONTS.serifItalic,
    fontSize: 18.5,
    lineHeight: 27,
    color: APP_COLORS.ink,
  },
  quoteAuthor: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 12.5,
    color: APP_COLORS.inkFaint,
    marginTop: 11,
  },
});
