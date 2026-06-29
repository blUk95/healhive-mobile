# Audio Migration Notes

## Current State
The app currently uses `expo-av` for audio playback in:
- Meditation screen (`app/meditation.tsx`) 
- Breathing screen (`app/breathing.tsx`)
- Onboarding music (`hooks/useOnboardingMusic.ts`)

## Important Migration Notice
**expo-av is deprecated and will be removed in Expo SDK 54**

Current version: `expo-av ~15.1.7` on Expo SDK 53.0.22

## Migration Plan
When upgrading to SDK 54+, migrate to:
- `expo-audio` - for audio playback functionality
- `expo-video` - for video functionality (if needed)

## Audio Server Configuration
- Remote audio files are configured to load from `https://audio.healhiveapp.com` (currently unreachable)
- Local fallback audio files are available in `assets/audio/breathing/`
- The app now gracefully falls back to local assets when remote fails

## Files to Update for Migration
1. `app/meditation.tsx` - Main meditation audio player
2. `app/breathing.tsx` - Breathing exercise audio
3. `hooks/useOnboardingMusic.ts` - Background music during onboarding
4. `constants/backgroundAudio.ts` - Audio track configurations

## Testing Notes
- Audio preloading now works with local fallbacks
- Network failures no longer spam console with errors
- All tracks have appropriate local breathing sound alternatives
