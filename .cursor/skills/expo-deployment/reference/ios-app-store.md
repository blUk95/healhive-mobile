# iOS App Store Submission

## Submission flow

1. Build iOS production artifact with EAS.
2. Submit build to App Store Connect.
3. Attach build to a new App Store version.
4. Complete export compliance and review details.
5. Submit for review.

## Build + submit command

```bash
npx eas-cli@latest build -p ios --profile production --submit
```

## Review readiness checklist

- App Review contact details are valid.
- Sign-in credentials are provided if login is required.
- In-app purchases are in approved state (if used).
- App privacy and nutrition labels are accurate.
