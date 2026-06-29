import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Reanimated, { runOnJS, SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ChevronLeft, PenLine, Search } from 'lucide-react-native';
import { APP_COLORS, APP_FONTS } from '@/constants/appTheme';
import { AppBackground } from '@/components/app/AppBackground';
import { useStore } from '@/store';
import type { JournalEntry } from '@/store/slices/journalSlice';

const DELETE_WIDTH = 88;

const formatListDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

function JournalRowRightAction({
  translation,
  swipeableMethods,
  onDelete,
}: {
  translation: SharedValue<number>;
  swipeableMethods: SwipeableMethods;
  onDelete: () => void;
}) {
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translation.value + DELETE_WIDTH }],
  }));

  return (
    <Reanimated.View style={[styles.deleteAction, animatedStyle]}>
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => {
          onDelete();
          swipeableMethods.close();
        }}
        accessibilityRole="button"
      >
        <Text style={styles.deleteText}>Delete</Text>
      </TouchableOpacity>
    </Reanimated.View>
  );
}

function SwipeableJournalRow({
  item,
  onPress,
  onDelete,
}: {
  item: JournalEntry;
  onPress: (entry: JournalEntry) => void;
  onDelete: (id: string) => void;
}) {
  const renderRightActions = useCallback(
    (
      _progress: SharedValue<number>,
      translation: SharedValue<number>,
      swipeableMethods: SwipeableMethods
    ) => (
      <JournalRowRightAction
        translation={translation}
        swipeableMethods={swipeableMethods}
        onDelete={() => onDelete(item.id)}
      />
    ),
    [item.id, onDelete]
  );

  const tapGesture = useMemo(
    () =>
      Gesture.Tap().onEnd(() => {
        runOnJS(onPress)(item);
      }),
    [item, onPress]
  );

  return (
    <ReanimatedSwipeable
      friction={2}
      rightThreshold={40}
      overshootRight={false}
      containerStyle={styles.swipeContainer}
      renderRightActions={renderRightActions}
    >
      <View style={styles.entryCard}>
        <GestureDetector gesture={tapGesture}>
          <View style={styles.entryPressable} accessible accessibilityRole="button">
            {item.title?.trim() ? (
              <>
                <Text style={styles.entryTitle} numberOfLines={1}>
                  {item.title.trim()}
                </Text>
                <Text style={styles.entryBodySecondary} numberOfLines={2}>
                  {item.content}
                </Text>
              </>
            ) : (
              <Text style={styles.entryPreview} numberOfLines={2}>
                {item.content}
              </Text>
            )}
            <Text style={styles.entryDate}>{formatListDate(item.createdAt)}</Text>
          </View>
        </GestureDetector>
      </View>
    </ReanimatedSwipeable>
  );
}

export default function JournalScreen() {
  const journalEntries = useStore((state: any) => state.journalEntries as JournalEntry[]);
  const removeJournalEntry = useStore((state: any) => state.removeJournalEntry as (id: string) => void);

  const [searchQuery, setSearchQuery] = useState('');

  const filteredEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return journalEntries;
    return journalEntries.filter((entry) => {
      const inContent = entry.content.toLowerCase().includes(query);
      const inTitle = (entry.title?.trim() ?? '').toLowerCase().includes(query);
      return inContent || inTitle;
    });
  }, [journalEntries, searchQuery]);

  const showEmptyState = journalEntries.length === 0;
  const showNoSearchResults = journalEntries.length > 0 && filteredEntries.length === 0;

  return (
    <AppBackground glowColor="#E8B57E" glowOpacity={0.16} glow={{ cx: 240, cy: 120, rx: 240, ry: 150 }}>
      <SafeAreaView style={styles.container}>
        <View style={styles.listView}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back">
              <ChevronLeft size={22} color={APP_COLORS.ink} strokeWidth={2.2} />
            </TouchableOpacity>
            <Text style={styles.title}>Journal</Text>
            <TouchableOpacity
              style={styles.composeButton}
              onPress={() => router.push('/journal/new')}
              accessibilityRole="button"
              accessibilityLabel="New entry"
            >
              <PenLine size={18} color={APP_COLORS.cream} strokeWidth={2} />
            </TouchableOpacity>
          </View>

          <View style={styles.searchWrap}>
            <Search size={17} color={APP_COLORS.inkFaint} strokeWidth={2} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search entries"
              placeholderTextColor={APP_COLORS.inkFaint}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCorrect={false}
              returnKeyType="search"
            />
          </View>

          {showEmptyState ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>
                Nothing here yet. Tap the pen to write your first entry.
              </Text>
            </View>
          ) : showNoSearchResults ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No entries match your search.</Text>
            </View>
          ) : (
            <FlatList
              contentContainerStyle={styles.listContent}
              data={filteredEntries}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <SwipeableJournalRow
                  item={item}
                  onPress={(entry) => router.push(`/journal/${entry.id}`)}
                  onDelete={removeJournalEntry}
                />
              )}
            />
          )}
        </View>
      </SafeAreaView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  listView: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontFamily: APP_FONTS.serif,
    fontSize: 28,
    color: APP_COLORS.ink,
  },
  composeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: APP_COLORS.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    marginHorizontal: 20,
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 14,
    paddingHorizontal: 14,
    marginBottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontFamily: APP_FONTS.sans,
    fontSize: 15,
    color: APP_COLORS.ink,
    height: 46,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 11,
  },
  swipeContainer: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  deleteAction: {
    width: DELETE_WIDTH,
    backgroundColor: APP_COLORS.coral,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButton: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: {
    color: APP_COLORS.white,
    fontFamily: APP_FONTS.sansBold,
    fontSize: 14,
  },
  entryCard: {
    backgroundColor: APP_COLORS.paper,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    minHeight: 80,
    shadowColor: '#102C3E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 13,
    elevation: 2,
  },
  entryPressable: {
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  entryPreview: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 15,
    lineHeight: 22,
    color: APP_COLORS.ink,
  },
  entryTitle: {
    fontFamily: APP_FONTS.serif,
    fontSize: 18,
    lineHeight: 24,
    color: APP_COLORS.ink,
  },
  entryBodySecondary: {
    fontFamily: APP_FONTS.sans,
    fontSize: 13.5,
    lineHeight: 20,
    color: APP_COLORS.inkMuted,
    marginTop: 4,
  },
  entryDate: {
    fontFamily: APP_FONTS.sansSemiBold,
    fontSize: 12,
    color: APP_COLORS.inkFaint,
    marginTop: 9,
  },
  emptyState: {
    flex: 1,
    paddingHorizontal: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 15,
    color: APP_COLORS.inkMuted,
    textAlign: 'center',
    lineHeight: 22,
  },
});
