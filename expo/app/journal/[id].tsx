import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, ChevronLeft } from 'lucide-react-native';
import { APP_COLORS, APP_FONTS } from '@/constants/appTheme';
import { useStore } from '@/store';
import type { JournalEntry } from '@/store/slices/journalSlice';
import { useAnalytics } from '@/utils/analytics';
import { ANALYTICS_EVENTS } from '@/utils/analyticsEvents';

const formatEditDate = (entry: JournalEntry | null) => {
  if (!entry) {
    const today = new Date();
    const label = today.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    return `TODAY, ${label.toUpperCase()}`;
  }

  return new Date(entry.createdAt).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).toUpperCase();
};

export default function JournalEditorScreen() {
  const { id: idParam } = useLocalSearchParams<{ id: string }>();
  const id = Array.isArray(idParam) ? idParam[0] : idParam ?? 'new';
  const isNew = id === 'new';

  const { capture } = useAnalytics();
  const journalEntries = useStore((state: any) => state.journalEntries as JournalEntry[]);
  const addJournalEntry = useStore(
    (state: any) => state.addJournalEntry as (content: string, title?: string) => void
  );
  const updateJournalEntry = useStore(
    (state: any) =>
      state.updateJournalEntry as (id: string, content: string, title?: string) => void
  );

  const titleInputRef = useRef<TextInput>(null);
  const bodyInputRef = useRef<TextInput>(null);
  const blurTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestRef = useRef({
    editTitle: '',
    editContent: '',
    currentEntry: null as JournalEntry | null,
  });
  const [currentEntry, setCurrentEntry] = useState<JournalEntry | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editorFocused, setEditorFocused] = useState(false);

  latestRef.current = { editTitle, editContent, currentEntry };

  useEffect(() => {
    if (isNew) {
      setCurrentEntry(null);
      setEditTitle('');
      setEditContent('');
      return;
    }

    const entry = journalEntries.find((e) => e.id === id) ?? null;
    setCurrentEntry(entry);
    setEditTitle(entry?.title ?? '');
    setEditContent(entry?.content ?? '');
  }, [id, isNew, journalEntries]);

  useEffect(() => {
    if (!isNew) return;
    bodyInputRef.current?.focus();
  }, [isNew]);

  useEffect(() => {
    return () => {
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current);
      }
    };
  }, []);

  const handleEditorFocus = () => {
    if (blurTimeoutRef.current) {
      clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }
    setEditorFocused(true);
  };

  const handleEditorBlur = () => {
    blurTimeoutRef.current = setTimeout(() => {
      setEditorFocused(false);
      blurTimeoutRef.current = null;
    }, 50);
  };

  const dismissEditor = () => {
    Keyboard.dismiss();
  };

  const persistEntry = () => {
    const { editTitle: title, editContent: content, currentEntry: entry } = latestRef.current;
    const trimmed = content.trim();
    const nextTitle = title.trim() || undefined;
    if (!entry) {
      if (trimmed !== '') {
        addJournalEntry(trimmed, nextTitle);
        capture(ANALYTICS_EVENTS.JOURNAL_ENTRY_CREATED, {
          word_count: trimmed.split(/\s+/).filter(Boolean).length,
        });
      }
      return;
    }

    const prevTitle = entry.title?.trim() || undefined;
    const contentChanged = trimmed !== entry.content;
    const titleChanged = nextTitle !== prevTitle;
    if (trimmed !== '' && (contentChanged || titleChanged)) {
      updateJournalEntry(entry.id, trimmed, nextTitle);
      capture(ANALYTICS_EVENTS.JOURNAL_ENTRY_EDITED, {
        word_count: trimmed.split(/\s+/).filter(Boolean).length,
      });
    }
  };

  useEffect(() => {
    return () => {
      persistEntry();
    };
  }, []);

  return (
    <LinearGradient
      colors={['#FCF7EE', '#F8F1E4']}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={styles.container}
    >
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.inner}>
          <View style={styles.toolbar}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <ChevronLeft size={22} color={APP_COLORS.ink} strokeWidth={2.2} />
            </TouchableOpacity>
            {editorFocused ? (
              <TouchableOpacity
                onPress={dismissEditor}
                style={styles.doneButton}
                accessibilityRole="button"
                accessibilityLabel="Dismiss keyboard"
              >
                <Check size={19} color={APP_COLORS.tealDeep} strokeWidth={2.4} />
              </TouchableOpacity>
            ) : null}
          </View>
          <ScrollView
            style={styles.editScroll}
            contentContainerStyle={styles.editScrollContent}
            keyboardDismissMode="interactive"
            scrollEnabled
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.editHeading}>Reflections</Text>
            <Text style={styles.editDateHeader}>{formatEditDate(currentEntry)}</Text>
            <TextInput
              ref={titleInputRef}
              style={styles.editorTitleInput}
              value={editTitle}
              onChangeText={setEditTitle}
              onFocus={handleEditorFocus}
              onBlur={handleEditorBlur}
              placeholder="Title (optional)"
              placeholderTextColor={APP_COLORS.inkFaint}
              selectionColor={APP_COLORS.tealDeep}
              cursorColor={APP_COLORS.tealDeep}
              accessibilityLabel="Journal entry title"
            />
            <View style={styles.divider} />
            <TextInput
              ref={bodyInputRef}
              style={styles.editorInput}
              multiline
              autoFocus={isNew}
              value={editContent}
              onChangeText={setEditContent}
              onFocus={handleEditorFocus}
              onBlur={handleEditorBlur}
              placeholder="Write your thoughts…"
              placeholderTextColor={APP_COLORS.inkFaint}
              selectionColor={APP_COLORS.tealDeep}
              cursorColor={APP_COLORS.tealDeep}
              textAlignVertical="top"
            />
          </ScrollView>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: {
    flex: 1,
    paddingHorizontal: 26,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    minHeight: 44,
  },
  backButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#DCEFE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editScroll: {
    flex: 1,
  },
  editScrollContent: {
    paddingBottom: 40,
  },
  editHeading: {
    fontFamily: APP_FONTS.serif,
    fontSize: 33,
    letterSpacing: -0.4,
    color: APP_COLORS.ink,
  },
  editDateHeader: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 12,
    letterSpacing: 1.4,
    color: '#A8927C',
    marginTop: 6,
  },
  editorTitleInput: {
    fontFamily: APP_FONTS.serif,
    fontSize: 21,
    lineHeight: 28,
    color: APP_COLORS.ink,
    marginTop: 22,
    padding: 0,
  },
  divider: {
    height: 1,
    backgroundColor: '#EAE0D0',
    marginTop: 14,
    marginBottom: 16,
  },
  editorInput: {
    minHeight: 280,
    fontFamily: APP_FONTS.serifRegular,
    fontSize: 17.5,
    lineHeight: 29,
    color: '#3D3833',
    padding: 0,
  },
});
