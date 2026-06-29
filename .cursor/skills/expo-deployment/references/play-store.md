# Google Play Store Submission

## One-time setup

- Create Google Play Console app.
- Create a service account with release permissions.
- Download JSON key and store securely.
- Reference key in `eas.json` submit profile.

## Build and submit

```bash
npx eas-cli@latest build -p android --profile production --submit
```

## Track progression

Internal -> Closed -> Open -> Production

## Pre-submit checks

- Data safety form is complete.
- Content rating is set.
- Store listing, screenshots, and policy links are up to date.
