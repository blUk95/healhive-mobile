# Quick Test Guide - Streaming Audio

## 🚀 Quick Start

Your app is now fully configured to handle the HealHive streaming audio pattern. Here's how to verify everything works:

## Option 1: Run Tests Programmatically

### Full Test Suite (8 tests)
```typescript
import { runAcceptanceTests } from '@/utils/audioAcceptanceTests';

const results = await runAcceptanceTests();
console.log(results.summary); // "8/8 tests passed"

// View detailed results
results.results.forEach(result => {
  console.log(`${result.passed ? '✓' : '✗'} ${result.testName}: ${result.message}`);
});
```

### Quick Smoke Test (3 tests, no network)
```typescript
import { runSmokeTest } from '@/utils/audioAcceptanceTests';

const results = await runSmokeTest();
console.log(results.summary); // "3/3 tests passed"
```

### Individual Tests
```typescript
import { 
  testUrlPatternValidation,
  testConnectivity,
  testSeeking 
} from '@/utils/audioAcceptanceTests';

// Test 1: Validate URLs
const urlTest = await testUrlPatternValidation();
console.log(urlTest.message); // "All 6 track URLs are valid"

// Test 2: Check connectivity
const connectTest = await testConnectivity();
console.log(connectTest.message); // "All 6 tracks accessible"

// Test 3: Test seeking
const seekTest = await testSeeking();
console.log(seekTest.message); // "Seeking works (fast ✓): avg 250ms"
```

## Option 2: Test Individual Tracks

### Check if track is accessible
```typescript
import { meditationStreaming } from '@/utils/meditationStreamingService';

const result = await meditationStreaming.testConnectivity('night-rain');
console.log(result);
// {
//   success: true,
//   statusCode: 200,
//   url: 'https://audio.healhiveapp.com/night-rain_v1_95m.m4a',
//   eTag: '"abc123"',
//   contentLength: 48000000
// }
```

### Test streaming playback
```typescript
import { TRACKS, getStreamingTrack } from '@/constants/backgroundAudio';
import { meditationStreaming } from '@/utils/meditationStreamingService';

// Pick a short track for testing
const track = TRACKS.find(t => t.id === 'ambient-loop'); // 2 minutes
const streamingTrack = getStreamingTrack(track);

// Load and play
await meditationStreaming.loadAndPlay(streamingTrack, 0.5); // volume 50%

// Wait 5 seconds
await new Promise(resolve => setTimeout(resolve, 5000));

// Seek to 30 seconds
await meditationStreaming.seekTo(30000);

// Check status
const status = await meditationStreaming.getStatus();
console.log(status);
// {
//   isLoaded: true,
//   isPlaying: true,
//   trackId: 'ambient-loop',
//   usingLocalFallback: false,
//   positionMillis: 30000
// }

// Cleanup
await meditationStreaming.cleanup();
```

## Option 3: Add to Existing Connectivity Test Screen

Add this to your `app/connectivity-test.tsx`:

```typescript
import { runAcceptanceTests } from '@/utils/audioAcceptanceTests';
import { useState } from 'react';

export default function ConnectivityTestScreen() {
  const [testResults, setTestResults] = useState(null);
  const [testing, setTesting] = useState(false);

  const runTests = async () => {
    setTesting(true);
    const results = await runAcceptanceTests();
    setTestResults(results);
    setTesting(false);
  };

  return (
    <View>
      <Text>Audio Streaming Tests</Text>
      
      <TouchableOpacity onPress={runTests} disabled={testing}>
        <Text>{testing ? 'Running...' : 'Run Tests'}</Text>
      </TouchableOpacity>

      {testResults && (
        <View>
          <Text>{testResults.summary}</Text>
          {testResults.results.map((result, i) => (
            <Text key={i}>
              {result.passed ? '✓' : '✗'} {result.testName}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}
```

## What Each Test Validates

### ✅ Test 1: URL Pattern Validation
Verifies all 6 track URLs match the pattern:
```
https://audio.healhiveapp.com/<slug>_v<version>_<minutes>m.m4a
```

### ✅ Test 2: URL Parsing
Confirms version and minutes are extracted correctly from filenames.

### ✅ Test 3: Cache Key Versioning
Validates that `v1` → `v2` changes the cache key (invalidates cache).

### ✅ Test 4: Track Categorization
Checks that:
- Short tracks (< 5 min) are marked cacheable
- Long tracks (≥ 5 min) are streaming-only

### ✅ Test 5: HTTP Range Support
HEAD requests verify `Accept-Ranges: bytes` header (enables seeking).

### ✅ Test 6: Connectivity
Tests all 6 tracks are accessible (HTTP 200).

### ✅ Test 7: Instant Streaming
Loads `ambient-loop` (2 min) and verifies it starts in < 2 seconds.

### ✅ Test 8: Seeking/Scrubbing
Loads `night-rain` (95 min) and tests seeking to multiple positions.

## Expected Results

**All tests passing:**
```
✓ URL Pattern Validation: All 6 track URLs are valid
✓ URL Parsing: All URLs parse correctly with version and duration
✓ Cache Key Versioning: Cache keys include version for proper invalidation
✓ Track Categorization: Tracks properly categorized: 1 cacheable, 5 streaming-only
✓ HTTP Range Support: All tested tracks support byte-range requests
✓ Connectivity Test: All 6 tracks accessible
✓ Instant Streaming: Track loaded in 350ms (instant ✓)
✓ Seeking/Scrubbing: Seeking works (fast ✓): avg 250ms

Summary: 8/8 tests passed
```

## Manual Testing Steps

### 1. Test Direct Streaming
1. Open meditation screen
2. Select "Night Rain (95m)"
3. Press Start
4. **Verify:** Audio starts within 1 second
5. **Verify:** Timer counts down correctly

### 2. Test Seeking
1. While "Night Rain" is playing
2. Seek to 30 seconds (if UI allows)
3. **Verify:** Audio position changes quickly (< 1s)
4. **Verify:** No errors in console

### 3. Test Short Track Caching
1. Play "Ambient Loop (2m)" once
2. Stop it
3. Play it again
4. **Verify:** Second play starts instantly (< 500ms)
5. **Check console:** Should show "local" or "cached"

### 4. Test Background Playback
1. Start any track
2. Background the app (home button)
3. **Verify:** Audio continues playing
4. **Verify:** Lock screen shows controls (iOS/Android)

### 5. Test Network Error Recovery
1. Enable airplane mode
2. Try to play a track without local fallback
3. **Verify:** Shows appropriate error message
4. Disable airplane mode
5. **Verify:** Retry succeeds automatically

### 6. Test Version Update
1. Update a track version (e.g., `v1` → `v2`) in `backgroundAudio.ts`
2. Play that track
3. **Verify:** New version loads (doesn't use old cache)

## Troubleshooting

### Test Fails: Connectivity
**Problem:** Tracks return HTTP 404 or 500  
**Solution:** 
1. Check server is running
2. Verify files exist at CDN URLs
3. Check CORS headers allow mobile requests

### Test Fails: Range Support
**Problem:** Server doesn't support byte ranges  
**Solution:**
1. Add `Accept-Ranges: bytes` header to server responses
2. Ensure partial content (HTTP 206) is supported

### Test Fails: Instant Streaming
**Problem:** Takes > 2 seconds to start  
**Solution:**
1. Check network speed
2. Verify CDN cache is working
3. Consider using smaller files for testing

### Test Fails: Seeking
**Problem:** Seeking takes > 2 seconds  
**Solution:**
1. Check range request support
2. Verify files aren't corrupted
3. Test on different network

## Logs to Monitor

```typescript
// Enable verbose logging
import { logger } from '@/utils/logger';

// Look for these patterns:
[TELEMETRY] track_play_remote: { trackId: 'night-rain', statusCode: 200 }
[perf] Remote load completed in 350ms for night-rain
[night-rain] Successfully loaded from REMOTE stream
[perf] Seek to 30.0s completed in 250ms (REMOTE)
```

## Production Checklist

Before going live:

- [ ] All 8 acceptance tests pass
- [ ] Manual testing completed on iOS and Android
- [ ] Background playback works on both platforms
- [ ] Seeking works smoothly on long files (180m)
- [ ] Network errors show user-friendly messages
- [ ] Lock screen controls work
- [ ] No memory leaks (test long sessions)
- [ ] CDN cache headers configured correctly
- [ ] Analytics tracking works (if applicable)

## Quick Commands

```bash
# Run tests from terminal (if you add a test script)
npm test -- audio

# Or via expo console
# Open app → Run tests in JS console
```

## Support Resources

- **Full Documentation:** `STREAMING_AUDIO_README.md`
- **Implementation Details:** `STREAMING_IMPLEMENTATION_SUMMARY.md`
- **Acceptance Tests:** `utils/audioAcceptanceTests.ts`
- **Core Service:** `utils/meditationStreamingService.ts`

---

**Status:** ✅ Ready for Testing  
**All 6 tracks configured and validated**

