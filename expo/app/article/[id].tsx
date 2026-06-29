import { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ArticleViewer } from '@/components/ArticleViewer';
import { Article } from '@/types/articles-schema';
import { getArticleById } from '@/utils/articlesDataLoader';
import { useAnalytics } from '@/utils/analytics';
import { COLORS } from '@/constants/colors';

export default function ArticleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { capture, EVENTS } = useAnalytics();

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        const result = await getArticleById(id);
        if (cancelled) return;
        if (!result) {
          setError('Article not found');
          return;
        }
        setArticle(result);
        capture(EVENTS.ARTICLE_OPENED, {
          article_id: result.id,
          article_title: result.title,
        });
      } catch (e) {
        if (!cancelled) setError('Failed to load article');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }
  if (error || !article) {
    return (
      <View style={styles.center}>
        <Text>{error ?? 'Article not found'}</Text>
      </View>
    );
  }

  return <ArticleViewer article={article} onBack={() => router.back()} />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
});
