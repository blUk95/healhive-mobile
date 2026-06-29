import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  TextInput,
} from 'react-native';
import { COLORS, getThemedColors } from '@/constants/colors';
import { getPublishedArticles, searchArticles } from '@/utils/articlesDataLoader';
import { Article } from '@/types/articles-schema';

import { useResponsive } from '@/utils/responsive';

/** Muted article typography uses literal #8B7355 — preserved for Insights/Articles aesthetic */

interface ArticlesListProps {
  onArticlePress: (article: Article) => void;
  isAdmin?: boolean;
  refreshTrigger?: number; // Add this to force refresh from parent
}

export const ArticlesList: React.FC<ArticlesListProps> = ({ onArticlePress, isAdmin = false, refreshTrigger = 0 }) => {
  const themedColors = getThemedColors();
  useResponsive();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Force refresh when component mounts, refreshKey changes, or refreshTrigger changes
  useEffect(() => {
    // Initialize articles cache when component mounts
    const initializeCache = async () => {
      try {
        const { initializeArticlesCache } = await import('@/utils/articles');
        await initializeArticlesCache();
        setRefreshKey(prev => prev + 1);
      } catch (error) {
        console.error('Error initializing articles cache:', error);
      }
    };
    
    initializeCache();
    
    const interval = setInterval(async () => {
      // Check if cache is empty and re-initialize if needed
      const { getAllArticlesSync, initializeArticlesCache } = await import('@/utils/articles');
      const currentArticles = getAllArticlesSync();
      if (currentArticles.length === 0) {
        console.log('Cache is empty, re-initializing...');
        await initializeArticlesCache();
      }
      setRefreshKey(prev => prev + 1);
    }, 1000); // Refresh every second to catch updates

    return () => clearInterval(interval);
  }, [refreshTrigger]); // Add refreshTrigger to dependencies

  const allTags = getAllTagsSync();
  const allArticles = isAdmin ? getAllArticlesSync() : getPublishedArticlesSync();
  
  // Debug logging
  console.log('ArticlesList - All articles loaded:', allArticles.length);
  console.log('ArticlesList - Articles:', allArticles.map(a => ({ id: a.id, title: a.title, published: a.published })));
  console.log('ArticlesList - Is admin:', isAdmin);

  const filteredArticles = useMemo(() => {
    let articles = allArticles;

    // Filter by tag
    if (selectedTag) {
      articles = articles.filter(article => 
        article.tags?.includes(selectedTag)
      );
    }

    // Filter by search query
    if (searchQuery.trim()) {
      articles = searchArticlesSync(searchQuery);
      if (selectedTag) {
        articles = articles.filter(article => 
          article.tags?.includes(selectedTag)
        );
      }
    }

    return articles.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [allArticles, selectedTag, searchQuery]);

  const renderArticleItem = ({ item }: { item: Article }) => (
    <TouchableOpacity
      style={[styles.articleCard, { backgroundColor: COLORS.cardBackground }]}
      onPress={() => onArticlePress(item)}
      activeOpacity={0.8}
    >
      {item.heroImageUrl && (
        <Image
          source={{ uri: item.heroImageUrl }}
          style={styles.articleImage}
          resizeMode="cover"
        />
      )}
      
      <View style={styles.articleContent}>
        <Text style={[styles.articleTitle, { color: COLORS.text }]} numberOfLines={2}>
          {item.title}
        </Text>
        
        {item.blurb && (
          <Text style={[styles.articleBlurb, { color: '#8B7355' }]} numberOfLines={3}>
            {item.blurb}
          </Text>
        )}
        
        <View style={styles.articleMeta}>
          <Text style={[styles.articleAuthor, { color: '#8B7355' }]}>
            By {item.authorName}
          </Text>
          <Text style={[styles.articleDate, { color: '#8B7355' }]}>
            {new Date(item.createdAt).toLocaleDateString()}
          </Text>
        </View>
        
      </View>
    </TouchableOpacity>
  );

  const renderTagFilter = ({ item }: { item: string }) => (
    <TouchableOpacity
      style={[
        styles.tagFilter,
        selectedTag === item && { backgroundColor: COLORS.primary }
      ]}
      onPress={() => setSelectedTag(selectedTag === item ? null : item)}
    >
      <Text style={[
        styles.tagFilterText,
        { color: selectedTag === item ? COLORS.white : COLORS.text }
      ]}>
        {item}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: COLORS.cardBackground }]}>
        <TextInput
          style={[styles.searchInput, { color: COLORS.text }]}
          placeholder="Search articles..."
          placeholderTextColor="#8B7355"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Tag Filters */}
      <View style={styles.tagsFilterContainer}>
        <FlatList
          data={allTags}
          renderItem={renderTagFilter}
          keyExtractor={(item) => item}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tagsFilterList}
        />
      </View>

      {/* Articles List */}
      <FlatList
        data={filteredArticles}
        renderItem={renderArticleItem}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.articlesList}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={[styles.emptyStateText, { color: '#8B7355' }]}>
              {searchQuery || selectedTag 
                ? 'No articles found matching your criteria.'
                : 'No articles available.'
              }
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
    backgroundColor: COLORS.background,
  },
  searchContainer: {
    margin: 16,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  searchInput: {
    fontSize: 16,
    paddingVertical: 8,
  },
  tagsFilterContainer: {
    marginBottom: 16,
  },
  tagsFilterList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  tagFilter: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tagFilterText: {
    fontSize: 14,
    fontWeight: '500',
  },
  articlesList: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  articleCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  articleImage: {
    width: '100%',
    height: 120,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  articleContent: {
    padding: 12,
  },
  articleTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    lineHeight: 20,
    marginBottom: 8,
  },
  articleBlurb: {
    fontSize: 14,
    lineHeight: 20,
    color: '#666',
    marginBottom: 12,
  },
  articleMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  articleAuthor: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
  },
  articleDate: {
    fontSize: 12,
    color: '#666',
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    textAlign: 'center',
  },
});
