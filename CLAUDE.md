# HealHive — Project Rules

HealHive is a local-first iOS recovery companion. React Native, Expo SDK 53,
Expo Router 5, Zustand + AsyncStorage. No backend, no accounts, no sync.

## Core promises — do not break these

- Local-first. All personal recovery data (moods, journal, surgery/injury dates, milestones) lives only on the device in AsyncStorage. It must never be transmitted off-device.
- No backend, no accounts, no sync in v1.
- Analytics (PostHog) is anonymous and non-identifying ONLY. No health data, no PII in any event name or property value.
- Network is read-only and content-only: Cloudflare R2/Workers/Stream fetches and anonymous analytics. Nothing else leaves the device.

## Hard rules

- Never send mood values, mood notes, journal text, surgery/injury dates, names, or milestone content to analytics. Properties must be counts, enums, or booleans.
- Never log PII or health data on production paths. `console.error` for caught errors only, never echoing user content. Debug logs must be `__DEV__`-gated.
- Reset App must clear every AsyncStorage key the app writes.
- No "free forever" / "always free" copy. The app is currently free. Present-tense "free" only.
- Any in-app purchase, if added, must validate via Apple StoreKit receipt and must never introduce an account or a backend.
- Legal/privacy/disclaimer copy must match actual app behaviour. If you change data behaviour, the copy claim changes with it in the same change.

## Workflow

- Code changes are made via Cursor prompts, one atomic task at a time.
- Show a diff before applying any change to analytics, storage, logging, privacy copy, or network code.
- expo-doctor is a mandatory pre-build step.
