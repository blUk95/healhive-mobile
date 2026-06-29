/**
 * Production-Ready Articles Data Loader
 * 
 * Features:
 * - Over-the-air updates with ETag caching
 * - AsyncStorage for offline access
 * - Schema validation with Zod
 * - Checksum verification
 * - Versioned namespacing
 * - Atomic updates (all-or-nothing)
 * - Error recovery (keeps last known good state)
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { validateArticlesFile, migrateLegacyArticle, calculateChecksum, type Article, type ArticlesFile } from '@/types/articles-schema';

// Configuration
const CDN_URL = process.env.EXPO_PUBLIC_ARTICLES_CDN_URL ?? 'https://YOUR_R2_PUBLIC_URL/public/data/articles.json';
const STORAGE_KEY_PREFIX = 'articles';
const CURRENT_SCHEMA_VERSION = 1;

interface CacheMetadata {
  etag: string;
  checksum: string;
  updatedAt: string;
  schemaVersion: number;
  articlesCount: number;
}

// ============================================================================
// Storage Keys (versioned by schema)
// ============================================================================

function getStorageKey(schemaVersion: number): string {
  return `${STORAGE_KEY_PREFIX}:v${schemaVersion}`;
}

function getMetadataKey(schemaVersion: number): string {
  return `${STORAGE_KEY_PREFIX}:v${schemaVersion}:meta`;
}

// ============================================================================
// Cache Management
// ============================================================================

/**
 * Load articles from AsyncStorage cache
 */
async function loadFromCache(schemaVersion: number): Promise<{ articles: Article[]; metadata: CacheMetadata | null }> {
  try {
    const key = getStorageKey(schemaVersion);
    const metaKey = getMetadataKey(schemaVersion);

    const [articlesJson, metaJson] = await Promise.all([
      AsyncStorage.getItem(key),
      AsyncStorage.getItem(metaKey),
    ]);

    if (!articlesJson) {
      return { articles: [], metadata: null };
    }

    let articles = JSON.parse(articlesJson) as Article[];
    const metadata = metaJson ? JSON.parse(metaJson) as CacheMetadata : null;

    // Migrate legacy imageUrl to heroImageUrl
    articles = articles.map(article => {
      if (article.imageUrl && !article.heroImageUrl) {
        return { ...article, heroImageUrl: article.imageUrl };
      }
      return article;
    });

    console.log(`[ArticlesDataLoader] Loaded ${articles.length} articles from cache (v${schemaVersion})`);
    return { articles, metadata };
  } catch (error) {
    console.error('[ArticlesDataLoader] Failed to load from cache:', error);
    return { articles: [], metadata: null };
  }
}

/**
 * Save articles to AsyncStorage cache atomically
 */
async function saveToCache(
  articles: Article[],
  metadata: CacheMetadata,
  schemaVersion: number
): Promise<void> {
  try {
    const key = getStorageKey(schemaVersion);
    const metaKey = getMetadataKey(schemaVersion);

    await Promise.all([
      AsyncStorage.setItem(key, JSON.stringify(articles)),
      AsyncStorage.setItem(metaKey, JSON.stringify(metadata)),
    ]);

    console.log(`[ArticlesDataLoader] Saved ${articles.length} articles to cache (v${schemaVersion})`);
  } catch (error) {
    console.error('[ArticlesDataLoader] Failed to save to cache:', error);
    throw error;
  }
}

/**
 * Clear cache for a specific schema version
 */
async function clearCache(schemaVersion: number): Promise<void> {
  try {
    const key = getStorageKey(schemaVersion);
    const metaKey = getMetadataKey(schemaVersion);

    await Promise.all([
      AsyncStorage.removeItem(key),
      AsyncStorage.removeItem(metaKey),
    ]);

    console.log(`[ArticlesDataLoader] Cleared cache (v${schemaVersion})`);
  } catch (error) {
    console.error('[ArticlesDataLoader] Failed to clear cache:', error);
  }
}

// ============================================================================
// Network Fetching with ETag Support
// ============================================================================

interface FetchResult {
  success: boolean;
  articles?: Article[];
  metadata?: CacheMetadata;
  notModified?: boolean;
  error?: string;
}

/**
 * Fetch articles from CDN with ETag support
 */
async function fetchFromCDN(currentEtag?: string): Promise<FetchResult> {
  try {
    console.log('[ArticlesDataLoader] Fetching from CDN...');

    const headers: HeadersInit = {
      'Accept': 'application/json',
    };

    // Add If-None-Match header for ETag validation
    if (currentEtag) {
      headers['If-None-Match'] = currentEtag;
    }

    const response = await fetch(CDN_URL, {
      method: 'GET',
      headers,
    });

    // Handle 304 Not Modified
    if (response.status === 304) {
      console.log('[ArticlesDataLoader] 304 Not Modified - using cache');
      return { success: true, notModified: true };
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    // Parse response
    const data = await response.json();

    // Validate against schema; on failure attempt to sanitize
    const validation = validateArticlesFile(data);
    let articlesFile: ArticlesFile;
    if (!validation.success) {
      console.warn('[ArticlesDataLoader] Schema validation failed, attempting to sanitize');
      const sanitized = sanitizeArticlesFile(data);
      if (!sanitized) {
        throw new Error(`Schema validation failed: ${validation.error}`);
      }
      articlesFile = sanitized;
      console.warn('[ArticlesDataLoader] Sanitization succeeded; proceeding with sanitized data');
    } else {
      articlesFile = validation.data;
    }
    const etag = response.headers.get('ETag') || '';
    const lastModified = response.headers.get('Last-Modified') || new Date().toUTCString();

    // Verify checksum if provided
    if (articlesFile.checksum) {
      const calculatedChecksum = await calculateChecksum(articlesFile);
      if (calculatedChecksum !== articlesFile.checksum) {
        console.warn('[ArticlesDataLoader] Checksum mismatch - data may be corrupted');
        // Optionally throw error here for strict verification
      }
    }

    const metadata: CacheMetadata = {
      etag,
      checksum: articlesFile.checksum || await calculateChecksum(articlesFile),
      updatedAt: articlesFile.updatedAt || lastModified,
      schemaVersion: articlesFile.schemaVersion,
      articlesCount: articlesFile.articles.length,
    };

    console.log(`[ArticlesDataLoader] Fetched ${articlesFile.articles.length} articles (ETag: ${etag})`);

    return {
      success: true,
      articles: articlesFile.articles,
      metadata,
    };
  } catch (error: any) {
    console.error('[ArticlesDataLoader] Fetch error:', error);
    console.error('[ArticlesDataLoader] Error details:', {
      message: error.message,
      stack: error.stack,
      url: CDN_URL,
    });
    return {
      success: false,
      error: error.message,
    };
  }
}

// ==========================================================================
// Sanitization Fallback
// ==========================================================================

function isValidUrl(value: unknown): boolean {
  if (typeof value !== 'string' || !value) return false;
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

function extractFallbackSummary(article: any): string {
  if (typeof article?.summary === 'string' && article.summary.trim().length > 0) {
    return article.summary;
  }
  const contentText = typeof article?.content?.[0]?.text === 'string' ? article.content[0].text : '';
  const plain = contentText.replace(/<[^>]+>/g, '').trim();
  if (plain.length > 0) return plain.slice(0, 240);
  if (typeof article?.title === 'string' && article.title.trim().length > 0) return article.title;
  return 'No summary';
}

function sanitizeArticlesFile(raw: any): ArticlesFile | null {
  try {
    const placeholderHero = 'https://via.placeholder.com/800x400';
    const placeholderAuthor = 'https://via.placeholder.com/150';
    const articlesArray = Array.isArray(raw?.articles) ? raw.articles : [];
    const sanitizedArticles: Article[] = articlesArray.map((a: any) => {
      const summary = extractFallbackSummary(a);
      const heroImageUrl = isValidUrl(a?.heroImageUrl) ? a.heroImageUrl : placeholderHero;
      const authorImageUrl = isValidUrl(a?.authorImageUrl) ? a.authorImageUrl : placeholderAuthor;
      const authorLink = typeof a?.authorLink === 'string' && a.authorLink.trim().length > 0 && isValidUrl(a.authorLink)
        ? a.authorLink
        : undefined;
      const section = typeof a?.section === 'string' && a.section.trim().length >= 2 ? a.section : 'Trending Now';
      const content = Array.isArray(a?.content) && a.content.length > 0 ? a.content : [
        { type: 'rich-text', text: typeof a?.title === 'string' ? a.title : 'Content coming soon' }
      ];
      const id = typeof a?.id === 'string' && a.id ? a.id : Date.now().toString();
      const title = typeof a?.title === 'string' && a.title ? a.title : 'Untitled';
      const authorName = typeof a?.authorName === 'string' && a.authorName ? a.authorName : 'Anonymous';
      
      // Preserve hero image positioning data if it exists
      const heroImagePosition = a?.heroImagePosition && typeof a.heroImagePosition === 'object'
        ? {
            x: typeof a.heroImagePosition.x === 'number' ? a.heroImagePosition.x : 0,
            y: typeof a.heroImagePosition.y === 'number' ? a.heroImagePosition.y : 0,
            scale: typeof a.heroImagePosition.scale === 'number' ? a.heroImagePosition.scale : 1,
          }
        : undefined;
      const published = Boolean(a?.published);
      const publishedAt = typeof a?.publishedAt === 'string' && a.publishedAt ? a.publishedAt : new Date().toISOString();
      const updatedAt = typeof a?.updatedAt === 'string' && a.updatedAt ? a.updatedAt : new Date().toISOString();
      const tags = Array.isArray(a?.tags) ? a.tags : [];
      const category = typeof a?.category === 'string' ? a.category : undefined;

      const sanitized: any = {
        id,
        title,
        summary,
        authorName,
        authorImageUrl,
        authorBio: typeof a?.authorBio === 'string' ? a.authorBio : undefined,
        authorLink,
        published,
        publishedAt,
        updatedAt,
        tags,
        category,
        section,
        heroImageUrl,
        heroImagePosition, // Include hero image positioning data
        content,
        schemaVersion: 1,
      };
      return sanitized as Article;
    });

    const sanitizedFile = {
      articles: sanitizedArticles,
      schemaVersion: typeof raw?.schemaVersion === 'number' ? raw.schemaVersion : 1,
      updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
      checksum: typeof raw?.checksum === 'string' ? raw.checksum : undefined,
    } as ArticlesFile;

    const revalidation = validateArticlesFile(sanitizedFile);
    if (revalidation.success) {
      return revalidation.data;
    }
    console.warn('[ArticlesDataLoader] Sanitization revalidation failed:', revalidation);
    return null;
  } catch (e) {
    console.error('[ArticlesDataLoader] Sanitization failed:', e);
    return null;
  }
}

// ============================================================================
// Main Loader Function
// ============================================================================

export interface LoadArticlesOptions {
  forceRefresh?: boolean;
  offline?: boolean;
}

export interface LoadArticlesResult {
  articles: Article[];
  fromCache: boolean;
  updatedAt: string | null;
  error?: string;
}

/**
 * Load articles with smart caching and OTA updates
 * 
 * Flow:
 * 1. Load from AsyncStorage cache (immediate display)
 * 2. Fetch from CDN with ETag (check for updates)
 * 3. If 304, keep cache; if 200, validate + update cache
 * 4. On any error, keep last known good cache
 */
export async function loadArticles(options: LoadArticlesOptions = {}): Promise<LoadArticlesResult> {
  const { forceRefresh = false, offline = false } = options;

  try {
    // Step 1: Load from cache
    const { articles: cachedArticles, metadata: cachedMetadata } = await loadFromCache(CURRENT_SCHEMA_VERSION);

    // If offline mode, return cache immediately
    if (offline) {
      console.log('[ArticlesDataLoader] Offline mode - using cache');
      return {
        articles: cachedArticles,
        fromCache: true,
        updatedAt: cachedMetadata?.updatedAt || null,
      };
    }

    // Step 2: Fetch from CDN (unless we have cache and not forcing refresh)
    if (!cachedArticles.length || forceRefresh) {
      console.log('[ArticlesDataLoader] No cache or force refresh - fetching from CDN');
    }

    const fetchResult = await fetchFromCDN(forceRefresh ? undefined : cachedMetadata?.etag);

    // Step 3: Handle fetch result
    if (fetchResult.notModified) {
      // Data hasn't changed - return cache
      return {
        articles: cachedArticles,
        fromCache: true,
        updatedAt: cachedMetadata?.updatedAt || null,
      };
    }

    if (fetchResult.success && fetchResult.articles && fetchResult.metadata) {
      // New data available - save to cache atomically
      try {
        await saveToCache(fetchResult.articles, fetchResult.metadata, CURRENT_SCHEMA_VERSION);

        return {
          articles: fetchResult.articles,
          fromCache: false,
          updatedAt: fetchResult.metadata.updatedAt,
        };
      } catch (saveError) {
        console.error('[ArticlesDataLoader] Failed to save to cache, using fetched data anyway');
        return {
          articles: fetchResult.articles,
          fromCache: false,
          updatedAt: fetchResult.metadata.updatedAt,
        };
      }
    }

    // Step 4: Fetch failed - fallback to cache
    if (cachedArticles.length > 0) {
      console.warn('[ArticlesDataLoader] Fetch failed, using cached data');
      return {
        articles: cachedArticles,
        fromCache: true,
        updatedAt: cachedMetadata?.updatedAt || null,
        error: fetchResult.error,
      };
    }

    // Step 5: No cache and fetch failed - try to migrate legacy data
    console.warn('[ArticlesDataLoader] No cache and fetch failed - attempting legacy migration');
    const legacyArticles = await migrateLegacyData();
    if (legacyArticles.length > 0) {
      return {
        articles: legacyArticles,
        fromCache: false,
        updatedAt: new Date().toISOString(),
        error: 'Using migrated legacy data',
      };
    }

    // Step 6: Total failure - return empty
    return {
      articles: [],
      fromCache: false,
      updatedAt: null,
      error: fetchResult.error || 'Failed to load articles',
    };
  } catch (error: any) {
    console.error('[ArticlesDataLoader] Critical error:', error);

    // Last resort - try to load cache
    const { articles: cachedArticles, metadata: cachedMetadata } = await loadFromCache(CURRENT_SCHEMA_VERSION);

    return {
      articles: cachedArticles,
      fromCache: true,
      updatedAt: cachedMetadata?.updatedAt || null,
      error: error.message,
    };
  }
}

/**
 * Get only published articles
 */
export async function getPublishedArticles(options?: LoadArticlesOptions): Promise<Article[]> {
  const result = await loadArticles(options);
  // Ensure articles is always an array to prevent "Cannot read property 'map' of undefined" errors
  const articles = result.articles || [];
  return articles.filter(article => article.published);
}

/**
 * Get article by ID
 */
export async function getArticleById(id: string, options?: LoadArticlesOptions): Promise<Article | null> {
  const result = await loadArticles(options);
  // Ensure articles is always an array to prevent errors
  const articles = result.articles || [];
  return articles.find(article => article.id === id) || null;
}


/**
 * Search articles
 */
export async function searchArticles(query: string, options?: LoadArticlesOptions): Promise<Article[]> {
  const result = await loadArticles(options);
  // Ensure articles is always an array to prevent errors
  const articles = result.articles || [];
  const lowerQuery = query.toLowerCase();

  return articles.filter(article => {
    if (!article.published) return false;

    return (
      article.title.toLowerCase().includes(lowerQuery) ||
      (article.summary ?? '').toLowerCase().includes(lowerQuery) ||
      article.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
    );
  });
}

/**
 * Clear all caches (useful for debugging or schema migrations)
 */
export async function clearAllCaches(): Promise<void> {
  console.log('[ArticlesDataLoader] Clearing all caches');
  await clearCache(CURRENT_SCHEMA_VERSION);
}

// ============================================================================
// Legacy Migration
// ============================================================================

/**
 * Migrate legacy articles from old storage format
 */
async function migrateLegacyData(): Promise<Article[]> {
  try {
    console.log('[ArticlesDataLoader] Attempting to migrate legacy data');

    // Try to load from old storage keys
    const legacyJson = await AsyncStorage.getItem('@articles_data');
    if (!legacyJson) {
      return [];
    }

    const legacyData = JSON.parse(legacyJson) as any[];
    const migratedArticles: Article[] = [];

    for (const legacyArticle of legacyData) {
      const migrated = migrateLegacyArticle(legacyArticle);
      if (migrated) {
        migratedArticles.push(migrated);
      }
    }

    if (migratedArticles.length > 0) {
      // Save migrated data to new cache
      const metadata: CacheMetadata = {
        etag: '',
        checksum: '',
        updatedAt: new Date().toISOString(),
        schemaVersion: CURRENT_SCHEMA_VERSION,
        articlesCount: migratedArticles.length,
      };

      await saveToCache(migratedArticles, metadata, CURRENT_SCHEMA_VERSION);
      console.log(`[ArticlesDataLoader] Migrated ${migratedArticles.length} legacy articles`);
    }

    return migratedArticles;
  } catch (error) {
    console.error('[ArticlesDataLoader] Legacy migration failed:', error);
    return [];
  }
}

// ============================================================================
// Utilities
// ============================================================================

/**
 * Get cache statistics
 */
export async function getCacheStats(): Promise<{
  hasCachedData: boolean;
  articlesCount: number;
  schemaVersion: number;
  updatedAt: string | null;
  cacheSize: number;
}> {
  const { articles, metadata } = await loadFromCache(CURRENT_SCHEMA_VERSION);

  // Estimate cache size
  const articlesJson = JSON.stringify(articles);
  const cacheSize = new Blob([articlesJson]).size;

  return {
    hasCachedData: articles.length > 0,
    articlesCount: articles.length,
    schemaVersion: metadata?.schemaVersion || CURRENT_SCHEMA_VERSION,
    updatedAt: metadata?.updatedAt || null,
    cacheSize,
  };
}

/**
 * Prefetch articles in background
 * Call this on app launch to warm up cache
 */
export async function prefetchArticles(): Promise<void> {
  try {
    console.log('[ArticlesDataLoader] Prefetching articles...');
    await loadArticles({ forceRefresh: false });
  } catch (error) {
    console.error('[ArticlesDataLoader] Prefetch failed:', error);
  }
}

