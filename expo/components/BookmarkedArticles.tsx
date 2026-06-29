import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, getThemedColors } from '@/constants/colors';
import { getPublishedArticles } from '@/utils/articlesDataLoader';
import { ArticleImage } from '@/components/shared/ArticleImage';
import type { Article } from '@/types/articles-schema';
import { useStore } from '@/store';

/** Muted article typography uses literal #8B7355 — preserved for Insights/Articles aesthetic */

interface BookmarkedArticlesProps {
  onArticlePress: (article: Article) => void;
  onBack: () => void;
}

export const BookmarkedArticles: React.FC<BookmarkedArticlesProps> = ({ onArticlePress, onBack }) => {
  const themedColors = getThemedColors();
  const { bookmarkedArticles } = useStore();
  
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadBookmarkedArticles = async () => {
    try {
      setError(null);
      const allArticles = await getPublishedArticles();
      
      // Filter articles to only show bookmarked ones
      const bookmarked = allArticles.filter(article => 
        bookmarkedArticles.includes(article.id)
      );
      
      setArticles(bookmarked);
    } catch (err) {
      console.error('Error loading bookmarked articles:', err);
      setError('Failed to load bookmarked articles');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadBookmarkedArticles();
  }, [bookmarkedArticles]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadBookmarkedArticles();
  };

  const renderArticleItem = ({ item }: { item: Article }) => (
    <TouchableOpacity
      style={[styles.articleCard, { backgroundColor: COLORS.cardBackground }]}
      onPress={() => onArticlePress(item)}
      activeOpacity={0.8}
    >
      {item.heroImageUrl && (
        <ArticleImage
          url={item.heroImageUrl}
          alt={item.title}
          contentFit="contain"
          style={styles.articleImage}
        />
      )}
      
      <View style={styles.articleContent}>
        <Text style={[styles.articleTitle, { color: COLORS.text }]} numberOfLines={2}>
          {item.title}
        </Text>
        
        {item.summary && (
          <Text style={[styles.articleBlurb, { color: '#8B7355' }]} numberOfLines={3}>
            {item.summary}
          </Text>
        )}
        
        <View style={styles.articleMeta}>
          <Text style={[styles.articleAuthor, { color: '#8B7355' }]}>
            By {item.authorName}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#D9C6A5" />
        <Text style={styles.loadingText}>
          Loading bookmarked articles...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text style={styles.errorText}>
          ⚠️ {error}
        </Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={loadBookmarkedArticles}
        >
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Static Header Bar with Safe Area */}
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.staticHeader}>
          <TouchableOpacity onPress={onBack} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#3B2F2F" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Saved Articles</Text>
          <View style={styles.headerSpacer} />
        </View>
      </SafeAreaView>

      {/* Articles List */}
      <FlatList
        data={articles}
        renderItem={renderArticleItem}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.articlesList}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#D9C6A5']}
            tintColor="#D9C6A5"
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyStateIconContainer}>
              <Ionicons name="bookmark-outline" size={64} color="#D9C6A5" />
            </View>
            <Text style={styles.emptyStateTitle}>
              No saved articles yet
            </Text>
            <Text style={styles.emptyStateText}>
              Save articles you want to read later by tapping the bookmark icon.
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF6F2', // Warm beige/cream background
  },
  safeArea: {
    backgroundColor: '#FFFFFF',
  },
  staticHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 1,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E8DDD0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
    minHeight: 56, // Ensure consistent height across devices
  },
  closeButton: {
    padding: 12,
    borderRadius: 24,
    backgroundColor: 'transparent',
    minWidth: 48,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#3B2F2F',
    fontFamily: 'Inter',
  },
  headerSpacer: {
    width: 48, // Same width as close button to center the title
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#8C8C8C',
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 40,
    color: '#8C8C8C',
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#D9C6A5',
  },
  retryButtonText: {
    color: '#3B2F2F',
    fontSize: 16,
    fontWeight: '600',
  },
  articlesList: {
    padding: 16,
  },
  articleCard: {
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
  },
  articleImage: {
    width: '100%',
    height: 180,
  },
  articleContent: {
    padding: 16,
  },
  articleTitle: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
    marginBottom: 8,
    fontFamily: 'Inter',
  },
  articleBlurb: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
    fontFamily: 'DM Sans',
  },
  articleMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  articleAuthor: {
    fontSize: 12,
    fontWeight: '500',
    fontFamily: 'Inter',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 60,
  },
  emptyStateIconContainer: {
    marginBottom: 20,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#3B2F2F',
    marginBottom: 12,
    textAlign: 'center',
    fontFamily: 'Inter',
  },
  emptyStateText: {
    fontSize: 16,
    color: '#8C8C8C',
    textAlign: 'center',
    lineHeight: 24,
    fontFamily: 'DM Sans',
  },
});
