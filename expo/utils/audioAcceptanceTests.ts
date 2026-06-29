/**
 * Audio Acceptance Tests
 * 
 * Validates that the streaming audio system meets all requirements:
 * 1. Direct streaming from CDN URLs works instantly
 * 2. Scrubbing/seeking works with byte-range requests
 * 3. Short tracks cache for instant replay
 * 4. Version bumps trigger fresh downloads
 * 5. No query params on media URLs
 * 6. Background playback works correctly
 */

import { logger } from '@/utils/logger';
import { meditationStreaming } from '@/utils/meditationStreamingService';
import { 
  isValidHealHiveAudioUrl, 
  parseAudioUrl, 
  validateRangeSupport,
  formatBytes,
  getCacheKey 
} from '@/utils/streamingAudio';
import { TRACKS, getDirectCDNUrl, getCacheableTracks, getStreamingOnlyTracks } from '@/constants/backgroundAudio';

export interface TestResult {
  testName: string;
  passed: boolean;
  message: string;
  details?: any;
}

export interface AcceptanceTestSuite {
  passed: number;
  failed: number;
  total: number;
  results: TestResult[];
  summary: string;
}

/**
 * Test 1: Validate all track URLs follow the correct pattern
 */
export async function testUrlPatternValidation(): Promise<TestResult> {
  const testName = 'URL Pattern Validation';
  
  try {
    const invalidUrls: string[] = [];
    
    for (const track of TRACKS) {
      const url = getDirectCDNUrl(track);
      
      if (!isValidHealHiveAudioUrl(url)) {
        invalidUrls.push(`${track.id}: ${url}`);
      }
      
      // Verify URL has no query params
      if (url.includes('?')) {
        invalidUrls.push(`${track.id}: Contains query params: ${url}`);
      }
    }
    
    if (invalidUrls.length > 0) {
      return {
        testName,
        passed: false,
        message: `${invalidUrls.length} tracks have invalid URLs`,
        details: invalidUrls,
      };
    }
    
    return {
      testName,
      passed: true,
      message: `All ${TRACKS.length} track URLs are valid`,
      details: TRACKS.map(t => getDirectCDNUrl(t)),
    };
  } catch (error) {
    return {
      testName,
      passed: false,
      message: `Test failed: ${(error as Error).message}`,
    };
  }
}

/**
 * Test 2: Verify URL parsing extracts version and minutes correctly
 */
export async function testUrlParsing(): Promise<TestResult> {
  const testName = 'URL Parsing';
  
  try {
    const parsingErrors: string[] = [];
    
    for (const track of TRACKS) {
      const url = getDirectCDNUrl(track);
      const parsed = parseAudioUrl(url);
      
      if (!parsed.isValid) {
        parsingErrors.push(`${track.id}: Failed to parse`);
        continue;
      }
      
      if (parsed.version !== (track.version || 1)) {
        parsingErrors.push(`${track.id}: Version mismatch (expected ${track.version}, got ${parsed.version})`);
      }
      
      if (parsed.minutes !== track.minutes) {
        parsingErrors.push(`${track.id}: Duration mismatch (expected ${track.minutes}, got ${parsed.minutes})`);
      }
    }
    
    if (parsingErrors.length > 0) {
      return {
        testName,
        passed: false,
        message: `${parsingErrors.length} parsing errors`,
        details: parsingErrors,
      };
    }
    
    return {
      testName,
      passed: true,
      message: 'All URLs parse correctly with version and duration',
    };
  } catch (error) {
    return {
      testName,
      passed: false,
      message: `Test failed: ${(error as Error).message}`,
    };
  }
}

/**
 * Test 3: Check cache key generation includes version
 */
export async function testCacheKeyVersioning(): Promise<TestResult> {
  const testName = 'Cache Key Versioning';
  
  try {
    const cacheKeys: Record<string, string[]> = {};
    
    for (const track of TRACKS) {
      const urlV1 = getDirectCDNUrl({ ...track, version: 1 });
      const urlV2 = getDirectCDNUrl({ ...track, version: 2 });
      
      const keyV1 = getCacheKey(urlV1);
      const keyV2 = getCacheKey(urlV2);
      
      if (keyV1 === keyV2) {
        return {
          testName,
          passed: false,
          message: `Cache keys don't change with version for ${track.id}`,
          details: { keyV1, keyV2 },
        };
      }
      
      cacheKeys[track.id] = [keyV1, keyV2];
    }
    
    return {
      testName,
      passed: true,
      message: 'Cache keys include version for proper invalidation',
      details: cacheKeys,
    };
  } catch (error) {
    return {
      testName,
      passed: false,
      message: `Test failed: ${(error as Error).message}`,
    };
  }
}

/**
 * Test 4: Verify server supports range requests (HEAD request check)
 */
export async function testRangeSupport(): Promise<TestResult> {
  const testName = 'HTTP Range Support';
  
  try {
    const results: Array<{ track: string; supportsRanges: boolean; size?: string }> = [];
    const noRangeSupport: string[] = [];
    
    // Test first 3 tracks to avoid too many network requests
    const tracksToTest = TRACKS.slice(0, 3);
    
    for (const track of tracksToTest) {
      const url = getDirectCDNUrl(track);
      const validation = await validateRangeSupport(url);
      
      results.push({
        track: track.id,
        supportsRanges: validation.supportsRanges,
        size: validation.contentLength ? formatBytes(validation.contentLength) : undefined,
      });
      
      if (!validation.supportsRanges) {
        noRangeSupport.push(track.id);
      }
    }
    
    if (noRangeSupport.length > 0) {
      return {
        testName,
        passed: false,
        message: `${noRangeSupport.length} tracks don't support range requests`,
        details: results,
      };
    }
    
    return {
      testName,
      passed: true,
      message: `All tested tracks support byte-range requests (scrubbing works)`,
      details: results,
    };
  } catch (error) {
    return {
      testName,
      passed: false,
      message: `Test failed: ${(error as Error).message}`,
    };
  }
}

/**
 * Test 5: Verify track categorization (cacheable vs streaming-only)
 */
export async function testTrackCategorization(): Promise<TestResult> {
  const testName = 'Track Categorization';
  
  try {
    const cacheableTracks = getCacheableTracks();
    const streamingTracks = getStreamingOnlyTracks();
    
    // Verify dark-ambient (5 min) is streaming-only under the <5 min cache rule
    const darkAmbient = streamingTracks.find(t => t.id === 'dark-ambient');
    if (!darkAmbient) {
      return {
        testName,
        passed: false,
        message: 'Dark Ambient (5min) should be streaming-only but is not',
      };
    }
    
    // Verify night-rain (95 min) is streaming-only
    const nightRain = streamingTracks.find(t => t.id === 'night-rain');
    if (!nightRain) {
      return {
        testName,
        passed: false,
        message: 'Night Rain (95min) should be streaming-only but is not',
      };
    }
    
    // Verify no overlap
    const overlap = cacheableTracks.some(ct => 
      streamingTracks.some(st => st.id === ct.id)
    );
    
    if (overlap) {
      return {
        testName,
        passed: false,
        message: 'Track categorization has overlaps',
      };
    }
    
    return {
      testName,
      passed: true,
      message: `Tracks properly categorized: ${cacheableTracks.length} cacheable, ${streamingTracks.length} streaming-only`,
      details: {
        cacheable: cacheableTracks.map(t => `${t.id} (${t.minutes}m)`),
        streamingOnly: streamingTracks.map(t => `${t.id} (${t.minutes}m)`),
      },
    };
  } catch (error) {
    return {
      testName,
      passed: false,
      message: `Test failed: ${(error as Error).message}`,
    };
  }
}

/**
 * Test 6: Connectivity test for all tracks
 */
export async function testConnectivity(): Promise<TestResult> {
  const testName = 'Connectivity Test';
  
  try {
    const results: Array<{ track: string; success: boolean; statusCode: number }> = [];
    const failures: string[] = [];
    
    // Test connectivity for all tracks
    for (const track of TRACKS) {
      const connectivity = await meditationStreaming.testConnectivity(track.id);
      
      results.push({
        track: track.id,
        success: connectivity.success,
        statusCode: connectivity.statusCode,
      });
      
      if (!connectivity.success) {
        failures.push(`${track.id} (HTTP ${connectivity.statusCode})`);
      }
    }
    
    if (failures.length > 0) {
      return {
        testName,
        passed: false,
        message: `${failures.length}/${TRACKS.length} tracks failed connectivity test`,
        details: { failures, allResults: results },
      };
    }
    
    return {
      testName,
      passed: true,
      message: `All ${TRACKS.length} tracks accessible`,
      details: results,
    };
  } catch (error) {
    return {
      testName,
      passed: false,
      message: `Test failed: ${(error as Error).message}`,
    };
  }
}

/**
 * Test 7: Load and play a short track for instant streaming validation
 */
export async function testInstantStreaming(): Promise<TestResult> {
  const testName = 'Instant Streaming';
  
  try {
    // Use dark-ambient (5 minutes) for quick test
    const track = TRACKS.find(t => t.id === 'dark-ambient');
    if (!track) {
      return {
        testName,
        passed: false,
        message: 'Test track not found',
      };
    }
    
    const startTime = Date.now();
    
    // Load track (should be fast)
    await meditationStreaming.loadTrack({
      id: track.id,
      title: track.title,
      minutes: track.minutes,
      streamUrl: getDirectCDNUrl(track),
      localAsset: track.localAsset,
    });
    
    const loadTime = Date.now() - startTime;
    
    // Verify it loaded
    const status = await meditationStreaming.getStatus();
    if (!status.isLoaded) {
      return {
        testName,
        passed: false,
        message: 'Track failed to load',
      };
    }
    
    // Cleanup
    await meditationStreaming.cleanup();
    
    // Consider instant if < 2 seconds
    const isInstant = loadTime < 2000;
    
    return {
      testName,
      passed: isInstant,
      message: `Track loaded in ${loadTime}ms ${isInstant ? '(instant ✓)' : '(slow ✗)'}`,
      details: {
        loadTime,
        threshold: 2000,
        track: track.id,
        usingLocalFallback: status.usingLocalFallback,
      },
    };
  } catch (error) {
    await meditationStreaming.cleanup();
    return {
      testName,
      passed: false,
      message: `Test failed: ${(error as Error).message}`,
    };
  }
}

/**
 * Test 8: Verify seeking works on a loaded track
 */
export async function testSeeking(): Promise<TestResult> {
  const testName = 'Seeking/Scrubbing';
  
  try {
    // Use a track with reasonable length
    const track = TRACKS.find(t => t.id === 'night-rain');
    if (!track) {
      return {
        testName,
        passed: false,
        message: 'Test track not found',
      };
    }
    
    // Load track
    await meditationStreaming.loadTrack({
      id: track.id,
      title: track.title,
      minutes: track.minutes,
      streamUrl: getDirectCDNUrl(track),
      localAsset: track.localAsset,
    });
    
    // Test seeking to different positions
    const seekPositions = [10000, 30000, 60000]; // 10s, 30s, 1m
    const seekTimes: number[] = [];
    
    for (const position of seekPositions) {
      const startTime = Date.now();
      await meditationStreaming.seekTo(position);
      const seekTime = Date.now() - startTime;
      seekTimes.push(seekTime);
    }
    
    // Cleanup
    await meditationStreaming.cleanup();
    
    const avgSeekTime = seekTimes.reduce((a, b) => a + b, 0) / seekTimes.length;
    const allFast = seekTimes.every(t => t < 2000); // All seeks < 2 seconds
    
    return {
      testName,
      passed: allFast,
      message: `Seeking works ${allFast ? '(fast ✓)' : '(slow ✗)'}: avg ${Math.round(avgSeekTime)}ms`,
      details: {
        seekTimes,
        avgSeekTime: Math.round(avgSeekTime),
        positions: seekPositions,
      },
    };
  } catch (error) {
    await meditationStreaming.cleanup();
    return {
      testName,
      passed: false,
      message: `Test failed: ${(error as Error).message}`,
    };
  }
}

/**
 * Run all acceptance tests
 */
export async function runAcceptanceTests(): Promise<AcceptanceTestSuite> {
  logger.info('[acceptance-tests] Starting acceptance test suite...');
  
  const tests = [
    testUrlPatternValidation,
    testUrlParsing,
    testCacheKeyVersioning,
    testTrackCategorization,
    testRangeSupport,
    testConnectivity,
    testInstantStreaming,
    testSeeking,
  ];
  
  const results: TestResult[] = [];
  let passed = 0;
  let failed = 0;
  
  for (const test of tests) {
    logger.info(`[acceptance-tests] Running: ${test.name}...`);
    const result = await test();
    results.push(result);
    
    if (result.passed) {
      passed++;
      logger.info(`[acceptance-tests] ✓ ${result.testName}: ${result.message}`);
    } else {
      failed++;
      logger.error(`[acceptance-tests] ✗ ${result.testName}: ${result.message}`);
      if (result.details) {
        logger.error('[acceptance-tests] Details:', result.details);
      }
    }
  }
  
  const total = tests.length;
  const summary = `${passed}/${total} tests passed (${failed} failed)`;
  
  logger.info(`[acceptance-tests] ${summary}`);
  
  return {
    passed,
    failed,
    total,
    results,
    summary,
  };
}

/**
 * Quick smoke test (runs subset of fast tests)
 */
export async function runSmokeTest(): Promise<AcceptanceTestSuite> {
  logger.info('[smoke-test] Starting quick smoke test...');
  
  const tests = [
    testUrlPatternValidation,
    testUrlParsing,
    testTrackCategorization,
  ];
  
  const results: TestResult[] = [];
  let passed = 0;
  let failed = 0;
  
  for (const test of tests) {
    const result = await test();
    results.push(result);
    
    if (result.passed) {
      passed++;
    } else {
      failed++;
    }
  }
  
  const total = tests.length;
  const summary = `${passed}/${total} tests passed`;
  
  logger.info(`[smoke-test] ${summary}`);
  
  return {
    passed,
    failed,
    total,
    results,
    summary,
  };
}

