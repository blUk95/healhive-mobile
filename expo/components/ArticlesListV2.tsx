/**
 * ArticlesList V2 - Production Ready
 * 
 * Uses:
 * - New data loader with ETag caching
 * - Optimized image component with variants
 * - Prefetching for instant UX
 * 
 * Drop-in replacement for the existing ArticlesList component
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Animated,
  Keyboard,
  ScrollView,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, getThemedColors } from '@/constants/colors';
import { getPublishedArticles, searchArticles, prefetchArticles } from '@/utils/articlesDataLoader';
import { ArticleImage, prefetchArticleImages } from '@/components/shared/ArticleImage';
import { useStore } from '@/store';
import type { Article } from '@/types/articles-schema';

interface ArticlesListV2Props {
  onArticlePress: (article: Article) => void;
  onBookmarkPress?: () => void;
}

// Stable Animated.Value used for cards that should always render fully visible
// (e.g. the Trending Now card, which has its own opacity/translateX animation
// applied by the parent and shouldn't pop/scale on mount).
const TRENDING_FULL_VISIBLE_VALUE = new Animated.Value(1);

const SCREEN_WIDTH = Dimensions.get('window').width;
const CAROUSEL_CARD_WIDTH = (SCREEN_WIDTH - 24 - 16 - 10 - 30) / 2;
const CAROUSEL_SNAP_INTERVAL = CAROUSEL_CARD_WIDTH + 10;

interface AnimatedArticleCardProps {
  article: Article;
  articleAnimValue: Animated.Value;
  onPress: (article: Article) => void;
  isTrendingNow?: boolean;
  cardWidth?: number;
}

const AnimatedArticleCard = React.memo<AnimatedArticleCardProps>(({
  article,
  articleAnimValue,
  onPress,
  isTrendingNow = false,
  cardWidth,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const shadowAnim = useRef(new Animated.Value(6)).current;
  const touchStart = useRef({ x: 0, y: 0 }).current;
  const [isSwiping, setIsSwiping] = useState(false);

  const handlePressIn = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 0.98,
        useNativeDriver: true,
        friction: 10,
      }),
      Animated.timing(shadowAnim, {
        toValue: 8,
        duration: 150,
        useNativeDriver: false,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        friction: 10,
      }),
      Animated.timing(shadowAnim, {
        toValue: 6,
        duration: 150,
        useNativeDriver: false,
      }),
    ]).start();
  };

  const handleTouchStart = (e: any) => {
    touchStart.x = e.nativeEvent.pageX;
    touchStart.y = e.nativeEvent.pageY;
    setIsSwiping(false);
  };

  const handleTouchMove = (e: any) => {
    const deltaX = Math.abs(e.nativeEvent.pageX - touchStart.x);
    const deltaY = Math.abs(e.nativeEvent.pageY - touchStart.y);

    // If moved more than 10px, consider it a swipe
    if (deltaX > 10 || deltaY > 10) {
      setIsSwiping(true);
    }
  };

  const handlePress = () => {
    // Only open article if it wasn't a swipe
    if (!isSwiping) {
      onPress(article);
    }
  };

  return (
    <Animated.View
      style={{
        opacity: articleAnimValue,
        transform: [
          { scale: articleAnimValue.interpolate({
            inputRange: [0, 1],
            outputRange: [0.8, 1],
          }) },
          { scale: scaleAnim },
        ],
      }}
    >
      <TouchableOpacity
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <Animated.View
          style={[
            isTrendingNow ? styles.trendingNowCard : styles.articleCard,
            !isTrendingNow && cardWidth != null && { width: cardWidth },
            {
              shadowRadius: shadowAnim,
            },
          ]}
        >
          {/* Hero Image with Cloudflare variant */}
          <ArticleImage
            url={article.heroImageUrl || (article as any).imageUrl || ''}
            variant="card"
            alt={article.title}
            aspectRatio={16 / 9}
            borderRadius={0}
            contentFit="contain"
            style={styles.articleImage}
          />

          {/* Title overlay at bottom */}
          <View style={styles.titleOverlay}>
            <Text style={[
              styles.articleTitle,
              isTrendingNow && styles.trendingNowTitle
            ]} numberOfLines={2}>
              {article.title}
            </Text>
          </View>
        </Animated.View>
      </TouchableOpacity>
    </Animated.View>
  );
});
AnimatedArticleCard.displayName = 'AnimatedArticleCard';

export const ArticlesListV2: React.FC<ArticlesListV2Props> = ({ onArticlePress, onBookmarkPress }) => {
  const themedColors = getThemedColors();

  const [articles, setArticles] = useState<Article[]>([]);
  const [filteredArticles, setFilteredArticles] = useState<Article[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchSuggestions, setSearchSuggestions] = useState<Article[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  
  // Store hooks for search history
  const searchHistory = useStore((state) => state.searchHistory);
  const addToSearchHistory = useStore((state) => state.addToSearchHistory);
  const removeFromSearchHistory = useStore((state) => state.removeFromSearchHistory);
  const clearSearchHistory = useStore((state) => state.clearSearchHistory);
  
  // Animation refs
  const searchBarScale = useRef(new Animated.Value(1)).current;
  const searchBarShadow = useRef(new Animated.Value(0)).current;
  const listOpacity = useRef(new Animated.Value(0)).current;
  const suggestionsHeight = useRef(new Animated.Value(0)).current;
  const trendingNowOpacity = useRef(new Animated.Value(1)).current; // Use opacity instead of translate
  const lastTrendingState = useRef(false); // Track if trending was visible before
  
  // Article animation refs for pop/appear effect
  const articleAnimations = useRef<Map<string, Animated.Value>>(new Map()).current;
  
  // Category definitions
  const categories = [
    { id: 'early-recovery', icon: 'walk-outline', label: 'Early recovery' },
    { id: 'nutrition', icon: 'nutrition-outline', label: 'Nutrition' },
    { id: 'mindset', icon: 'leaf-outline', label: 'Mindset' },
  ];
  
  // Per-category selection animation
  const categoryScaleMap = useRef<Record<string, Animated.Value>>(
    Object.fromEntries(categories.map(c => [c.id, new Animated.Value(1)]))
  ).current;
  
  useEffect(() => {
    categories.forEach(c => {
      Animated.spring(categoryScaleMap[c.id], {
        toValue: selectedCategory === c.id ? 1.08 : 1,
        useNativeDriver: true,
        friction: 8,
        tension: 120,
      }).start();
    });
  }, [selectedCategory]);
  
  // Initial load with prefetch
  useEffect(() => {
    loadArticlesData();
    prefetchArticles(); // Background prefetch for faster updates
  }, []);
  
  // Trending Now animation - simple fade in when section appears
  useEffect(() => {
    const hasTrendingNow = filteredArticles.some(article => 
      article.section?.trim() === 'Trending Now'
    );
    
    // Only animate when trending section appears (wasn't visible before, now is)
    if (hasTrendingNow && !lastTrendingState.current) {
      lastTrendingState.current = true;
      
      // Start from invisible
      trendingNowOpacity.setValue(0);
      
      // Fade in smoothly
      Animated.timing(trendingNowOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }).start();
    } else if (!hasTrendingNow) {
      // Reset state when trending section disappears
      lastTrendingState.current = false;
      trendingNowOpacity.setValue(1);
    }
  }, [filteredArticles]);
  
  // Prefetch images when articles load
  useEffect(() => {
    if (articles.length > 0) {
      const heroUrls = articles.slice(0, 10).map(a => a.heroImageUrl || (a as any).imageUrl).filter(Boolean) as string[];
      prefetchArticleImages(heroUrls, 'thumb');
    }
  }, [articles]);
  
  // Filter articles when search/tag/category changes
  useEffect(() => {
    filterArticles();
  }, [articles, searchQuery, selectedTag, selectedCategory]);
  
  
  // Create animation values for articles and animate them in
  const createArticleAnimations = (articles: Article[]) => {
    articles.forEach((article, index) => {
      if (!articleAnimations.has(article.id)) {
        articleAnimations.set(article.id, new Animated.Value(0));
      }
    });
  };

  // Animate articles with staggered pop/appear effect
  const animateArticlesIn = (articles: Article[]) => {
    createArticleAnimations(articles);
    
    // First fade in the container
    Animated.timing(listOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      // Then animate each article with a staggered pop effect
      const animations = articles.map((article, index) => {
        const animValue = articleAnimations.get(article.id);
        if (!animValue) return null;
        
        return Animated.sequence([
          Animated.delay(index * 80), // Stagger each article by 80ms
          Animated.parallel([
            Animated.spring(animValue, {
              toValue: 1,
              useNativeDriver: true,
              tension: 100,
              friction: 8,
            }),
            Animated.timing(animValue, {
              toValue: 1,
              duration: 300,
              useNativeDriver: true,
            }),
          ]),
        ]);
      }).filter((anim): anim is Animated.CompositeAnimation => anim !== null);
      
      if (animations.length > 0) {
        Animated.parallel(animations).start();
      }
    });
  };

  // Reset article animations when filtered articles change
  const resetArticleAnimations = () => {
    articleAnimations.forEach((animValue) => {
      animValue.setValue(0);
    });
  };

  // Fade in list when articles load with new animation
  useEffect(() => {
    if (filteredArticles.length > 0) {
      resetArticleAnimations();
      animateArticlesIn(filteredArticles);
    } else {
      Animated.timing(listOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [filteredArticles]);
  
  
  async function loadArticlesData() {
    try {
      setLoading(true);
      setError(null);
      
      const loadedArticles = await getPublishedArticles();
      setArticles(loadedArticles);
    } catch (err: any) {
      console.error('Failed to load articles:', err);
      setError(err.message || 'Failed to load articles');
    } finally {
      setLoading(false);
    }
  }
  
  async function handleRefresh() {
    try {
      setRefreshing(true);
      setError(null);
      
      const loadedArticles = await getPublishedArticles({ forceRefresh: true });
      setArticles(loadedArticles);
    } catch (err: any) {
      console.error('Failed to refresh articles:', err);
      setError(err.message || 'Failed to refresh');
    } finally {
      setRefreshing(false);
    }
  }
  
  function filterArticles() {
    try {
      console.log('[Articles] filterArticles start', {
        total: articles.length,
        selectedCategory,
        selectedTag,
        searchQuery,
        categoriesOnItems: articles.map(a => ({ id: a.id, category: a.category || '(none)' })),
      });
    } catch {}
    let next = articles;
    
    // Category filter (based on article.category set at creation)
    if (selectedCategory) {
      console.log('[Articles] Filtering by category:', selectedCategory);
      const beforeCount = next.length;
      next = next.filter(a => {
        const matches = a.category === selectedCategory;
        console.log(`[Articles] Article ${a.id}: category="${a.category}", selected="${selectedCategory}", matches=${matches}`);
        return matches;
      });
      console.log(`[Articles] Category filter: ${beforeCount} -> ${next.length} articles`);
    }
    
    // Tag filter
    if (selectedTag) {
      next = next.filter(a => Array.isArray(a.tags) && a.tags.includes(selectedTag));
    }
    
    // Search filter
    const q = searchQuery.trim().toLowerCase();
    if (q.length > 0) {
      next = next.filter(a => {
        const title = a.title?.toLowerCase() || '';
        const summary = (a as any).summary?.toLowerCase?.() || '';
        const blurb = (a as any).summary?.toLowerCase?.() || '';
        const tagsStr = (a.tags || []).join(' ').toLowerCase();
        return (
          title.includes(q) ||
          summary.includes(q) ||
          blurb.includes(q) ||
          tagsStr.includes(q)
        );
      });
    }
    
    try {
      console.log('[Articles] filterArticles result', { count: next.length });
    } catch {}
    setFilteredArticles(next);
  }
  
  // Search suggestions logic
  useEffect(() => {
    if (searchQuery.trim().length > 1) {
      const matches = articles
        .filter(article => 
          article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (article.summary && article.summary.toLowerCase().includes(searchQuery.toLowerCase()))
        )
        .slice(0, 5);
      setSearchSuggestions(matches);
      setShowSuggestions(matches.length > 0 && searchFocused);
      
      // Animate suggestions dropdown
      Animated.timing(suggestionsHeight, {
        toValue: matches.length > 0 && searchFocused ? 1 : 0,
        duration: 200,
        useNativeDriver: false,
      }).start();
    } else {
      setShowSuggestions(false);
      Animated.timing(suggestionsHeight, {
        toValue: 0,
        duration: 200,
        useNativeDriver: false,
      }).start();
    }
  }, [searchQuery, searchFocused, articles]);

  // Search bar focus handlers
  function handleSearchFocus() {
    setSearchFocused(true);
    Animated.parallel([
      Animated.spring(searchBarScale, {
        toValue: 1.02,
        useNativeDriver: true,
        friction: 8,
      }),
      Animated.timing(searchBarShadow, {
        toValue: 1,
        duration: 200,
        useNativeDriver: false,
      }),
    ]).start();
  }
  
  function handleSearchBlur() {
    setTimeout(() => {
      setSearchFocused(false);
      setShowSuggestions(false);
      Animated.parallel([
        Animated.spring(searchBarScale, {
          toValue: 1,
          useNativeDriver: true,
          friction: 8,
        }),
        Animated.timing(searchBarShadow, {
          toValue: 0,
          duration: 200,
          useNativeDriver: false,
        }),
      ]).start();
    }, 150);
  }
  
  function handleSuggestionPress(article: Article) {
    setShowSuggestions(false);
    Keyboard.dismiss();
    onArticlePress(article);
  }
  
  
  function handleClearSearch() {
    setSearchQuery('');
    setSelectedTag(null);
    setSelectedCategory(null);
    setShowSuggestions(false);
  }
  
  function handleCategoryPress(categoryId: string) {
    const newCategory = selectedCategory === categoryId ? null : categoryId;
    try { console.log('[Articles] category press', { categoryId, newCategory }); } catch {}
    setSelectedCategory(newCategory);
    // The filterArticles function will be called automatically via useEffect
  }
  
  // Get all unique tags
  const allTags = Array.from(new Set(articles.flatMap(a => a.tags))).sort();
  
  // Simplified category determination
  const determineCategory = (article: Article): string => {
    // Respect explicit section for pinned content
    if (article.section?.trim() === 'Trending Now') return 'Trending Now';
    
    // Map canonical category slugs to display labels
    switch (article.category) {
      case 'early-recovery':
        return 'Early Recovery';
      case 'nutrition':
        return 'Nutrition';
      case 'mindset':
        return 'Mindset';
      default:
        // Fallback/uncategorized should appear as Pre-op Prep
        return 'Pre-op Prep';
    }
  };

  // Group articles by auto-detected category or custom section
  const groupedArticles = React.useMemo(() => {
    console.log('Grouping articles, filteredArticles count:', filteredArticles.length);
    
    // If no filtered articles, return empty array
    if (filteredArticles.length === 0) {
      console.log('No filtered articles to group');
      return [];
    }
    
    const groups: { [key: string]: Article[] } = {};
    
    filteredArticles.forEach(article => {
      // Prefer explicit custom section if present; fallback to auto category
      let sectionName = article.section?.trim();
      if (!sectionName) {
        sectionName = determineCategory(article);
      }
      
      if (!groups[sectionName]) {
        groups[sectionName] = [];
      }
      groups[sectionName].push(article);
    });
    
    console.log('Grouped articles:', Object.keys(groups).map(key => `${key}: ${groups[key].length}`));
    
    // Sort sections: "Trending Now" first, then main categories, then alphabetically
    const sortedSections = Object.keys(groups).sort((a, b) => {
      if (a === 'Trending Now') return -1;
      if (b === 'Trending Now') return 1;
      
      // Priority order for main categories plus pre-op
      const categoryOrder = ['Pre-op Prep', 'Early Recovery', 'Nutrition', 'Mindset'];
      const aIndex = categoryOrder.indexOf(a);
      const bIndex = categoryOrder.indexOf(b);
      
      if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
      if (aIndex !== -1) return -1;
      if (bIndex !== -1) return 1;
      
      return a.localeCompare(b);
    });
    
    const result = sortedSections.map(section => ({
      section,
      articles: groups[section],
    }));
    
    console.log('Final groupedArticles result:', result.length, 'sections');
    return result;
  }, [filteredArticles]);
  
  // Stable renderItem for the horizontal section FlatLists. Memoised so that
  // the top-level memoised AnimatedArticleCard doesn't see new prop identities
  // on every parent rerender — which would otherwise force row remounts and
  // cause the white flash when an article closes.
  const renderArticleItem = useCallback(
    ({ item }: { item: Article }) => (
      <AnimatedArticleCard
        article={item}
        articleAnimValue={articleAnimations.get(item.id) ?? new Animated.Value(1)}
        onPress={onArticlePress}
        cardWidth={CAROUSEL_CARD_WIDTH}
      />
    ),
    [articleAnimations, onArticlePress]
  );
  
  const renderTagFilter = ({ item }: { item: string }) => (
    <TouchableOpacity
      style={[
        styles.tagFilter,
        selectedTag === item && { 
          backgroundColor: '#D9C6A5',
          borderColor: '#D9C6A5',
        }
      ]}
      onPress={() => setSelectedTag(selectedTag === item ? null : item)}
    >
      <Text style={[
        styles.tagFilterText,
        { color: selectedTag === item ? '#3B2F2F' : '#8C8C8C' }
      ]}>
        {item}
      </Text>
    </TouchableOpacity>
  );
  
  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#D9C6A5" />
        <Text style={styles.loadingText}>
          Loading articles...
        </Text>
      </View>
    );
  }
  
  if (error && articles.length === 0) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text style={styles.errorText}>
          ⚠️ {error}
        </Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={loadArticlesData}
        >
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }
  
  return (
    <View style={styles.container}>
      {/* Animated Search Bar */}
      <Animated.View 
        style={{
          transform: [{ scale: searchBarScale }],
        }}
      >
        <Animated.View 
          style={[
            styles.searchContainer,
            {
              shadowOpacity: searchBarShadow.interpolate({
                inputRange: [0, 1],
                outputRange: [0.08, 0.15],
              }),
            },
          ]}
        >
          <Ionicons name="search" size={20} color="#8C8C8C" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search articles..."
            placeholderTextColor="#8C8C8C"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={handleSearchFocus}
            onBlur={handleSearchBlur}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={handleClearSearch} style={styles.clearButton}>
              <Ionicons name="close-circle" size={20} color="#8C8C8C" />
            </TouchableOpacity>
          )}
          {onBookmarkPress && (
            <TouchableOpacity onPress={onBookmarkPress} style={styles.bookmarkButton}>
              <Ionicons name="bookmark-outline" size={20} color="#8C8C8C" />
            </TouchableOpacity>
          )}
        </Animated.View>
      </Animated.View>
      
      {/* Search Suggestions Dropdown */}
      {showSuggestions && searchSuggestions.length > 0 && (
        <Animated.View
          style={[
            styles.suggestionsContainer,
            {
              opacity: suggestionsHeight,
              maxHeight: suggestionsHeight.interpolate({
                inputRange: [0, 1],
                outputRange: [0, 300],
              }),
            },
          ]}
        >
          <ScrollView 
            style={styles.suggestionsList}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {searchSuggestions.map((article, index) => (
              <TouchableOpacity
                key={article.id}
                style={[
                  styles.suggestionItem,
                  index === searchSuggestions.length - 1 && styles.suggestionItemLast,
                ]}
                onPress={() => handleSuggestionPress(article)}
              >
                <Ionicons name="document-text-outline" size={18} color="#8C8C8C" />
                <Text style={styles.suggestionText} numberOfLines={2}>
                  {article.title}
                </Text>
                <Ionicons name="chevron-forward" size={16} color="#D9C6A5" />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Animated.View>
      )}
      
      
      {/* Error Banner (if any, but showing cached data) */}
      {error && articles.length > 0 && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>
            ⚠️ Showing cached articles (offline)
          </Text>
        </View>
      )}
      
      {/* Articles List with Sections - Fade Animation */}
      <Animated.View style={{ flex: 1, opacity: listOpacity }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.sectionsContainer}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="#D9C6A5"
            />
          }
        >
          {/* Category Icons Row with Snap Scrolling - Now inside ScrollView */}
          <View style={styles.categoriesContainer}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoriesList}
              snapToInterval={120}
              decelerationRate="fast"
              snapToAlignment="center"
            >
              {categories.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.categoryItem,
                    selectedCategory === item.id && styles.categoryItemSelected
                  ]}
                  onPress={() => handleCategoryPress(item.id)}
                  activeOpacity={0.8}
                >
                  <Animated.View
                    style={[
                      styles.categoryIconContainer,
                      {
                        transform: [{ scale: categoryScaleMap[item.id] }],
                        opacity: selectedCategory && selectedCategory !== item.id ? 0.6 : 1,
                      },
                      selectedCategory === item.id && styles.categoryIconContainerSelected,
                    ]}
                  >
                    <Ionicons
                      name={item.icon as any}
                      size={28}
                      color={selectedCategory === item.id ? '#3B2F2F' : '#D9C6A5'}
                    />
                  </Animated.View>
                  <Text 
                    style={[
                      styles.categoryLabel,
                      selectedCategory === item.id && styles.categoryLabelSelected
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
          {(() => {
            console.log('Rendering articles, groupedArticles.length:', groupedArticles.length);
            return groupedArticles.length === 0;
          })() ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyStateIconContainer}>
                <Ionicons name="search-outline" size={64} color="#D9C6A5" />
              </View>
              <Text style={styles.emptyStateTitle}>
                {searchQuery || selectedTag || selectedCategory
                  ? 'No articles found'
                  : 'No articles available'
                }
              </Text>
              <Text style={styles.emptyStateText}>
                {searchQuery || selectedTag || selectedCategory
                  ? 'Try another keyword or explore a different topic.'
                  : 'Check back soon for new content.'
                }
              </Text>
              {(searchQuery || selectedTag || selectedCategory) && (
                <TouchableOpacity
                  style={styles.clearSearchButton}
                  onPress={handleClearSearch}
                >
                  <Text style={styles.clearSearchButtonText}>Clear Search</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            groupedArticles.map((group, index) => (
              <View key={group.section} style={styles.sectionGroup}>
                {/* Section Header */}
                <View style={styles.sectionHeaderContainer}>
                  {group.section === 'Trending Now' ? (
                    <Animated.View
                      style={{
                        opacity: trendingNowOpacity,
                        transform: [{
                          translateX: trendingNowOpacity.interpolate({
                            inputRange: [0, 1],
                            outputRange: [-20, 0],
                          })
                        }],
                      }}
                    >
                      <Text style={styles.sectionHeaderTitle}>
                        {group.section}
                      </Text>
                    </Animated.View>
                  ) : (
                    <Text style={styles.sectionHeaderTitle}>
                      {group.section}
                    </Text>
                  )}
                </View>
                
                {/* Conditional Rendering: Full-width for Trending Now, Carousel for others */}
                {group.section === 'Trending Now' ? (
                  // Trending Now: Full-width single card with animation
                  <Animated.View 
                    style={[
                      styles.trendingNowContainer,
                      {
                        opacity: trendingNowOpacity,
                        transform: [{
                          translateX: trendingNowOpacity.interpolate({
                            inputRange: [0, 1],
                            outputRange: [-20, 0],
                          })
                        }],
                      }
                    ]}
                  >
                    {group.articles.slice(0, 1).map((article) => (
                      <View key={article.id}>
                        <AnimatedArticleCard
                          article={article}
                          articleAnimValue={TRENDING_FULL_VISIBLE_VALUE}
                          onPress={onArticlePress}
                          isTrendingNow={true}
                        />
                      </View>
                    ))}
                  </Animated.View>
                ) : (
                  // Other sections: Horizontal Carousel
                  <FlatList
                    data={group.articles}
                    renderItem={renderArticleItem}
                    keyExtractor={(item) => item.id}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.horizontalArticlesList}
                    snapToInterval={CAROUSEL_SNAP_INTERVAL}
                    decelerationRate="fast"
                    snapToAlignment="start"
                  />
                )}
              </View>
            ))
          )}
        </ScrollView>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF6F2', // Warm beige/cream background
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#8C8C8C', // Secondary text color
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
    backgroundColor: '#D9C6A5', // Accent color
  },
  retryButtonText: {
    color: '#3B2F2F', // Primary text on accent
    fontSize: 16,
    fontWeight: '600',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 12,
    borderRadius: 50, // Pill-shaped
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#3B2F2F', // Primary text
    fontWeight: '400',
  },
  clearButton: {
    padding: 4,
    marginLeft: 8,
  },
  bookmarkButton: {
    padding: 4,
    marginLeft: 8,
  },
  suggestionsContainer: {
    marginHorizontal: 16,
    marginTop: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  suggestionsList: {
    maxHeight: 300,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    gap: 12,
  },
  suggestionItemLast: {
    borderBottomWidth: 0,
  },
  suggestionText: {
    flex: 1,
    fontSize: 15,
    color: '#3B2F2F',
    lineHeight: 20,
  },
  categoriesContainer: {
    marginBottom: 16,
    marginTop: 0,
    alignItems: 'center',
  },
  categoriesList: {
    paddingHorizontal: 16,
    gap: 32,
    justifyContent: 'center',
    flexGrow: 1,
  },
  categoryItem: {
    alignItems: 'center',
    width: 110,
  },
  categoryItemSelected: {
    // Handled by individual components
  },
  categoryIconContainer: {
    width: 64,
    height: 64,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
    padding: 12,
  },
  categoryIconContainerSelected: {
    // Active state handled by color change
  },
  categoryLabel: {
    fontSize: 13,
    color: '#3B2F2F', // Primary text
    textAlign: 'center',
    fontWeight: '400',
  },
  categoryLabelSelected: {
    color: '#3B2F2F',
    fontWeight: '600',
  },
  errorBanner: {
    backgroundColor: '#FFE8CC',
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
  },
  errorBannerText: {
    fontSize: 13,
    color: '#8B5A00',
    textAlign: 'center',
  },
  tagsFilterContainer: {
    marginBottom: 12,
  },
  tagsFilterList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  tagFilter: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E0D4C3',
    backgroundColor: '#FFFFFF',
  },
  tagFilterText: {
    fontSize: 13,
    fontWeight: '400',
    color: '#8C8C8C',
  },
  sectionsContainer: {
    paddingBottom: 20,
  },
  sectionGroup: {
    marginBottom: 12,
  },
  sectionHeaderContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingLeft: 24,
    paddingRight: 16,
    paddingTop: 16,
    paddingBottom: 16,
  },
  sectionHeaderTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#3B2F2F',
  },
  sectionHeaderCount: {
    fontSize: 14,
    fontWeight: '400',
    color: '#8C8C8C',
  },
  trendingNowContainer: {
    paddingLeft: 24, // Align with section headers
    paddingRight: 60,
    marginBottom: 8,
  },
  trendingNowCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
    position: 'relative',
    width: '100%',
    height: 125,
  },
  horizontalArticlesList: {
    paddingLeft: 24, // Align with section headers
    paddingRight: 16,
    gap: 10,
  },
  articleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
    position: 'relative',
    height: 200,
  },
  articleImage: {
    width: '60%', // Further reduced size
    height: '100%',
    backgroundColor: '#f8f8f8', // Light background for better image display
    alignSelf: 'flex-start', // Move to the left
    marginLeft: -40, // Additional left positioning
  },
  titleOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(59, 47, 47, 0.75)', // Dark brown with opacity
    padding: 16,
    paddingBottom: 20,
  },
  articleTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    lineHeight: 20,
    color: '#FFFFFF',
  },
  trendingNowTitle: {
    fontSize: 17,
    lineHeight: 23,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 300,
  },
  emptyStateIconContainer: {
    marginBottom: 20,
    opacity: 0.6,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#3B2F2F',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    textAlign: 'center',
    color: '#8C8C8C',
    lineHeight: 24,
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  clearSearchButton: {
    backgroundColor: '#D9C6A5',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  clearSearchButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3B2F2F',
  },
  
});

