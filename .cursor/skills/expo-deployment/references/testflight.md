# TestFlight Submission

## Prerequisites

- Apple Developer membership is active.
- App exists in App Store Connect.
- Bundle identifier matches your Expo app config.

## Build and submit

```bash
npx eas-cli@latest build -p ios --profile production --submit
```

## Credential setup

```bash
npx eas-cli@latest credentials
```

## Common checks before submit

- App privacy details are completed.
- App category and age rating are configured.
- Test notes are present for beta reviewers.
