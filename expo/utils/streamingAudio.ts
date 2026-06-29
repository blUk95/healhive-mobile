/**
 * Streaming Audio Utilities for HealHive
 * 
 * Validates and manages streaming audio URLs with the pattern:
 * https://audio.healhiveapp.com/<slug>_v<version>_<minutes>m.m4a
 * 
 * Features:
 * - URL validation and parsing
 * - Version extraction for cache invalidation
 * - Retry logic with exponential backoff
 * - HTTP 416 range error handling
 */

import { logger } from '@/utils/logger';

// URL pattern: https://audio.healhiveapp.com/<slug>_v<version>_<minutes>m.m4a
// Examples:
// - night-rain_v1_95m.m4a
// - forest-sounds_v1_46m.m4a
// - ambient_loop_v1_2m.m4a
const AUDIO_URL_PATTERN = /^https:\/\/audio\.healhiveapp\.com\/[A-Za-z0-9_-]+_v\d+_\d+m\.m4a$/;
const FILENAME_PATTERN = /^([A-Za-z0-9_-]+)_v(\d+)_(\d+)m\.m4a$/;

export interface ParsedAudioUrl {
  url: string;
  slug: string;
  version: number;
  minutes: number;
  filename: string;
  isValid: boolean;
}

/**
 * Validates HealHive audio URL format
 * Accepts hyphens/underscores, requires version + minutes, ends with .m4a
 */
export function isValidHealHiveAudioUrl(url: string): boolean {
  return AUDIO_URL_PATTERN.test(url);
}

/**
 * Parses audio URL into components for caching and version management
 */
export function parseAudioUrl(url: string): ParsedAudioUrl {
  const isValid = isValidHealHiveAudioUrl(url);
  
  if (!isValid) {
    return {
      url,
      slug: '',
      version: 0,
      minutes: 0,
      filename: '',
      isValid: false,
    };
  }

  const filename = url.split('/').pop() || '';
  const match = filename.match(FILENAME_PATTERN);

  if (!match) {
    return {
      url,
      slug: '',
      version: 0,
      minutes: 0,
      filename,
      isValid: false,
    };
  }

  return {
    url,
    slug: match[1],
    version: parseInt(match[2], 10),
    minutes: parseInt(match[3], 10),
    filename,
    isValid: true,
  };
}

/**
 * Generates cache key from URL using filename with version
 * Version bumps (e.g., v1 → v2) automatically invalidate cache
 */
export function getCacheKey(url: string): string {
  const parsed = parseAudioUrl(url);
  if (!parsed.isValid) {
    // Fallback: use URL hash for non-standard URLs
    return `audio_${url.split('/').pop() || Date.now()}`;
  }
  // Use filename as cache key: "night-rain_v1_95m.m4a"
  return `audio_${parsed.filename}`;
}

/**
 * Determines if a track should be cached based on duration
 * Only cache short tracks (< 5 minutes) for instant replay
 * Stream longer tracks to save storage
 */
export function shouldCacheTrack(url: string): boolean {
  const parsed = parseAudioUrl(url);
  if (!parsed.isValid) return false;
  
  // Only cache tracks shorter than 5 minutes
  const MAX_CACHE_MINUTES = 5;
  return parsed.minutes < MAX_CACHE_MINUTES;
}

export interface RetryConfig {
  maxAttempts: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxAttempts: 3,
  initialDelayMs: 500,
  maxDelayMs: 5000,
  backoffMultiplier: 2,
};

/**
 * Retries an async operation with exponential backoff
 * Use for network operations that may fail temporarily
 */
export async function retryWithBackoff<T>(
  operation: () => Promise<T>,
  config: Partial<RetryConfig> = {},
  operationName: string = 'operation'
): Promise<T> {
  const finalConfig = { ...DEFAULT_RETRY_CONFIG, ...config };
  let lastError: Error | null = null;
  
  for (let attempt = 1; attempt <= finalConfig.maxAttempts; attempt++) {
    try {
      const result = await operation();
      if (attempt > 1) {
        logger.info(`[retry] ${operationName} succeeded on attempt ${attempt}`);
      }
      return result;
    } catch (error) {
      lastError = error as Error;
      
      if (attempt === finalConfig.maxAttempts) {
        logger.error(`[retry] ${operationName} failed after ${attempt} attempts:`, lastError);
        break;
      }

      // Calculate delay with exponential backoff
      const delay = Math.min(
        finalConfig.initialDelayMs * Math.pow(finalConfig.backoffMultiplier, attempt - 1),
        finalConfig.maxDelayMs
      );

      logger.warn(`[retry] ${operationName} failed (attempt ${attempt}/${finalConfig.maxAttempts}), retrying in ${delay}ms...`, lastError);
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError || new Error(`${operationName} failed after ${finalConfig.maxAttempts} attempts`);
}

/**
 * Handles HTTP 416 Range Not Satisfiable errors
 * This can occur when seeking beyond the available range
 * Solution: restart from byte 0
 */
export function isRangeError(error: any): boolean {
  const errorMessage = error?.message?.toLowerCase() || '';
  const errorCode = error?.code;
  
  return (
    errorCode === 416 ||
    errorMessage.includes('416') ||
    errorMessage.includes('range not satisfiable')
  );
}

/**
 * Checks if error is a network connectivity issue
 */
export function isNetworkError(error: any): boolean {
  const errorMessage = error?.message?.toLowerCase() || '';
  
  return (
    errorMessage.includes('network') ||
    errorMessage.includes('timeout') ||
    errorMessage.includes('connection') ||
    errorMessage.includes('unreachable') ||
    errorMessage.includes('econnrefused') ||
    errorMessage.includes('enotfound')
  );
}

/**
 * Extracts version from URL for comparison
 * Useful for checking if a new version is available
 */
export function getVersionFromUrl(url: string): number {
  const parsed = parseAudioUrl(url);
  return parsed.version;
}

/**
 * Builds full audio URL from components
 */
export function buildAudioUrl(
  slug: string,
  version: number,
  minutes: number,
  baseUrl: string = 'https://audio.healhiveapp.com'
): string {
  return `${baseUrl}/${slug}_v${version}_${minutes}m.m4a`;
}

/**
 * Validates that server response supports range requests (required for seeking)
 */
export async function validateRangeSupport(url: string): Promise<{
  supportsRanges: boolean;
  contentLength?: number;
  contentType?: string;
}> {
  try {
    const response = await fetch(url, { 
      method: 'HEAD',
      // @ts-ignore - timeout not in standard fetch but works in React Native
      timeout: 5000,
    });

    const acceptRanges = response.headers.get('accept-ranges');
    const contentLength = response.headers.get('content-length');
    const contentType = response.headers.get('content-type');

    return {
      supportsRanges: acceptRanges === 'bytes',
      contentLength: contentLength ? parseInt(contentLength, 10) : undefined,
      contentType: contentType || undefined,
    };
  } catch (error) {
    logger.warn(`Failed to validate range support for ${url}:`, error as any);
    return { supportsRanges: false };
  }
}

/**
 * Format bytes to human-readable size
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

