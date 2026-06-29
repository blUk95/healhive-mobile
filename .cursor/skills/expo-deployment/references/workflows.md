# EAS Workflows

Use EAS Workflows to automate build, submit, and web deploy tasks.

## Release on main

```yaml
name: Release

on:
  push:
    branches: [main]

jobs:
  ios-build:
    type: build
    params:
      platform: ios
      profile: production

  android-build:
    type: build
    params:
      platform: android
      profile: production

  ios-submit:
    type: submit
    needs: [ios-build]
    params:
      platform: ios
      profile: production

  android-submit:
    type: submit
    needs: [android-build]
    params:
      platform: android
      profile: production
```

## PR preview for web

```yaml
name: Web Preview

on:
  pull_request:
    branches: [main]

jobs:
  web-deploy:
    type: deploy
```

## Notes

- Keep production profile credentials configured in Expo.
- Use branch protection so release runs only after checks pass.
