/**
 * HomeArticlesCarousel
 *
 * A lightweight "Explore insights" horizontal carousel for the Home screen.
 * Reuses the existing article infrastructure:
 *  - getPublishedArticles() (data loader, prefetched at app launch)
 *  - ArticleImage (Cloudflare variants + loading/placeholder/error handling)
 *  - prefetchArticleImages() (warms the image cache)
 *  - /article/[id] route (same navigation as the Insights tab)
 *
 * It deliberately does NOT use AnimatedArticleCard / the articleAnimations
 * Map from ArticlesListV2 — this is a fresh, simple compact card so the
 * Insights tab is untouched.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '@/constants/colors';
import { SPACING } from '@/src/ui/spacing';
import { TYPOGRAPHY } from '@/src/ui/typography';
import { getPublishedArticles } from '@/utils/articlesDataLoader';
import { ArticleImage, prefetchArticleImages } from '@/components/shared/ArticleImage';
import type { Article } from '@/types/articles-schema';

const MAX_ITEMS = 8;
const CARD_WIDTH = 160;
const CARD_HEIGHT = 150;
const CARD_GAP = 12;

const CATEGORY_LABELS: Record<string, string> = {
  'early-recovery': 'Early recovery',
  nutrition: 'Nutrition',
  mindset: 'Mindset',
};

interface ArticleCardCompactProps {
  item: Article;
  onPress: (item: Article) => void;
}

const ArticleCardCompact = React.memo<ArticleCardCompactProps>(({ item, onPress }) => {
  const categoryLabel = item.category ? CATEGORY_LABELS[item.category] : undefined;

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onPress(item)}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`Open article: ${item.title}`}
    >
      {/* Image fills the whole card so varied source backgrounds crop uniformly */}
      <ArticleImage
        url={item.heroImageUrl || item.imageUrl || ''}
        variant="thumb"
        alt={item.title}
        height="100%"
        contentFit="cover"
        borderRadius={12}
        style={styles.cardImage}
      />

      {/* Bottom scrim so white text stays readable over any image */}
      <LinearGradient
        colors={['transparent', 'rgba(0, 0, 0, 0.7)']}
        style={styles.scrim}
        pointerEvents="none"
      />

      {categoryLabel ? (
        <View style={styles.categoryChip} pointerEvents="none">
          <Text style={styles.categoryChipText}>{categoryLabel}</Text>
        </View>
      ) : null}

      <Text style={styles.cardTitle} numberOfLines={2}>
        {item.title}
      </Text>
    </TouchableOpacity>
  );
});
ArticleCardCompact.displayName = 'ArticleCardCompact';

export const HomeArticlesCarousel: React.FC = () => {
  const router = useRouter();
  const [items, setItems] = useState<Article[]>([]);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const a = await getPublishedArticles();
        if (!mounted) return;

        const sliced = a.slice(0, MAX_ITEMS);
        setItems(sliced);

        const imageUrls = sliced
          .map((i) => i.heroImageUrl || i.imageUrl)
          .filter((u): u is string => !!u);
        prefetchArticleImages(imageUrls, 'thumb');
      } catch {
        // Loader already falls back to cache/empty; nothing to surface here.
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const handleArticlePress = useCallback(
    (item: Article) => {
      router.push(`/article/${item.id}`);
    },
    [router]
  );

  const handleSeeAll = useCallback(() => {
    router.push('/(tabs)/articles');
  }, [router]);

  const renderItem = useCallback(
    ({ item }: { item: Article }) => (
      <ArticleCardCompact item={item} onPress={handleArticlePress} />
    ),
    [handleArticlePress]
  );

  // Collapse cleanly when there's nothing to show (offline / before load).
  if (items.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Explore insights</Text>
        <TouchableOpacity
          onPress={handleSeeAll}
          accessibilityRole="button"
          accessibilityLabel="See all insights"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.seeAll}>See all</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={items}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        snapToInterval={CARD_WIDTH + CARD_GAP}
        decelerationRate="fast"
        snapToAlignment="start"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.MD,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.SM,
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.body,
    fontWeight: '600',
    color: '#5D4E37',
  },
  seeAll: {
    fontSize: TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.primary,
  },
  listContent: {
    paddingRight: SPACING.XS,
    gap: CARD_GAP,
    paddingVertical: 2,
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#E8DDD0',
    position: 'relative',
  },
  cardImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '55%',
  },
  categoryChip: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  categoryChipText: {
    fontSize: TYPOGRAPHY.small,
    fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cardTitle: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 10,
    paddingBottom: 10,
    fontSize: TYPOGRAPHY.caption,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 18,
  },
});

export default HomeArticlesCarousel;
