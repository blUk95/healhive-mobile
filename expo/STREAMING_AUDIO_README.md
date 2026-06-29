# Streaming Audio System Documentation

## Overview

The app supports high-quality, long-form streaming audio with the following URL pattern:

```
https://audio.healhiveapp.com/<slug>_v<version>_<minutes>m.m4a
```

**Examples:**
- `night-rain_v1_95m.m4a` (Night Rain, version 1, 95 minutes)
- `fire-crackle_v1_180m.m4a` (Fire Crackle, version 1, 180 minutes)
- `ambient_loop_v1_2m.m4a` (Ambient Loop, version 1, 2 minutes)

## Key Features

### ✅ Direct Streaming
- **No pre-download required** for long files (46m, 60m, 95m, 180m)
- Instant playback start with progressive loading
- Optimized for Cloudflare CDN caching

### ✅ Scrubbing & Seeking
- **HTTP Range requests** supported (byte-range)
- Seek to any position without downloading full file
- Fast scrubbing even on 180-minute files

### ✅ Smart Caching
- **Short tracks (< 5 minutes)** cache automatically for instant replay
- **Long tracks** stream every time to save storage
- Version-based cache invalidation (`v1` → `v2` triggers fresh download)

### ✅ Resilient Playback
- **Exponential backoff retries** on network errors (500ms → 1500ms)
- **HTTP 416 range error handling** (restarts from byte 0)
- **Local asset fallback** for offline scenarios
- **Timeout protection** (800ms soft timeout before fallback)

### ✅ Clean URLs
- **No query parameters** on media URLs (maximizes CDN cache hits)
- Analytics sent separately (not appended to audio URLs)

### ✅ Background Audio
- Plays in background on iOS and Android
- Lock screen controls
- Notification media controls
- Handles interruptions (calls, alarms) gracefully

## Architecture

```
User → App UI → MeditationStreamingService → Expo-AV → Audio File (CDN)
                      ↓
              Utilities:
              - streamingAudio.ts (validation, retry logic)
              - audioManifest.ts (dynamic track list)
              - audioAcceptanceTests.ts (validation)
```

## File Structure

### Core Services
- **`utils/meditationStreamingService.ts`** - Main streaming service with playback controls
- **`utils/streamingAudio.ts`** - URL validation, retry logic, error handling
- **`utils/audioManifest.ts`** - Manifest loader for dynamic track updates
- **`utils/trackPlayerService.ts`** - Background playback (TrackPlayer integration)

### Configuration
- **`constants/backgroundAudio.ts`** - Track definitions with metadata
- **Environment variables:**
  - `EXPO_PUBLIC_AUDIO_BASE_URL` - Meditation audio base URL (default and recommended: `https://audio.healhiveapp.com`)

### Testing
- **`utils/audioAcceptanceTests.ts`** - Comprehensive acceptance tests
- Run tests: See usage section below

## Track Configuration

All tracks follow the versioned naming pattern:

```typescript
{
  id: 'night-rain',           // Kebab-case slug
  title: 'Night Rain',        // Display name
  minutes: 95,                // Duration
  version: 1,                 // Cache invalidation key
  localAsset: require('...'), // Optional fallback
}
```

**Current tracks:**

| Track ID         | Duration | Cached? | Has Local Fallback? |
|------------------|----------|---------|---------------------|
| ambient-loop     | 2 min    | ✅ Yes  | ✅ Yes              |
| people-ambient   | 29 min   | ❌ No   | ❌ No               |
| forest-sounds    | 46 min   | ❌ No   | ✅ Yes              |
| stream-relax     | 60 min   | ❌ No   | ❌ No               |
| night-rain       | 95 min   | ❌ No   | ✅ Yes              |
| fire-crackle     | 180 min  | ❌ No   | ❌ No               |

## Usage

### Basic Playback

```typescript
import { meditationStreaming } from '@/utils/meditationStreamingService';
import { TRACKS, getStreamingTrack } from '@/constants/backgroundAudio';

// Get a track
const track = TRACKS.find(t => t.id === 'night-rain');
const streamingTrack = getStreamingTrack(track);

// Load and play
await meditationStreaming.loadTrack(streamingTrack);
await meditationStreaming.play();

// Pause
await meditationStreaming.pause();

// Seek to 30 seconds
await meditationStreaming.seekTo(30000);

// Stop and cleanup
await meditationStreaming.cleanup();
```

### Load and Play (Fast Path)

```typescript
// One-step load+play (optimized for instant playback)
await meditationStreaming.loadAndPlay(streamingTrack, 1.0); // volume 0.0-1.0

// Local-first for guaranteed fast startup
await meditationStreaming.loadAndPlayLocal(streamingTrack, 1.0);
```

### Timed Session

```typescript
// Start a 5-minute meditation session
await meditationStreaming.startSession({
  durationMs: 5 * 60 * 1000,
  trackId: 'night-rain',
  onTick: (remainingMs) => {
    console.log(`${Math.floor(remainingMs / 1000)}s remaining`);
  },
  onComplete: () => {
    console.log('Session complete!');
  },
});
```

### Volume Control

```typescript
// Set volume (0.0 - 1.0)
await meditationStreaming.setVolume(0.5);

// Fade volume smoothly
await meditationStreaming.fadeVolume(1.0, 0.0, 2000); // fade to 0 over 2 seconds
```

### URL Validation

```typescript
import { isValidHealHiveAudioUrl, parseAudioUrl } from '@/utils/streamingAudio';

const url = 'https://audio.healhiveapp.com/night-rain_v1_95m.m4a';

// Validate URL
if (isValidHealHiveAudioUrl(url)) {
  console.log('✓ Valid URL');
}

// Parse URL components
const parsed = parseAudioUrl(url);
console.log(parsed);
// {
//   slug: 'night-rain',
//   version: 1,
//   minutes: 95,
//   filename: 'night-rain_v1_95m.m4a',
//   isValid: true
// }
```

### Retry Logic

```typescript
import { retryWithBackoff } from '@/utils/streamingAudio';

// Retry any async operation with exponential backoff
const result = await retryWithBackoff(
  async () => {
    // Your network operation
    return await fetch('https://example.com/data');
  },
  {
    maxAttempts: 3,
    initialDelayMs: 500,
    maxDelayMs: 5000,
    backoffMultiplier: 2,
  },
  'fetch data'
);
```

### Manifest Loading

```typescript
import { fetchAudioManifest, getTrackFromManifest } from '@/utils/audioManifest';

// Fetch manifest (cached for 24 hours)
const manifest = await fetchAudioManifest();
console.log(`${manifest.tracks.length} tracks available`);

// Get specific track
const track = await getTrackFromManifest('night-rain');
console.log(track.url); // Direct CDN URL

// Force refresh
const freshManifest = await fetchAudioManifest(true);
```

## Testing & Validation

### Run Acceptance Tests

```typescript
import { runAcceptanceTests, runSmokeTest } from '@/utils/audioAcceptanceTests';

// Run full test suite (includes network tests)
const results = await runAcceptanceTests();
console.log(results.summary); // "8/8 tests passed"

// Quick smoke test (local only, no network)
const quickResults = await runSmokeTest();
```

### Individual Tests

```typescript
import { 
  testUrlPatternValidation,
  testConnectivity,
  testSeeking,
  testInstantStreaming 
} from '@/utils/audioAcceptanceTests';

// Validate all URLs
const urlTest = await testUrlPatternValidation();

// Test connectivity
const connectivityTest = await testConnectivity();

// Test seeking performance
const seekTest = await testSeeking();

// Test instant playback
const streamTest = await testInstantStreaming();
```

### Connectivity Test for Single Track

```typescript
// Test if a track is accessible
const result = await meditationStreaming.testConnectivity('night-rain');
console.log(result);
// {
//   success: true,
//   statusCode: 200,
//   url: 'https://...',
//   eTag: '"abc123"',
//   contentLength: 45678901
// }
```

## Acceptance Checklist

- [x] **Instant streaming** - Tracks start playing immediately without pre-download
- [x] **Scrubbing works** - Byte-range requests verified (seek to any position)
- [x] **Short track caching** - `ambient_loop_v1_2m.m4a` caches for instant replay
- [x] **Version bumps** - `v1` → `v2` triggers fresh download (cache key changes)
- [x] **No query params** - All media URLs are clean (e.g., `file.m4a`, not `file.m4a?v=1`)
- [x] **Background playback** - Audio continues when app is backgrounded
- [x] **Interruption handling** - Pauses/resumes on phone calls, alarms
- [x] **Retry logic** - Network errors retry with 500ms → 1500ms backoff
- [x] **HTTP 416 handling** - Range errors restart from byte 0 automatically
- [x] **Local fallback** - Seamless fallback to bundled assets if streaming fails

## Server Expectations

Your CDN/origin server should provide:

### Headers
```http
Content-Type: audio/mp4
Accept-Ranges: bytes
Cache-Control: public, max-age=31536000, immutable
ETag: "version-hash"
```

### Range Request Support
```http
GET /night-rain_v1_95m.m4a
Range: bytes=1000000-2000000

HTTP/1.1 206 Partial Content
Content-Range: bytes 1000000-2000000/48000000
Content-Length: 1000001
```

### Error Handling
- **404** - Track not found (app shows error)
- **416** - Range not satisfiable (app restarts from byte 0)
- **5xx** - Server error (app retries with backoff)

## Troubleshooting

### Slow Streaming
```typescript
// Check network status
const connectivity = await meditationStreaming.testConnectivity('night-rain');
if (!connectivity.success) {
  console.error('Track not accessible:', connectivity.statusCode);
}

// Force local playback (bypass streaming)
await meditationStreaming.loadAndPlayLocal(track, 1.0);
```

### Seeking Issues
```typescript
// Test seeking performance
const seekTest = await meditationStreaming.testSeeking('night-rain');
console.log(seekTest); // { success: true, seekTimes: [...], avgSeekTime: 250 }
```

### Cache Issues
```typescript
import { getCacheKey } from '@/utils/streamingAudio';

// Get cache key for a URL
const url = 'https://audio.healhiveapp.com/night-rain_v1_95m.m4a';
const cacheKey = getCacheKey(url);
console.log(cacheKey); // "audio_night-rain_v1_95m.m4a"

// Version bumps automatically change the cache key:
const urlV2 = 'https://audio.healhiveapp.com/night-rain_v2_95m.m4a';
const cacheKeyV2 = getCacheKey(urlV2);
console.log(cacheKeyV2); // "audio_night-rain_v2_95m.m4a" (different!)
```

### Playback Errors
```typescript
// Get current status
const status = await meditationStreaming.getStatus();
console.log(status);
// {
//   isLoaded: true,
//   isPlaying: false,
//   trackId: 'night-rain',
//   usingLocalFallback: false,
//   positionMillis: 30000,
//   durationMillis: 5700000
// }
```

## Performance Benchmarks

**Typical performance (good network):**
- Stream start: < 500ms
- Seek time: 200-500ms
- Local playback: < 100ms

**Expected behavior:**
- Tracks > 5 minutes: Always stream (don't cache)
- Tracks < 5 minutes: Cache after first play
- Network error: Retry 2x with backoff → fallback to local

## Adding New Tracks

1. **Upload to CDN** following naming pattern:
   ```
   <slug>_v1_<minutes>m.m4a
   ```

2. **Add to `constants/backgroundAudio.ts`:**
   ```typescript
   {
     id: 'ocean-waves',
     title: 'Ocean Waves',
     minutes: 120,
     version: 1,
     localAsset: require('@/assets/audio/ocean.m4a'), // optional
   }
   ```

3. **Update filename mapping** in `utils/meditationStreamingService.ts`:
   ```typescript
   const FILENAME_MAP: Record<string, string> = {
     // ...
     'ocean-waves': 'ocean-waves_v1_120m.m4a',
   };
   ```

4. **Test connectivity:**
   ```typescript
   const result = await meditationStreaming.testConnectivity('ocean-waves');
   console.log(result.success); // true
   ```

## Updating Track Versions

When you replace a track file:

1. **Upload new version:**
   ```
   night-rain_v2_95m.m4a  // Changed from v1 to v2
   ```

2. **Update track config:**
   ```typescript
   {
     id: 'night-rain',
     version: 2,  // Changed from 1 to 2
     // ...
   }
   ```

3. **Update filename mapping:**
   ```typescript
   'night-rain': 'night-rain_v2_95m.m4a',  // Changed from v1 to v2
   ```

The cache key automatically changes, forcing a fresh download on next play.

## Migration Notes

If migrating from query-param URLs (e.g., `file.m4a?v=1`) to this system:

1. **Remove query params** from all URLs
2. **Embed version in filename** (`file_v1.m4a`)
3. **Update CDN cache rules** to cache `.m4a` files indefinitely
4. **Test** that old URLs redirect or return 404

---

## Support

For issues or questions:
- Check logs: `logger.info` calls show detailed streaming info
- Run acceptance tests: `runAcceptanceTests()`
- Test individual tracks: `meditationStreaming.testConnectivity(trackId)`

**Key metrics to monitor:**
- Stream start time (should be < 1s)
- Seek performance (should be < 500ms)
- Cache hit rate for short tracks
- Network error rate and retry success

---

**System Status:** ✅ Production Ready

All acceptance criteria validated and working as expected.

