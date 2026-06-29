# HealHive — Technical PRD (Current State)

> Snapshot of what the `expo/` codebase actually contains today. Documents shipped behavior, not plans. All paths in this document are relative to `expo/` unless otherwise noted.

---

## 1. App overview

HealHive is a React Native (Expo) iOS/Android app for people recovering from surgery (the default milestone catalogue is built around ACL/knee rehab). It is a single-user, local-first journaling and self-care app: users complete an 8-step onboarding (`app/onboarding/step1.tsx` → `step12.tsx`), then land in a 5-tab interface (Home, Mood, Calm Kit, Insights, Profile). The app supports daily mood logging on a 1–5 scale with optional notes, a checklist of milestones tied to days-since-surgery, randomly shuffled daily activities, breathing exercise videos with selectable background audio, timed meditation sessions with streaming audio, and a CDN-served articles library with bookmarking and search. A long-press / "first open" tour overlays the main tabs. Local notifications schedule a daily evening reminder. All user data is persisted on-device via AsyncStorage; the only network calls are read-only fetches of articles JSON, breathing video HLS manifests, and meditation audio files from Cloudflare R2/Stream/Worker endpoints. There is no backend account system at runtime — `lib/supabase.ts` is a stub that returns a mock client.

---

## 2. Tech stack

### Runtime versions (`package.json`, `app.json`)
- **Expo SDK** `~53.0.23` with **New Architecture enabled** (`newArchEnabled: true` in `app.json`)
- **React** `19.0.0`, **React Native** `^0.79.5`
- **TypeScript** `~5.8.3` (`strict: true`, paths alias `@/*` → `./*`)
- **Hermes** JS engine (`ios/Podfile.properties.json: "expo.jsEngine": "hermes"`)
- **Node** target: not pinned; jest uses `ts-jest` with `testEnvironment: node`

### App version
- `app.json: version 1.1.0`, iOS `buildNumber 1.1.0`, Android `versionCode 2`
- iOS bundle id `app.rork.healing-journey-tracker`, Android package `app.rork.healing_journey_tracker`
- URL scheme: `healhive` (`ios/HealingJourneyTracker/Info.plist` `CFBundleURLSchemes`)
- Display name: `HealHive`

### Key dependencies and what they are used for
| Dependency | Version | Used for |
|---|---|---|
| `expo-router` | `~5.1.7` | File-based routing in `app/`. `experiments.typedRoutes: true`. |
| `zustand` | `^5.0.2` | Single global store in `store/index.ts` with `persist` middleware. |
| `@react-native-async-storage/async-storage` | `2.1.2` | All persistence (zustand store, articles cache, audio manifest cache, admin password). |
| `expo-audio` | `~0.4.9` | Primary audio engine for breathing background tracks (`utils/audio.ts`), onboarding music (`hooks/useOnboardingMusic.ts`), and meditation streaming (`utils/meditationStreamingService.ts`). |
| `expo-video` | `~2.2.2` | Plays Cloudflare Stream HLS for breathing exercise videos in `app/breathing.tsx`. |
| `expo-notifications` | `^0.31.4` | Local notifications: daily evening reminder, snooze, foreground category actions (`utils/notifications.ts`). |
| `expo-haptics` | `~14.1.4` | Haptic feedback in onboarding/mood interactions. |
| `expo-image` | `~2.4.1` | Article hero/author images via `components/shared/ArticleImage.tsx`. |
| `expo-image-picker` | `~16.1.4` | Used by the dev-only article editor. |
| `expo-store-review` | `~8.1.5` | Native rating prompt (`hooks/useRatingPrompt.ts`). |
| `expo-clipboard` | `~7.1.4` | Copying share text on `app/share.tsx`. |
| `expo-linear-gradient` | `~14.1.4` | Visual gradients on home, share, breathing, onboarding. |
| `expo-splash-screen` | `~0.30.7` | Splash control in `app/_layout.tsx`. |
| `expo-system-ui` | `~5.0.11` | System UI styling. |
| `expo-symbols` | `~0.4.4` | Imported in some components. |
| `expo-blur` | `~14.1.4` | Used in modal overlays. |
| `expo-font` | `~13.3.0` | `useFonts` hook in root layout (no custom fonts loaded — `useFonts({})`). |
| `expo-linking` | `~7.1.4` | Deep linking primitives. |
| `expo-web-browser` | `~14.2.0` | Opens external author links from articles. |
| `expo-constants` | `~17.1.4` | Reading app config. |
| `expo-dev-client` | `~5.2.4` | Required because the app uses native modules outside of Expo Go (TrackPlayer types, etc.). |
| `expo-file-system` | `^18.1.11` | Used in legacy `utils/localStorage.ts` to copy bundled `data/articles.json`. |
| `expo-sqlite` | `^15.2.14` | **Declared and imported by `utils/storage.ts` (`SQLiteService`) but not invoked anywhere — see §10.** |
| `react-native-track-player` | `^4.1.2` | **Declared but not active in any runtime code path** — see §10. Lazy-loaded behind `getTrackPlayerModule()` which is never reached. |
| `react-native-reanimated` | `~3.17.4` | Onboarding gestures (`runOnJS`). |
| `react-native-gesture-handler` | `~2.24.0` | Swipe-back gestures, swipe-to-delete on `your-quotes.tsx` and milestones. |
| `react-native-safe-area-context` | `5.4.0` | Insets across screens. |
| `react-native-screens` | `~4.11.1` | Native stack performance. |
| `react-native-svg` | `15.11.2` | `MoodWheel`, charts. |
| `react-native-chart-kit` | `^6.12.0` | Mood trend chart in `components/MoodChart.tsx`. (Listed in `expo.doctor.reactNativeDirectoryCheck.exclude`.) |
| `react-native-view-shot` | `4.0.3` | Imported on share screen for image captures. |
| `lucide-react-native` | `^0.525.0` | All in-app icons. |
| `@expo/vector-icons` | `^14.1.0` | `Ionicons` used in articles list / viewer. |
| `@react-native-community/datetimepicker` | `^8.4.1` | `app/surgery-date-picker.tsx`. |
| `@react-navigation/native` | `^7.1.6` | Used via expo-router; `useFocusEffect` direct import. |
| `zod` | `^4.0.17` | Article schema validation in `types/articles-schema.ts`. |
| `tinycolor2` | `^1.6.0` | Color manipulation utilities (used in styling/animations). |
| `nativewind` | `^4.1.23` | **Declared dependency, but no `tailwind.config.js`/`global.css` is present and `babel.config.js` only sets `babel-preset-expo`. Currently inert.** |
| `@supabase/supabase-js` | `^2.50.3` | **Declared, but `lib/supabase.ts` returns a hand-rolled mock client. Not used at runtime.** |
| `react-native-vector-icons` | `^10.3.0` | Declared; not directly imported in TypeScript files. |
| `react-native-web` / `react-dom` | — | Web target support (`npm run start-web`). |

### Tooling / dev
- **Jest** `^29.7.0` (preset `ts-jest`) — only two unit tests: `__tests__/store.slices.smoke.test.ts`, `__tests__/date.test.ts`. `npm run smoke` runs both.
- **Detox** `^20.11.0` configured via `.detoxrc.js` (iOS SE / 13 mini / 15 / 15 Pro Max). E2E config in `e2e/jest.config.js`. No e2e specs other than the harness.
- **Storybook** assets under `.storybook/` and `*.stories.tsx` files present, but no script wired in `package.json`.
- **Loki** snapshot config at `.loki/config.json` (no script).
- **GitHub Actions** workflow folder `.github/` present.

### Plugins
- `app.json: plugins: [["expo-router", { "origin": "https://rork.com/" }]]`. No other config plugins declared (custom audio mode, background modes are handled via `infoPlist` instead).

---

## 3. App architecture

### Folder structure (top-level inside `expo/`)
```
app/                     # expo-router routes (see §5)
admin/                   # Static HTML article editors (out-of-app, dev tooling)
assets/                  # Images, audio (.m4a), video metadata JSON
ci_scripts/              # ci_post_clone.sh for Xcode Cloud
cloudflare-workers/      # Worker source: worker-images.ts, worker-content.ts + wrangler configs
components/              # All shared React components
constants/               # colors, layout, milestones, activities, breathing timings, backgroundAudio
data/                    # data/articles.json (legacy seed) + data/sampleMoodTest.ts
docs/                    # Internal docs
e2e/                     # Detox config
hooks/                   # useAppFocus, useOnboardingMusic, useRatingPrompt, useSharedAnimations, useTrackPlayerRemote
ios/                     # Native iOS project (Xcode workspace + Pods committed)
lib/                     # supabase.ts (mock only)
src/ui/                  # Theme, colors, layout, spacing, typography modules
store/                   # store/index.ts + store/slices/*
supabase/                # config.toml only (no migrations/functions)
types/                   # index.ts, articles-schema.ts, track-player.d.ts
utils/                   # All non-UI logic (storage, articles, audio, notifications, etc.)
__tests__/               # Two unit tests
```
Plus ~35 markdown docs at the root (`*_README.md`, `*_GUIDE.md`, `*_SUMMARY.md`) — informational only, not consumed by code.

### Routing
- **expo-router v5** file-based routing (`package.json: main: "expo-router/entry"`).
- `app/_layout.tsx` declares the root `Stack` with `unstable_settings.initialRouteName = "index"` and registers screens for `index`, `onboarding`, `(tabs)`, `milestones`, `add-milestone`, `share`, `legal`, `your-quotes`, `daily-prompt`, `meditation`, `breathing`. Other routes (e.g. admin screens, profile-edit, surgery-date-picker, name-editor, mantra-editor, modal, connectivity-test) are present as files but not explicitly registered in the Stack — expo-router still picks them up automatically.
- `app/(tabs)/_layout.tsx` defines the bottom tabs: `index` (Home), `mood`, `calm-kit`, `articles` (labelled "Insights"), `settings` (labelled "Profile"). Tab bar visibility is derived in `hooks/useTabBarVisibility.ts` from `isTourActuallyRendering`, `articleReaderOpen`, and whether the pathname includes `/profile-edit` (single derivation hook; no multi-writer tab-bar flag).
- `app/onboarding/_layout.tsx` is a `Stack` listing screens 1, 2, 3, 4, 5, 7, 8, 12 (note: `step6` and `step1-motivation` exist as files but are not registered in the layout — see §10).
- Typed routes are enabled (`experiments.typedRoutes: true` in `app.json`).
- Top-level `app/index.tsx` is the welcome / hydration gate. It reads `useStore.persist.hasHydrated()` and routes to `(tabs)` if `isOnboardingComplete`, else shows the welcome animation that pushes to `/onboarding/step1`.

### State management
- A single Zustand store (`store/index.ts`) wraps the entire app state in one `RecoveryState` interface (~80 fields).
- **Persistence:** `persist(...)` middleware with `createJSONStorage(() => AsyncStorage)`, key `recovery-tracker-storage`. An explicit `partialize` whitelists which fields persist (most do).
- The store is composed from five slice creators in `store/slices/`:
  - `createMilestonesSlice` — `setMilestones`, `addMilestone`, `updateMilestone`, `toggleMilestone`, `removeMilestone`.
  - `createMoodsSlice` — `addMoodEntry`, `addMood` (caps array at last 1000 entries).
  - `createNotificationsSlice` — `setEveningReminderTime`, `pauseNotifications7Days`, `toggleNotifications`, plus smart-scheduling helpers (`recordSessionAt`, `recordNotifTap`, `recordNotifIgnored`, `computeNextReminderTime`).
  - `createRatingSlice` — `incrementAppOpenCount`, `startSession`/`endSession`, `shouldShowRatingPrompt`, etc.
  - `createUiSlice` — tour flags (`hasSeenAppTour`, `isTourVisible`, `isTourActuallyRendering`, `currentTourStep`, `nextTourStep`, `skipTour`), tab-bar input (`articleReaderOpen`), `breathingGongEnabled`.
- A single non-store React Context exists: `components/TourRefRegistry.tsx` (`TourRefProvider`, `useTourRefs`) — used to share refs from screens up to `GlobalTourOverlay` rendered in `app/_layout.tsx`.
- There is **no React Query / SWR / Redux**. Articles are loaded directly via `utils/articlesDataLoader.ts` and held in component state.

### Module aliasing
- `tsconfig.json` defines `paths: { "@/*": ["./*"] }`. Jest mirrors this with `moduleNameMapper`.

---

## 4. Data models

All persisted shapes are defined in TypeScript and (for articles) in Zod.

### Mood — `types/index.ts`
```ts
interface Mood {
  id: string;            // generated via Math.random().toString(36).substr(2, 9) in moodsSlice
  moodValue: number;     // 1–5
  moodEmoji: string;     // emoji glyph
  note?: string | null;
  createdAt: string;     // ISO datetime
  localDateKey?: string; // local calendar day key; legacy entries may omit it
}
```
One mood entry is kept per local calendar day. A second submission on the same day overwrites the existing entry in place, preserving its `id`; there is no backfill. The array remains capped at the most-recent **1000** entries (`store/slices/moodsSlice.ts`). Chart/distribution code de-dupes by `localDateKey` as a safety net for legacy duplicate entries.

### Milestone — `types/index.ts`
```ts
interface Milestone {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  targetDays: number;        // days-since-surgery target
  completedAt?: string | null;
  completedDate?: string;    // ISO; set by toggleMilestone
}
```
Default catalogue (17 entries, knee-rehab focused) is hard-coded as `DEFAULT_MILESTONES` in `store/index.ts` and seeded by `completeOnboarding()` only when no `selectedMilestones` were chosen during onboarding.

### Quote — `types/index.ts`
```ts
interface Quote { quote: string; author: string; }
```
Library of strings is in `utils/messages.ts` (`MOTIVATIONAL_MESSAGES`, `FINAL_QUOTES`).

### MoodOption — `types/index.ts`
```ts
interface MoodOption { value: number; emoji: string; label: string; }
```

### OnboardingData — `types/index.ts`
```ts
interface OnboardingData {
  userName?: string;
  name?: string;                       // legacy alias kept for back-compat
  surgeryDate?: string | null;
  surgeryType?: string;
  lookingForward?: string;
  currentFeeling?: { value: number; emoji: string; label: string };
  selectedMilestones?: string[];       // array of milestone titles
  dailyAffirmation?: string;
  lastReflectionIndex?: number;
}
```

### RecoveryState — full persisted shape, defined in `store/index.ts`
> Note: `types/index.ts` also exports a `RecoveryState` interface, but it is a **stale subset** of the canonical one in `store/index.ts`. Code consumes the one declared inline in the store; the duplicated `types/index.ts` version is unused — flagged in §10.

Field-level reference (canonical `store/index.ts`):

| Field | Type | Notes |
|---|---|---|
| `onboardingData` | `OnboardingData` | merged from steps |
| `isOnboardingComplete` | `boolean` | gate for tab navigator |
| `hasOnboarded` | `boolean` | mirror flag |
| `surgeryDate` | `string \| null` | ISO |
| `surgeryType` | `string \| null` | free text |
| `userId` | `string \| null` | set but not used for any backend |
| `userName` | `string \| null` | display name |
| `avatarEmoji` | `string \| null` | profile-edit |
| `milestones` | `Milestone[]` | |
| `moods` | `Mood[]` | capped at 1000 |
| `lastPromptDate` | `string \| null` | ISO |
| `lastDailyPromptDate` | `string \| null` | ISO |
| `dailyPromptMorningDate` | `string \| null` | `Date.toDateString()` |
| `dailyPromptEveningDate` | `string \| null` | `Date.toDateString()` |
| `currentDailyQuote` | `Quote \| null` | shown on home |
| `currentDailyQuoteDate` | `string \| null` | `Date.toDateString()` |
| `favoriteQuotes` | `Quote[]` | shown on `your-quotes` |
| `bookmarkedArticles` | `string[]` | array of article `id` |
| `searchHistory` | `string[]` | last 10 article search queries |
| `dailyActivityCount` | `number` | |
| `lastActivityResetDate` | `string \| null` | ISO |
| `appOpenCount` | `number` | rating gating |
| `totalTimeSpent` | `number` | ms across sessions |
| `sessionStartTime` | `number \| null` | epoch ms |
| `hasPromptedForReview` | `boolean` | |
| `lastRatingPromptDate` | `string \| null` | ISO |
| `installDate` | `string \| null` | initialised to `new Date().toISOString()` |
| `sessionCount` | `number` | |
| `rate_lastPromptAt` | `string \| null` | |
| `rate_promptCount` | `number` | |
| `rate_promptCountYear` | `number` | |
| `rate_neverAsk` | `boolean` | |
| `rate_lastTriggerType` | `'milestone' \| 'positive_mood' \| 'streak' \| 'export' \| 'manual' \| null` | |
| `lastCrashAt` / `lastPurchaseFailAt` | `string \| null` | |
| `notificationsEnabled` | `boolean` | |
| `notificationsHour` / `notificationsMinute` | `number` | default 20:30 |
| `notificationsTimezone` | `string` | IANA TZ |
| `notificationIds` | `string[]` | scheduled notification ids |
| `notificationsPausedUntil` | `string \| null` | ISO |
| `notif_prepromptShown` / `notif_declinedAt` / `notif_prepromptCooldownDays` | | preprompt UX |
| `preferredHour` | `number \| null` | smart scheduling |
| `weekendOffsetMinutes` | `number` | |
| `sessionHourHistogram` | `number[]` (length 24) | |
| `notifIgnoredStreak` / `notifTappedStreak` | `number` | |
| `quietHours` | `{ start: number; end: number }` | default `{22,7}` |
| `lastSessionAt` | `string \| null` | |
| `lastOneShotScheduledDate` | `string \| null` | one-shot snooze throttle |
| `lastReminderOutcomeDate` | `string \| null` | |
| `lastReminderOutcome` | `'tapped' \| 'ignored' \| null` | |
| `surgeryPromptDismissed` | `boolean` | |
| `isFirstOpenAfterOnboarding` | `boolean` | drives first check-in modal |
| `hasCompletedFirstCheckIn` | `boolean` | |
| `dailyShuffleCount` / `lastShuffleResetDate` / `currentDailyTask` | | daily activity feature |
| `hasSeenAppTour` / `isTourVisible` / `isTourActuallyRendering` / `currentTourStep` | | tour overlay |
| `articleReaderOpen` | `boolean` | runtime input for tab bar visibility (see `useTabBarVisibility`) |
| `breathingGongEnabled` | `boolean` | breathing screen toggle |

### Article schema — `types/articles-schema.ts` (Zod)
This is the **canonical, in-use** article shape (consumed by `utils/articlesDataLoader.ts` and `components/ArticlesListV2.tsx`).

```ts
ArticleSchema = z.object({
  id: string,                          // required
  numericId?: string,                  // optional unique numeric id
  title: string,                       // 3–200 chars
  summary?: string,                    // ≤500
  authorName: string,                  // ≥2
  authorImageUrl: string,              // valid URL
  authorBio?: string,
  authorLink?: string,                 // empty string normalised to undefined
  published: boolean,
  publishedAt: string,                 // ISO datetime
  updatedAt: string,                   // ISO datetime
  tags: string[],
  category?: 'early-recovery' | 'nutrition' | 'mindset',
  section: string,                     // 2–100
  heroImageUrl: string,                // valid URL
  imageUrl?: string,                   // legacy
  heroImagePosition?: { x: -100..100, y: -100..100, scale: 0.5..3 },
  content: ContentBlock[],             // ≥1 block
  schemaVersion: number,               // ≥1, default 1
});
```

`ContentBlock` is a discriminated union over: `paragraph`, `heading` (`level: h1|h2|h3`), `image` (`{url, alt, caption?}`), `quote`, `list` (`{items, style: ordered|unordered}`), `code`, `rich-text`. The complete file persisted to R2 is `ArticlesFileSchema`:

```ts
ArticlesFileSchema = z.object({
  articles: Article[],
  schemaVersion: number,
  checksum?: string,                   // SHA-256
  updatedAt?: string,                  // ISO
});
```

### Article schema — `utils/articles.ts` (legacy, parallel definition)
A second, **incompatible** `Article` interface lives in `utils/articles.ts`:
```ts
interface Article {
  id, title, authorName?, authorBio?, authorImageUrl?, heroImageUrl?,
  imageUrl?, blurb?, tags?, published, createdAt, updatedAt, content: TContentBlock[]
}
```
plus a different `TContentBlock` union (`rich_text`, `paragraph`, `image (altText)`, `list`, `quote`, `code`, `heading (level: number)`). This is referenced by the dev-only admin screens, the legacy `utils/storage.ts` and `utils/localStorage.ts`. See §10.

### Supabase `Database` type — `lib/supabase.ts`
Defines `users`, `milestones`, `moods` tables. **Not used at runtime** — the exported `supabase` client is a hand-rolled mock that returns `{data: null, error: null}` for every call.

---

## 5. Screens

All routes live under `app/`. Each entry below states the file, its purpose, the key components/utilities it pulls in, and where its data comes from.

### Top-level routes (registered or auto-detected by expo-router)

| Route | File | Purpose | Key components / utils | Data source |
|---|---|---|---|---|
| `/` (entry) | `app/index.tsx` | Welcome screen + hydration gate. Animates in, then either redirects to `/(tabs)` if `isOnboardingComplete`, or pushes to `/onboarding/step1`. | `useStore.persist.onFinishHydration` | Local store |
| `/+not-found` | `app/+not-found.tsx` | 404 fallback (template default). | — | — |
| `/modal` | `app/modal.tsx` | Boilerplate modal screen from the Expo template. **Not linked from anywhere.** | — | — |
| `/onboarding/*` | `app/onboarding/*.tsx` | Multi-step onboarding (see below). | `OnboardingLayout`, `OnboardingProgressBar`, `MoodWheel` | Local store via `setOnboardingData` |
| `/(tabs)` | `app/(tabs)/_layout.tsx` + 5 children | Main app tabs. | `Tabs` | Local store |
| `/milestones` | `app/milestones.tsx` | Full milestones list, tap to toggle, swipe to delete, opens celebration modal on completion. | `MilestoneCelebration`, `Swipeable`, `useStore` | Local store |
| `/add-milestone` | `app/add-milestone.tsx` | Modal form to add a custom milestone (title + targetDays). | `useStore.addMilestone` | Local store |
| `/share` | `app/share.tsx` | Share-progress modal with two text templates and clipboard / native share. | `react-native Share`, `expo-clipboard`, `FINAL_QUOTES` | Local store |
| `/legal` | `app/legal.tsx` | Hard-coded medical disclaimer / privacy / terms text in modal-presented screen. | — | Static strings |
| `/daily-prompt` | `app/daily-prompt.tsx` | Native expo-router modal for daily prompt / first check-in. Opened via `router.push`; swipe-down dismissal is allowed and treated as a skip in the first check-in flow. Content uses a `FadeIn` entry animation. | `DailyPrompt`, `router` | Local store |
| `/your-quotes` | `app/your-quotes.tsx` | List of `favoriteQuotes`, swipe to delete. | `PanResponder` | Local store |
| `/meditation` | `app/meditation.tsx` | Timed meditation session with selectable background track and length (3–60 min). | `meditationStreaming`, `TRACKS`, `SESSION_LENGTHS_MIN` | Cloudflare R2 audio (with local m4a fallback) |
| `/breathing` | `app/breathing.tsx` | Library of breathing exercise videos. Plays Cloudflare Stream HLS in `expo-video`, layers a selectable ambient audio track on top, optional gong cue. | `expo-video`, `audioManager`, `getVideoStreamUrl`, `getBreathingPattern` | Cloudflare Stream (videos), bundled m4a (audio), local store |
| `/profile-edit` | `app/profile-edit.tsx` | Edit profile fields (name, surgery date, avatar emoji). | Tab bar hidden while this route is focused (`useTabBarVisibility` + `usePathname`) | Local store |
| `/name-editor` | `app/name-editor.tsx` | Edit display name. | — | Local store |
| `/mantra-editor` | `app/mantra-editor.tsx` | Pick from preset mantras or write custom; saved in `onboardingData.dailyAffirmation`. | — | Local store |
| `/surgery-date-picker` | `app/surgery-date-picker.tsx` | iOS spinner / Android dialog for editing `surgeryDate`. | `@react-native-community/datetimepicker`, `PrivacyDisclaimer` | Local store |
| `/admin-login` | `app/admin-login.tsx` | **Dev-only.** Returns `<Redirect href="/" />` when `!__DEV__`. Sets / verifies `@admin_password` AsyncStorage value. | `setAdminPassword`/`checkAdminPassword` from `utils/localStorage.ts` | AsyncStorage |
| `/admin-editor` | `app/admin-editor.tsx` | **Dev-only.** Article editor backed by the legacy `Article` type. Uses `addArticle`/`updateArticle`/`deleteArticle` from `utils/localStorage.ts`. | — | AsyncStorage `@articles_data` |
| `/admin-management` | `app/admin-management.tsx` | **Dev-only.** Lists articles in local storage, edit/delete actions. | `loadArticlesFromStorage` | AsyncStorage |
| `/admin-setup` | `app/admin-setup.tsx` | **Dev-only.** Toggles `@admin_status` flag, runs `TestUtils`. | `AdminUtils`, `TestUtils` | AsyncStorage |
| `/connectivity-test` | `app/connectivity-test.tsx` | **Dev-only.** Pings each meditation track via HEAD requests, runs acceptance tests. | `meditationStreaming.testConnectivity`, `runAcceptanceTests` | Cloudflare Worker (audio) |

### Tab routes — `app/(tabs)/`

| Tab | File | Purpose | Key components | Data source |
|---|---|---|---|---|
| `index` (Home) | `app/(tabs)/index.tsx` | Greeting, days-since-surgery, daily activity card with shuffle, milestone progress widget, share/community CTA, milestone celebration trigger. First check-in after onboarding is scheduled by `DailyPromptHost` and rendered by the `/daily-prompt` native modal route. | `PersonalizedGreeting`, `MilestoneProgress`, `ActivityModal`, `MilestoneCelebration`, `useTourRefs` | Local store |
| `mood` | `app/(tabs)/mood.tsx` | Add or overwrite today's mood entry (slider 1–5 + note), shows period selector + chart + distribution. Triggers rating prompt on positive moods. | `MoodSlider`, `MoodChart`, `MoodDistribution`, `maybePromptForRating` | Local store |
| `calm-kit` | `app/(tabs)/calm-kit.tsx` | Static landing with two cards: Breathing → `/breathing`, Meditation → `/meditation`. Floating animations only. | — | — |
| `articles` (label "Insights") | `app/(tabs)/articles.tsx` | Articles list with search, tags, categories, bookmarks. Slides in `ArticleViewer` on selection or `BookmarkedArticles` on bookmark icon tap. | `ArticlesListV2`, `ArticleViewer`, `BookmarkedArticles` | `utils/articlesDataLoader.ts` (Cloudflare R2 CDN with AsyncStorage cache) |
| `settings` (label "Profile") | `app/(tabs)/settings.tsx` | Profile header, daily reminder card, surgery date editor, app tour replay, share, rate app, legal links, reset all data, dev-only admin entry. | `ProfileHeader`, `DailyRemindersCard`, `PrivacyDisclaimer`, `AdminUtils.getAdminStatus` | Local store |

### Onboarding flow — `app/onboarding/`

| Route | File | Purpose |
|---|---|---|
| `step1` | `step1.tsx` | Mood arc selector ("how are you feeling today?") writing `currentFeeling`. |
| `step2` | `step2.tsx` | Registered in layout. |
| `step3` | `step3.tsx` | Registered in layout. |
| `step4` | `step4.tsx` | Registered in layout. |
| `step5` | `step5.tsx` | Skips to `step7` (legacy gap). |
| `step6` | `step6.tsx` | **Exists but not registered** in `onboarding/_layout.tsx` (auto-discovered by expo-router; reachable via `step5 → step7` skips it). Pushes to `step7`. |
| `step7` | `step7.tsx` | Pushes to `step8`. |
| `step8` | `step8.tsx` | Pushes to `step12`. |
| `step12` | `step12.tsx` | Final step. Calls `completeOnboarding()` and navigates into `(tabs)`. |
| `recovery-loader` | `recovery-loader.tsx` | Animated transition that `replace`s to `step7`. |
| `step1-motivation` | `step1-motivation.tsx` | **Orphan.** Default-export name is `OnboardingSupportScreen`. Not linked from any router push. See §10. |
| `step2-old` | `step2-old.tsx` | **Orphan.** Same — no inbound `router.push`. See §10. |

---

## 6. Core features

Each entry lists the entry point file, the modules it depends on, and current limitations confirmed by reading the code.

### 6.1 Mood tracking
- **Entry:** `app/(tabs)/mood.tsx`
- **Depends on:** `useStore.addMood`, `MoodSlider`, `MoodChart` (`react-native-chart-kit`), `MoodDistribution`, `maybePromptForRating`.
- **Storage:** Local-only (`recovery-tracker-storage` AsyncStorage key, capped at 1000 entries via `moodsSlice`). One entry is stored per local calendar day; repeat submissions overwrite the same entry in place.
- **Limitations:**
  - IDs are generated with `Math.random().toString(36).substr(2, 9)` — not cryptographically unique; collisions are unlikely but possible on heavy import.
  - When the cap is hit, the **oldest entries are silently dropped** (`next.slice(-MAX)`), with no aggregation.
  - There is no delete in the UI, and there is no historical backfill; only today's local-day entry can be overwritten.

### 6.2 Milestones
- **Entry:** `app/milestones.tsx` (full screen) and home widget (`components/MilestoneProgress.tsx`).
- **Defaults:** `DEFAULT_MILESTONES` in `store/index.ts` (knee-rehab targets up to 270 days post-op).
- **Custom milestones:** `app/add-milestone.tsx` calls `addMilestone({ id: Date.now().toString(), targetDays, ... })`.
- **Onboarding:** if the user picked any titles in onboarding (`onboardingData.selectedMilestones`), these replace the defaults and are stored with `targetDays: 0`.
- **Celebration:** `MilestoneCelebration` modal shown on `toggleMilestone` completion in home / milestones screens.
- **Limitations:**
  - `targetDays: 0` from onboarding-selected milestones means they have no progress bar context.
  - No reordering, no per-user creation date.

### 6.3 Onboarding
- **Entry:** `app/onboarding/step1.tsx` (entered from welcome).
- **State writer:** `setOnboardingData` (deep-merged into `onboardingData`).
- **Completion:** `step12.tsx` calls `completeOnboarding()` which sets `isOnboardingComplete`, `hasOnboarded`, copies `surgeryDate`, `surgeryType`, `userName`, builds milestones, and sets `isFirstOpenAfterOnboarding: true` (used to trigger first check-in modal on home).
- **Limitations:**
  - `step6.tsx`, `step1-motivation.tsx`, `step2-old.tsx` are present but unreferenced (§10).
  - Step numbering is non-contiguous (1, 2, 3, 4, 5, 7, 8, 12) — historical artifacts of removed steps.

### 6.4 Daily activity / shuffle
- **Entry:** `app/(tabs)/index.tsx` "Daily Activity" card; `useStore.shuffleDailyTask`.
- **Catalogue:** `constants/activities.ts` (24 strings).
- **Logic:** Up to **3 shuffles per day** (resets when `lastShuffleResetDate !== today`). Random index pick.
- **Limitations:** No personalisation; activity copy mixes serious and joke prompts.

### 6.5 Breathing exercises
- **Entry:** `app/breathing.tsx`.
- **Video catalogue:** `assets/videos/breathing/videos-metadata.json` (each entry has a `videoId`).
- **Streaming:** `getVideoStreamUrl(videoId)` builds `https://${EXPO_PUBLIC_CLOUDFLARE_STREAM_DOMAIN}/${videoId}/manifest/video.m3u8` via `utils/cloudflare.ts`. Default domain hardcoded as `customer-jv0cdh8gfdqlz6ik.cloudflarestream.com`.
- **Audio overlay:** Bundled m4a tracks (`assets/audio/breathing/Rain.m4a`, `Forest.m4a`, `Piano.m4a`, `DarkAmbient.m4a`, `Wind Chimes.m4a`, `Birds.m4a`) played via `audioManager` (`utils/audio.ts`, `expo-audio`). `Ambient.m4a` has been removed from the bundle.
- **Gong cue:** Optional, gated by `breathingGongEnabled`; uses pattern timing from `constants/breathingTimings.ts`.
- **Limitations:**
  - Stream domain is hardcoded as fallback even if the env var is unset.
  - Wind Chimes track is hard-coded to seek 7 s in (`utils/audio.ts:64`).

### 6.6 Meditation
- **Entry:** `app/meditation.tsx`.
- **Track catalogue:** `constants/backgroundAudio.ts` — 3 tracks (`forest-sounds`, `night-rain`, `dark-ambient`). All have local m4a fallbacks; `dark-ambient` uses `assets/audio/breathing/DarkAmbient.m4a`. `fire-crackle`, `people-ambient`, and `stream-relax` may still exist in R2 but are not present in `TRACKS`; `ambient-loop` was removed from the app catalogue.
- **Player:** `MeditationStreamingService` (`utils/meditationStreamingService.ts`) using `expo-audio.createAudioPlayer`. Local-first for fast start, streaming fallback. Filename map at `FILENAME_MAP` in the service maps `track.id → <slug>_v1_<minutes>m.m4a`.
- **Audio base URL:** `process.env.EXPO_PUBLIC_AUDIO_BASE_URL` or default `https://audio.healhiveapp.com` (`AUDIO_CDN_URL` in `constants/backgroundAudio.ts`). Set in local `expo/.env` (gitignored) per `env.example`.
- **Session timer:** position-based countdown via `playbackStatusUpdate` listener (avoids `setInterval` drift). Lengths: 3, 5, 10, 15, 20, 30, 45, 60 minutes.
- **Limitations:**
  - **No Lock-Screen / Now-Playing controls.** Despite the `react-native-track-player` dependency, `iOS UIBackgroundModes: ["audio"]` in `app.json`, and a `service.ts` registering `RemotePlay`/`RemotePause`/`RemoteStop`, the actual meditation flow uses `expo-audio` only (`getTrackPlayerModule()` is never invoked from app code). Background audio works because of `UIBackgroundModes: ["audio"]`, but remote control wiring is dormant.
  - `seekTo` retries with backoff and handles HTTP 416, but UI does not expose seeking.

### 6.7 Articles (Insights)
- **Entry:** `app/(tabs)/articles.tsx` → `components/ArticlesListV2.tsx` → `components/ArticleViewer.tsx`.
- **Loader:** `utils/articlesDataLoader.ts`. Flow:
  1. Read AsyncStorage cache (`articles:v1` + `articles:v1:meta`).
  2. Conditional `fetch` against `https://YOUR_R2_PUBLIC_URL/public/data/articles.json` with `If-None-Match` ETag.
  3. On `200`, validate via Zod (with sanitisation fallback if validation fails), persist atomically.
  4. On `304`, keep cache; on error, fall back to last-known-good cache, then to legacy `@articles_data` migration.
- **Prefetch:** `prefetchArticles()` is called once from `app/_layout.tsx` after fonts/splash are ready.
- **Bookmarks:** `useStore.toggleBookmark(articleId)` + `bookmarkedArticles: string[]`. Filtered via `BookmarkedArticles` view.
- **Search:** `searchArticles(query)` over `title`, `summary`, and `tags`. Search history capped at 10 (`searchHistory`).
- **Image handling:** `components/shared/ArticleImage.tsx` wraps `expo-image` and (when applicable) builds Cloudflare Images variant URLs.
- **Limitations:**
  - Two parallel article systems still coexist: the **canonical** Zod schema + R2 loader, and the **legacy** `utils/articles.ts` + `utils/localStorage.ts` + `utils/storage.ts` used by dev-only admin screens. They share AsyncStorage key `@articles_data` (read by the loader as a legacy migration source).
  - Production builds cannot publish articles — admin screens redirect on `!__DEV__`.
  - Schema validation will downgrade-and-sanitize to a placeholder hero image if URLs are invalid.

### 6.8 Notifications
- **Entry:** `utils/notifications.ts`, slices in `store/slices/notificationsSlice.ts`, UI in `components/DailyRemindersCard.tsx`.
- **Listeners:** `wireNotificationListeners()` is called once from `app/_layout.tsx`, wires `notification response received` (handles `SNOOZE_15` action and routes default tap to `/(tabs)/calm-kit`).
- **Foreground maintenance:** On `AppState === 'active'`, `handleForegroundNotificationMaintenance()` resumes paused reminders, reschedules on TZ change, and marks ignored outcomes once per day.
- **Smart scheduling:** `computeNextReminderTime()` blends `preferredHour`, weekend offset, quiet hours, and last-session push-out.
- **Android:** Channel `daily-wellbeing` configured lazily; iOS: provisional permissions accepted; categories include `WELLBEING` with `START` and `SNOOZE_15` actions.
- **Limitations:**
  - No remote push (no FCM/APNs server).
  - Cannot validate notifications in Expo Go for iOS (works in dev client / standalone).

### 6.9 Rating prompt
- **Entry:** `hooks/useRatingPrompt.ts`, `components/RatingPrompt.tsx`, `components/RatingPromptController.tsx`.
- **Backend:** `expo-store-review.requestReview()` with fallback to `Linking.openURL('itms-apps://...')` (iOS app id `6751166353`, Android pkg `com.yourcompany.healing-journey-tracker` — the Android package is **not** the actual one in `app.json`; flagged in §10).
- **Triggers:** `'milestone' | 'positive_mood' | 'streak' | 'export' | 'manual'` — invoked from mood entries (≥4 stars), milestone toggle, and a few other points via `maybePromptForRating(...)`.
- **Cooldown:** 90 days base (debug 0), max 3 prompts/year.

### 6.10 Onboarding music
- **Entry:** `hooks/useOnboardingMusic.ts`, called from `app/_layout.tsx`. Plays bundled audio loops with crossfade during onboarding; stops once `isOnboardingComplete`.

### 6.11 App tour overlay
- **Entry:** `components/GlobalTourOverlay.tsx`, `components/TourRefRegistry.tsx`, slice flags in `uiSlice`.
- **Steps:** 10 steps; advanced by `nextTourStep()`. Each step references a registered ref (greeting, summary, mood tab, mood chart, mood distribution, milestones widget, breathing, calm-kit, insights, profile, get-started). When the overlay mounts its Modal, `GlobalTourOverlay` sets `isTourActuallyRendering`; `(tabs)/_layout.tsx` hides the tab bar via `useTabBarVisibility()` (which reads that flag among others).
- **Auto-start (first session):** `app/(tabs)/index.tsx` schedules `setIsTourVisible(true)` from a Home focus effect only when onboarding is done, the user has not seen the tour, Home has finished loading, and first check-in is complete.
- **Limitations:** Tour only renders when `isOnboardingComplete` is true.

### 6.12 Daily prompt / first check-in
- **Entry:** `components/DailyPromptController.tsx` (`DailyPromptHost`) schedules prompts and pushes the native modal route at `app/daily-prompt.tsx`. `DailyPromptHost` returns `null` and no longer renders overlay UI directly. It still includes the post-onboarding first check-in when `isFirstOpenAfterOnboarding`, and is mounted from `_layout.tsx` only when `isOnboardingComplete`.
- **State:** `dailyPromptMorningDate`, `dailyPromptEveningDate`, `markDailyPromptShown`.
- **Presentation:** expo-router native modal route with iOS slide-up behavior; content uses `FadeIn`. Swipe-down dismissal is allowed and is treated as "skip" in the first check-in flow.

### 6.13 Sharing progress
- **Entry:** `app/share.tsx`. Composes message templates incorporating days-since-surgery, milestone count, average mood, and a random `FINAL_QUOTES`. Uses native `Share` and `expo-clipboard`.

### 6.14 Reset
- **Entry:** Settings tab → "Reset App". Calls `useStore.resetApp()` which sets `initialState`. Articles cache, audio manifest cache, admin password are **not** cleared by this action.

---

## 7. External services

The app reaches out to the following endpoints. None of them require user authentication.

| Service | Endpoint(s) | What we do | Where in code | Required env vars |
|---|---|---|---|---|
| **Cloudflare Stream** | `https://<EXPO_PUBLIC_CLOUDFLARE_STREAM_DOMAIN>/<videoId>/manifest/video.m3u8` (default `customer-jv0cdh8gfdqlz6ik.cloudflarestream.com`) and `/thumbnails/thumbnail.jpg` | HLS playback of breathing exercise videos | `utils/cloudflare.ts`, consumed in `app/breathing.tsx` | `EXPO_PUBLIC_CLOUDFLARE_STREAM_DOMAIN` (optional; hard-coded fallback) |
| **Cloudflare R2 (public bucket)** | `https://YOUR_R2_PUBLIC_URL/public/data/articles.json` | GET articles JSON with `If-None-Match` ETag for the Insights tab | `utils/articlesDataLoader.ts` (URL is hard-coded as `CDN_URL`) | none at runtime |
| **Meditation audio CDN** | `https://audio.healhiveapp.com/<filename>` | GET meditation tracks (HEAD for connectivity test) | `utils/meditationStreamingService.ts`, `constants/backgroundAudio.ts`, `app/connectivity-test.tsx` | `EXPO_PUBLIC_AUDIO_BASE_URL` (optional; defaults to `https://audio.healhiveapp.com`) |
| **Cloudflare Worker — Content** (`expo/cloudflare-workers/worker-content.ts`) | `POST /content/articles` (auth: `Bearer CONTENT_BEARER_TOKEN`), `GET /content/articles` | Authoring backend. Worker writes to R2 bucket binding `ARTICLES_BUCKET` (`articles-storage`) and writes meta + checksum. **Not called from the app at runtime** — only by the static HTML editors in `expo/admin/`. | `expo/cloudflare-workers/worker-content.ts`, `wrangler-content.toml` | Worker side: `CONTENT_BEARER_TOKEN`, `EDITOR_ORIGIN`, optional KV `ARTICLES_KV` |
| **Cloudflare Worker — Images** (`expo/cloudflare-workers/worker-images.ts`) | `POST /images/direct-upload`, `DELETE /images/delete` | Issues single-use Cloudflare Images upload URLs. **Not called from the app at runtime** — used by the static HTML article editors. | `cloudflare-workers/worker-images.ts`, `wrangler.toml` | Worker side: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_IMAGES_TOKEN`, `EDITOR_ORIGIN` |
| **Cloudflare Images delivery** | `https://imagedelivery.net/<accountId>/<imageId>/<variant>` | Article hero/author image rendering | `utils/cloudflare.ts` (`CLOUDFLARE_IMAGES_CONFIG`, default account id hard-coded), `components/shared/ArticleImage.tsx` | `EXPO_PUBLIC_CLOUDFLARE_ACCOUNT_ID` (optional fallback) |
| **`audio.healhiveapp.com`** (direct CDN) | Pattern `https://audio.healhiveapp.com/<slug>_v<version>_<minutes>m.m4a` | Production meditation fetch URL (`AUDIO_BASE_URL` / `AUDIO_CDN_URL`). Helpers `getDirectCDNUrl`, `parseAudioUrl` in `utils/streamingAudio.ts`. Manifest endpoint `https://cdn.healhiveapp.com/audio/relax.v1.json` exists in `utils/audioManifest.ts` but `fetchAudioManifest` is not called from any screen. | `utils/streamingAudio.ts`, `utils/audioManifest.ts` | `EXPO_PUBLIC_AUDIO_BASE_URL` (optional) |
| **Apple App Store / Google Play** | `itms-apps://itunes.apple.com/app/id6751166353?action=write-review`, `market://details?id=...` | Rating fallback when `expo-store-review` is unavailable | `hooks/useRatingPrompt.ts:openStoreListing` | none |
| **Supabase** | `https://mock.supabase.co` (placeholder) | **Mock client only** — no real calls. `lib/supabase.ts` returns hand-rolled stubs. The `Database` type and `supabase/config.toml` are present but inert. | `lib/supabase.ts` | None at runtime; `supabase/config.toml` exists but no migrations |

### Environment variables (mobile app, all `EXPO_PUBLIC_*` — visible in the bundle)

Defined in local `expo/.env` (gitignored; copy from `expo/env.example`) and documented in `expo/env.example`:

| Variable | Required? | Default fallback | Purpose |
|---|---|---|---|
| `EXPO_PUBLIC_CLOUDFLARE_STREAM_DOMAIN` | optional | `customer-jv0cdh8gfdqlz6ik.cloudflarestream.com` | Breathing video HLS host |
| `EXPO_PUBLIC_AUDIO_BASE_URL` | optional | `https://audio.healhiveapp.com` | Meditation audio base URL |
| `EXPO_PUBLIC_CLOUDFLARE_ACCOUNT_ID` | optional | `YOUR_CF_ACCOUNT_ID` | Cloudflare Images delivery URLs |
| `EXPO_PUBLIC_CLOUDFLARE_IMAGES_TOKEN` | optional | `''` | Defined for symmetry; never used at runtime in the app (token is held by workers). |

Worker-side secrets (set with `wrangler secret put`): `CONTENT_BEARER_TOKEN`, `EDITOR_ORIGIN`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_IMAGES_TOKEN`.

---

## 8. Storage

All persistence is via `@react-native-async-storage/async-storage`. There is no SQLite usage at runtime (`expo-sqlite` is imported by `utils/storage.ts` but the SQLite path is never selected — `StorageService = AsyncStorageService`).

### AsyncStorage keys

| Key | Writer | Shape | Notes |
|---|---|---|---|
| `recovery-tracker-storage` | `store/index.ts` (zustand `persist`) | JSON serialised subset of `RecoveryState` per `partialize` (most fields except transient ones like `sessionStartTime`, modal flags, etc.). | The `partialize` whitelist is defined inline at the bottom of `store/index.ts`. |
| `articles:v1` | `utils/articlesDataLoader.ts:saveToCache` | `Article[]` (JSON) | Versioned by current schema (1). |
| `articles:v1:meta` | `utils/articlesDataLoader.ts:saveToCache` | `CacheMetadata { etag, checksum, updatedAt, schemaVersion, articlesCount }` | Used for `If-None-Match`. |
| `@articles_data` | `utils/localStorage.ts:saveArticlesToStorage`, `utils/storage.ts:AsyncStorageService.saveArticles` | `Article[]` in the **legacy** shape | Read by the loader's legacy-migration fallback at `articlesDataLoader.ts:511`. Written by dev-only admin tools. |
| `@admin_status` | `utils/storage.ts:AsyncStorageService.setAdminStatus` | `boolean` | Toggled in admin-setup screen. |
| `@admin_password` | `utils/localStorage.ts:setAdminPassword` | plain string | **Stored unhashed** (dev-only feature). |
| `audio_manifest_v1` | `utils/audioManifest.ts:fetchAudioManifest` | `{ manifest: AudioManifest, fetchTime: number }` | TTL 24 h. The function is **not invoked from any screen** as of the current code. |

### Migrations
- **Zustand store:** No version field, no `migrate` function. The `persist` middleware will rehydrate any extra keys; removed keys are simply ignored on next save.
- **Articles loader (`articlesDataLoader.ts`):**
  - Cache key namespaces by schema version (`articles:v${schemaVersion}`).
  - On read, performs an inline migration: `imageUrl` → `heroImageUrl`.
  - On total cache miss + fetch failure, falls back to `migrateLegacyData()` which reads `@articles_data`, runs `migrateLegacyArticle()` from `types/articles-schema.ts` (normalises `altText → alt`, integer heading levels → `h1/h2/h3`, fills in placeholder URLs), and writes the result to `articles:v1`.
  - Schema validation failures fall back to `sanitizeArticlesFile` which substitutes placeholder URLs (`via.placeholder.com`) and re-validates.
- **No Supabase migrations are applied** to anything at runtime; `supabase/config.toml` is the only file in that folder.

---

## 9. Build & deployment

### Local development
From `expo/`:
```
npm install
npm run start              # expo start --dev-client
npm run start-tunnel       # tunnel mode
npm run ios                # expo run:ios (compiles native iOS)
npm run android            # expo run:android
npm run start-web          # web target with tunnel
```
The app uses several modules that aren't supported by Expo Go (`react-native-track-player` types, `expo-audio` background mode), so a **dev client** build is required. `expo-dev-client` is installed as a runtime dependency.

### iOS native project
- The `expo/ios/` directory contains a fully checked-in native project (`HealingJourneyTracker.xcworkspace`, `Podfile`, `Podfile.lock`, generated `Pods/` excluded by `.gitignore` rules).
- `Info.plist` background mode `audio`, photo library usage description set in `app.json:ios.infoPlist`.
- Hermes engine and the New Architecture are both enabled.
- `ci_scripts/ci_post_clone.sh` is present, indicating **Xcode Cloud** as the iOS CI/CD target. No `eas.json` or `fastlane/` directory exists.

### Android
- No `expo/android/` directory checked in — `npm run android` will run an Expo prebuild on first invocation.

### EAS state
- **No `eas.json` is present anywhere in the repo.** `eas-cli` is not declared in `devDependencies`.
- The `expo` block in `package.json` only contains `doctor.reactNativeDirectoryCheck.exclude` and `install.exclude`; nothing about EAS build profiles, channels, or update channels is configured here.
- Effectively: **the app is not currently configured for EAS Build or EAS Update.** iOS distribution is set up through Xcode Cloud (`ci_scripts/`); Android distribution has no committed pipeline.

### Tests
```
npm test                  # all jest tests
npm run smoke             # store + date smoke tests only
npm run detox:build       # detox build for ios.se
npm run detox:test[:all|:ci]  # detox runs
```
There are exactly two unit test files (`__tests__/store.slices.smoke.test.ts`, `__tests__/date.test.ts`). `e2e/` has the Detox harness wired but no test specs in the codebase.

---

## 10. Known issues

The findings below are derived from `npx tsc --noEmit` output and code reading; they describe the current state, not a wishlist.

### 10.1 Production TypeScript errors
Running `npx tsc --noEmit` from `expo/` yields the following errors (verbatim):

- `app/(tabs)/articles.tsx(125,13)`: **`Property 'createdAt' is missing in type '...' but required in type 'Article'`** — the screen passes the schema-defined `Article` (no `createdAt`) into a child whose prop type is the legacy `utils/articles.ts` `Article` (which does require `createdAt`).
- `cloudflare-workers/worker-content.ts(14,20)` & `(15,16)`: **`Cannot find name 'R2Bucket'` / `KVNamespace'`** — the worker is included in the app's tsconfig but `@cloudflare/workers-types` is not installed in `expo/package.json`. (`cloudflare-workers/tsconfig.json` is a separate config but unused by the app's typecheck.)
- `components/ArticlesList.tsx`: 7 errors — `Cannot find name 'getAllTagsSync' / 'getAllArticlesSync' / 'getPublishedArticlesSync' / 'searchArticlesSync'` (these `*Sync` helpers were renamed/removed in the refactor to `articlesDataLoader.ts`); `Property 'blurb' / 'createdAt' does not exist on type Article` (legacy field references against the new schema). **`components/ArticlesList.tsx` is not the active list — `ArticlesListV2.tsx` is.**
- `components/BookmarkedArticles.tsx(71,11)`: `Property 'title' does not exist on type ArticleImageProps` — `ArticleImage` doesn't accept a `title` prop.
- `src/ui/DevicePreview.stories.tsx(39–47)`: 5 errors — references to non-existent style keys (`exampleContainer`, `title`, `body`, `card`, `cardText`) on the local `styles` object. Storybook isn't wired into a script, so these never run, but they fail typecheck.
- `src/ui/index.ts(43,8)`: `Module './theme' declares 'ThemeContextType' locally, but it is not exported.`
- `src/ui/theme.tsx(64,5)`: dark-mode palette is not assignable to the literal-typed light palette.
- `utils/meditationStreamingService.ts(215,31)`: `Property 'remove' does not exist on type 'never'` — `streamingPlayer` is narrowed to `never` after a `try`/`catch` flow.

### 10.2 Dead / orphaned code paths

- **`components/ArticlesList.tsx`** — superseded by `ArticlesListV2.tsx`. Still imports legacy `*Sync` helpers that no longer exist; uncompilable but not imported by any active screen.
- **`components/MoodChart.tsx.backup`** — stub backup file (`import React, { useState } from "react";`). Should be removed.
- **`app/modal.tsx`** — Expo template boilerplate, no inbound navigation.
- **`app/onboarding/step1-motivation.tsx`** & **`app/onboarding/step2-old.tsx`** — exported as default screens but no `router.push("/onboarding/step1-motivation"|"/step2-old")` exists anywhere. Auto-discoverable only via a hand-typed URL.
- **`app/onboarding/step6.tsx`** — a real step in the user-facing flow, but **not registered** in `app/onboarding/_layout.tsx`. Reachable because expo-router auto-discovers files; it just lacks an explicit `Stack.Screen` entry like its siblings.
- **`react-native-track-player`** — declared dependency, with TypeScript shim `types/track-player.d.ts`, `service.ts` registering remote events, and `utils/trackPlayerService.ts` and `hooks/useTrackPlayerRemote.ts`. **Never invoked at runtime** — the actual meditation engine is `expo-audio` via `MeditationStreamingService`. The lazy-loader `getTrackPlayerModule()` in `utils/audio.ts` is the only call site, and nothing calls it.
- **`utils/storage.ts`** SQLite path (`SQLiteService`) — exported but `StorageService = AsyncStorageService`; SQLite is never selected.
- **`expo-sqlite`** dependency — only referenced by the unused `SQLiteService`.
- **`utils/audioManifest.ts:fetchAudioManifest`** — full manifest loader for `https://cdn.healhiveapp.com/audio/relax.v1.json`, including 24 h cache and Zod-style validation. **Not called from any screen.**
- **`lib/supabase.ts`** — exports a hand-rolled mock client; the `@supabase/supabase-js` import is present but the real `createClient` is not used. Database types are defined for `users` / `milestones` / `moods` but unreachable.
- **`nativewind`** dependency — declared at `^4.1.23`, but there is no `tailwind.config.js`, no NativeWind babel plugin in `babel.config.js`, and no `className` props in `.tsx` files. Currently inert.
- **`react-native-vector-icons`** — declared, not directly imported anywhere; `@expo/vector-icons` is what the code actually uses.

### 10.3 Schema drift / duplication

- **Two parallel `Article` types** coexist:
  - Canonical: `types/articles-schema.ts` (Zod, `summary`, `publishedAt`, `updatedAt`, `heroImageUrl`, `section`, `category`, content blocks: `paragraph|heading(h1|h2|h3)|image(alt)|quote|list|code|rich-text`).
  - Legacy: `utils/articles.ts` (`blurb`, `createdAt`, `updatedAt`, `heroImageUrl?`, content blocks: `paragraph|heading(level: number)|image(altText)|list|quote|code|rich_text`).
  - Plus the lighter local `Article` interface inline in `app/admin-management.tsx`.
  - `app/(tabs)/articles.tsx` mixes both, which is the root cause of the `createdAt` typecheck error.
- **`RecoveryState` is duplicated** in `types/index.ts` and `store/index.ts`. The `types/index.ts` version is older and missing >40 fields the store actually has. App code imports the shape implicitly via `useStore`, so the duplicate is currently harmless but misleading.

### 10.4 Deferred decisions / configuration smells

- **iOS App Store ID `6751166353`** is hard-coded in `hooks/useRatingPrompt.ts`. The Android package fallback in the same file (`com.yourcompany.healing-journey-tracker`) does **not** match the actual `app.json` Android package (`app.rork.healing_journey_tracker`).
- **iOS `buildNumber 1.1.0`** but **Android `versionCode 2`** — versioning is not aligned.
- **Cloudflare account id and stream domain are hard-coded as defaults** in `utils/cloudflare.ts`, even when their `EXPO_PUBLIC_*` env vars are unset, exposing them in any standalone build.
- **Admin password storage** in `utils/localStorage.ts` keeps the password in **plaintext** under `@admin_password`. This is gated behind `__DEV__` redirects, but the AsyncStorage value still persists.
- **`EXPO_PUBLIC_AUDIO_BASE_URL`** must point at `https://audio.healhiveapp.com` (or another host that serves the same filenames). The legacy Worker URL `https://healhive-audio.your-worker.workers.dev` no longer serves current meditation files (404).
- **No EAS configuration** in the repo. iOS ships through Xcode Cloud (`ci_scripts/ci_post_clone.sh`); Android has no committed CI/CD.
- **No automated tests for routes / UI.** Coverage is two unit tests; Detox is configured but has no specs in the repo.
- **35+ legacy `*_README.md` / `*_SUMMARY.md` documents** sit at the root of `expo/`. They are not consumed by code and are inconsistent with current behavior; they should be treated as historical, not as specs.
- **Cloudflare R2 public URL `https://YOUR_R2_PUBLIC_URL/...` is the production CDN for articles**, hard-coded in `utils/articlesDataLoader.ts`. There is no dev / prod split.
- **Mock Supabase client** silently absorbs all `from(...).select()/insert()/...` calls and returns `{data: null, error: null}`. If any future feature attempts real backend work without first replacing `lib/supabase.ts`, those calls will silently no-op.

---

## Build 12 (May 2026)

### Features shipped

**PostHog analytics integration**
- Anonymous-only event tracking, EU host (eu.i.posthog.com)
- Privacy-preserving config: disableGeoip, no autocapture, no PII
- Opt-out toggle in Settings → Privacy
- Events: screen views (auto), onboarding_completed, mood_logged, breathing_exercise_started/completed (with source property), meditation_started (with source/minutes), article_opened/bookmarked, milestone_completed, reminder_enabled, app_reset
- Build 12 events: surgery_added_onboarding (surgery_count), journal_entry_created/edited (word_count), injury_added_profile/removed (body_part)
- T&Cs updated with PostHog as named processor

**Journal feature** (app/journal.tsx)
- Free-form bullet-point editor in Calm Kit
- Bullet content saved as plain text with "• " prefix
- Swipe-to-delete (PanResponder pattern matching your-quotes.tsx)
- Search across all entries
- Slide-up edit view with KeyboardAvoidingView

**Time-aware Calm Kit recommendations** (app/(tabs)/calm-kit.tsx)
- DayPart logic: morning (6-11), midday (11-14), afternoon (14-18), evening (18-21), night (21+)
- Per-slot mappings to specific breathing/meditation content
- 5 daily-rotating context labels per slot via day-of-year modulo
- Auto-select via typed router params (videoId for breathing, trackId/minutes for meditation)
- Source tracking via 'source' param flowing through to analytics

**Multi-surgery data model** (types/injuries.ts, store/index.ts)
- New Injury and Surgery interfaces with full CRUD store actions
- Helper functions: getDaysSinceLastSurgery, getLatestSurgery
- onRehydrateStorage migration for existing users with legacy surgeryDate field
- Home screen day counters: one per injury, future dates handled ("X days until surgery"), 'Primary' label hidden when default
- Profile-edit screen: list injuries, add/remove, manage surgeries per injury
- Profile card: injuries summary replaces single surgery date

**Multi-surgery onboarding** (app/onboarding/step4.tsx)
- State machine: each surgery is 'editing' or 'confirmed'
- Confirmed surgeries become green-tick pills, max 3
- Only one editor visible at a time
- Keyboard-aware layout, footer hides on keyboard open
- Duplicate guard via existingPrimary check before addInjury

**Privacy reassurance screen** (app/onboarding/step3-privacy.tsx)
- Sits between step3 and step4
- Layered phone illustration: outer frame, notch, inner panel
- Pulsing lock badge with double outer ring extending beyond phone boundary (overflow: visible)
- Three bullets in green-dot rows
- Staggered entrance animations (phone, headline, bullets)

### Architectural decisions

- `videoId` and `trackId` params use typed object form (`router.push({ pathname, params })`) not string URLs for safer param handling
- breathingVideos JSON has `{ videos: [], tags: [], audioTracks: [] }` shape; access via `.videos`, not flat array
- Journal stays global for build 12, per-injury scoping deferred to later build
- Body part input deferred from onboarding; defaults to 'Primary' internally, hidden from display

### Known issues

- Pre-existing TS error in mood.tsx:480 (`COLORS.primaryDark` doesn't exist) — not from this work
- Pre-existing TS error in cloudflare-workers/worker-content.ts missing types — not from this work
- Pre-existing TS error in components/ArticlesList.tsx legacy
