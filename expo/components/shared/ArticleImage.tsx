/**
 * Optimized Article Image Component
 * 
 * Features:
 * - Cloudflare Images variant selection
 * - Expo Image with aggressive caching
 * - Responsive sizing
 * - Shimmer placeholders
 * - Progressive loading
 * - Error fallbacks
 */

import React, { useState } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { Image, ImageContentFit } from 'expo-image';
import { COLORS } from '@/constants/colors';

// Cloudflare Images variant configuration
const CLOUDFLARE_VARIANTS = {
  thumb: { width: 256, quality: 85 },
  card: { width: 640, quality: 85 },
  hero: { width: 1200, quality: 90 },
  full: { width: 2400, quality: 95 },
};

export type ImageVariant = keyof typeof CLOUDFLARE_VARIANTS;

interface ArticleImageProps {
  url: string;
  variant?: ImageVariant;
  alt?: string;
  width?: number | string;
  height?: number | string;
  aspectRatio?: number;
  contentFit?: ImageContentFit;
  borderRadius?: number;
  showLoadingIndicator?: boolean;
  priority?: boolean; // Prefetch hint
  style?: any;
}

/**
 * Transform URL to use Cloudflare Images variant
 */
function getVariantUrl(url: string, variant: ImageVariant = 'card'): string {
  // Check if it's a Cloudflare Images URL
  // Format: https://imagedelivery.net/{account_id}/{image_id}/{variant}
  const cloudflarePattern = /https:\/\/imagedelivery\.net\/[^/]+\/[^/]+\/([^/?]+)/;
  const match = url.match(cloudflarePattern);

  if (match) {
    // Replace the variant in the URL
    return url.replace(match[1], variant);
  }

  // If not a Cloudflare URL, return as-is (e.g., for external images)
  return url;
}

/**
 * Generate blurhash placeholder for better UX
 * In production, these would be generated server-side and stored in article metadata
 */
const DEFAULT_BLURHASH =
  '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6fQfQfQIpWXofj[ayj[j[fQayWCoeoeaya}j[ayfQa{oLj?j[WVj[ayayj[fQoff7azayj[ayj[j[ayofayayayj[fQj[ayayj[ayfjj[j[ayjuayj[';

export const ArticleImage: React.FC<ArticleImageProps> = ({
  url,
  variant = 'card',
  alt = '',
  width,
  height,
  aspectRatio = 16 / 9,
  contentFit = 'cover',
  borderRadius = 0,
  showLoadingIndicator = true,
  priority = false,
  style,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const variantUrl = getVariantUrl(url, variant);

  // Calculate dimensions
  const imageStyle: any = {
    width: width || '100%',
    height: height || undefined,
    aspectRatio: !height ? aspectRatio : undefined,
    borderRadius,
  };

  return (
    <View style={[styles.container, imageStyle, style]}>
      {/* Loading shimmer/indicator */}
      {isLoading && showLoadingIndicator && (
        <View style={[styles.loadingOverlay, { borderRadius }]}>
          <ActivityIndicator size="small" color={COLORS.primary} />
        </View>
      )}

      {/* Image with caching */}
      <Image
        source={{ uri: variantUrl }}
        style={[styles.image, imageStyle]}
        contentFit={contentFit}
        transition={200}
        priority={priority ? 'high' : 'normal'}
        placeholder={DEFAULT_BLURHASH}
        placeholderContentFit="cover"
        cachePolicy="memory-disk" // Aggressive caching
        onLoadStart={() => setIsLoading(true)}
        onLoad={() => {
          setIsLoading(false);
          setHasError(false);
        }}
        onError={() => {
          setIsLoading(false);
          setHasError(true);
        }}
        accessibilityLabel={alt}
        accessible={!!alt}
      />

      {/* Error state */}
      {hasError && (
        <View style={[styles.errorOverlay, { borderRadius }]}>
          <View style={styles.errorIcon}>
            <Image
              source={require('@/assets/images/icon.png')}
              style={{ width: 40, height: 40, opacity: 0.3 }}
              contentFit="contain"
            />
          </View>
        </View>
      )}
    </View>
  );
};

// ============================================================================
// Prefetching Utility
// ============================================================================

/**
 * Prefetch article images for instant display
 * Call this when listing articles to warm up the cache
 */
export async function prefetchArticleImages(imageUrls: string[], variant: ImageVariant = 'thumb'): Promise<void> {
  try {
    const variantUrls = imageUrls.map(url => getVariantUrl(url, variant));

    // Prefetch up to 10 images in parallel
    const prefetchPromises = variantUrls.slice(0, 10).map(url =>
      Image.prefetch(url).catch(err => {
        console.warn(`[ArticleImage] Failed to prefetch ${url}:`, err);
      })
    );

    await Promise.all(prefetchPromises);
    console.log(`[ArticleImage] Prefetched ${prefetchPromises.length} images (${variant})`);
  } catch (error) {
    console.error('[ArticleImage] Prefetch error:', error);
  }
}

/**
 * Clear image cache (useful for debugging or reset)
 */
export async function clearImageCache(): Promise<void> {
  try {
    await Image.clearMemoryCache();
    await Image.clearDiskCache();
    console.log('[ArticleImage] Cache cleared');
  } catch (error) {
    console.error('[ArticleImage] Failed to clear cache:', error);
  }
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: COLORS.cardBackground || '#f0f0f0',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(240, 240, 240, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  errorOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorIcon: {
    opacity: 0.3,
  },
});

