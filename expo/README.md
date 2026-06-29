# HealHive

HealHive is a local-first iOS recovery companion. It helps people recovering from
surgery or injury stay grounded through the slow days: track how far you've come,
log your mood, follow your range-of-motion and exercise progress, take a breathing
break, and read calm, practical recovery articles. It's built to feel warm and
unhurried, and to keep your personal recovery data private by design.

## Local-first by design

All personal recovery data — moods, journal entries, surgery/injury dates, and
milestones — lives only on your device in `AsyncStorage`. There are **no accounts,
no backend, and no sync**. Nothing personal leaves the phone.

The only network traffic is read-only content delivery (recovery articles, audio,
and breathing videos served from Cloudflare R2/Workers/Stream) and anonymous,
non-identifying product analytics. No health data or PII is ever transmitted.

## Tech stack

- **React Native** with **Expo SDK 53**
- **Expo Router 5** for file-based navigation
- **Zustand** + **AsyncStorage** for local-first state and persistence
- **TypeScript** throughout
- **Cloudflare R2 / Stream** for content delivery (articles, audio, breathing videos)
- **Jest** and **Detox** for unit and end-to-end testing

## Key features

- **Recovery tracking** — days since surgery/injury with a timeline of progress
- **Mood log** — record daily emotional state and see trends over time
- **ROM tracker** — track range-of-motion progress during recovery
- **Exercise log** — record rehab exercises and sessions
- **Breathing & calm kit** — guided breathing videos and calming audio
- **Articles** — calm, practical recovery content delivered over the air
- **Milestones** — set and complete personal recovery goals

## Running locally

Requirements: Node.js (LTS), the [Expo](https://docs.expo.dev/) toolchain, and Xcode
for the iOS Simulator.

```bash
# from the expo/ directory
npm install

# start the dev server (uses a development client)
npm run start

# or build and run directly on iOS
npm run ios
```

### Environment variables

Copy the example env file and fill in your own content endpoints:

```bash
cp env.example .env
```

All `EXPO_PUBLIC_*` values are embedded in the app bundle at build time and are
public by design — never put secret keys there. See `env.example` for the full list.

## Testing

```bash
npm test            # unit tests (Jest)
npm run smoke       # fast smoke suite
npm run detox:test  # end-to-end tests (Detox, iOS Simulator)
```

## Project status

HealHive is a personal portfolio project and is currently free to use.
</content>
