# HealHive — Security & Privacy Rules

Apply to every change. HealHive is local-first and health-adjacent.

## Analytics

- PostHog events carry non-identifying values only: counts, enums, booleans.
- Forbidden as analytics properties: mood scores/values, mood notes, journal text or titles, surgery dates, injury dates, user names, milestone content, free-text body part, raw screen paths containing dynamic IDs.
- `autocapture` must be explicitly false.
- Respect the analytics opt-out: no capture when analyticsEnabled is false.

## Logging

- No PII or health data in logs on production-reachable paths.
- Debug logs must be wrapped in `if (__DEV__)`.
- Caught errors: `console.error` without echoing user content.

## Storage

- All user data keys namespaced, wrapped in try/catch, cleared by Reset App.
- No plaintext secrets in AsyncStorage. `expo-secure-store` for anything sensitive. `@admin_password` is dev-only and must never ship enabled.
- Zustand `partialize` is an explicit whitelist; never persist transient state.

## Network

- Outbound calls limited to: Cloudflare R2/Workers/Stream (read-only GET/HEAD) and PostHog anonymous events.
- No request body may contain user-authored data.
- No HealHive-owned backend, auth, or sync endpoint.

## Copy integrity

- Legal, privacy, and disclaimer copy must describe actual behaviour.
- A change to what data moves requires the matching copy change in the same PR.

## Sensitive changes — show diff before applying

Analytics, storage/persistence, logging, privacy/legal copy, network code, anything touching mood/journal/surgery/injury data.
