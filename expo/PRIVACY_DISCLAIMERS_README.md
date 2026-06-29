# Privacy Disclaimers Feature

## Overview

This feature adds clear, non-intrusive privacy disclaimers around surgery date inputs throughout the app. The disclaimers inform users that their data stays local, is never shared, and is only used for personalization purposes.

## Components

### PrivacyDisclaimer Component
- **Location**: `components/PrivacyDisclaimer.tsx`
- **Variants**: 
  - `compact`: Small info bar with "Learn more" link
  - `full`: Detailed disclaimer with optional checkbox
- **Features**:
  - Modal with comprehensive privacy information
  - Optional acknowledgment checkbox
  - Feature-flagged for easy rollback

### Feature Flags
- **Location**: `utils/featureFlags.ts`
- **Controls**:
  - `PRIVACY_DISCLAIMERS_ENABLED`: Master switch for all disclaimers
  - `PRIVACY_CHECKBOX_ENABLED`: Shows acknowledgment checkbox in onboarding
  - `PRIVACY_DISCLAIMERS_IN_SETTINGS`: Shows disclaimers in settings screen
  - `PRIVACY_DISCLAIMERS_IN_ONBOARDING`: Shows disclaimers in onboarding
  - `PRIVACY_DISCLAIMERS_IN_PICKER`: Shows disclaimers in surgery date picker

## Implementation Locations

### 1. Onboarding Step 4 (Surgery Date Input)
- **File**: `app/onboarding/step4.tsx`
- **Variant**: `full` with optional checkbox
- **Position**: Below the date picker
- **Feature Flag**: `PRIVACY_DISCLAIMERS_IN_ONBOARDING`

### 2. Surgery Date Picker Screen
- **File**: `app/surgery-date-picker.tsx`
- **Variant**: `compact`
- **Position**: Below the date picker
- **Feature Flag**: `PRIVACY_DISCLAIMERS_IN_PICKER`

### 3. Settings Screen
- **File**: `app/(tabs)/settings.tsx`
- **Variant**: `compact`
- **Position**: Below the surgery date setting item
- **Feature Flag**: `PRIVACY_DISCLAIMERS_IN_SETTINGS`

## Key Messages

The disclaimers communicate:

1. **Local Storage**: Data stays on device, never transmitted
2. **No Sharing**: Never shared with us or third parties
3. **Purpose**: Only used for personalization and milestones
4. **Not Medical Advice**: App is for support, not medical decisions
5. **User Control**: Complete control over data deletion

## Safety Features

### Feature Flagging
- All disclaimers are controlled by feature flags
- Easy to disable by setting flags to `false`
- No code changes required for rollback

### Non-Blocking Design
- Disclaimers don't prevent app usage
- Optional acknowledgment checkbox
- Users can proceed without acknowledging

### Additive Implementation
- No existing functionality modified
- Only adds new UI elements
- Existing flow remains unchanged

## Testing

### Manual Testing
1. **Onboarding**: Go through onboarding flow, check disclaimer appears in step 4
2. **Settings**: Navigate to settings, check disclaimer appears below surgery date
3. **Date Picker**: Open surgery date picker, check compact disclaimer appears
4. **Modal**: Tap "Learn more" to verify modal opens with full details
5. **Feature Flags**: Test with flags disabled to ensure clean rollback

### Feature Flag Testing
```typescript
// Disable all disclaimers
FEATURE_FLAGS.PRIVACY_DISCLAIMERS_ENABLED = false;

// Disable specific locations
FEATURE_FLAGS.PRIVACY_DISCLAIMERS_IN_ONBOARDING = false;
FEATURE_FLAGS.PRIVACY_DISCLAIMERS_IN_SETTINGS = false;
FEATURE_FLAGS.PRIVACY_DISCLAIMERS_IN_PICKER = false;

// Enable checkbox in onboarding
FEATURE_FLAGS.PRIVACY_CHECKBOX_ENABLED = true;
```

## Rollback Procedure

To completely remove the privacy disclaimers:

1. **Disable all flags**:
   ```typescript
   FEATURE_FLAGS.PRIVACY_DISCLAIMERS_ENABLED = false;
   ```

2. **Remove component imports** (optional):
   - Remove `PrivacyDisclaimer` imports from affected files
   - Remove `isFeatureEnabled` and `getFeatureFlag` imports

3. **Remove component usage** (optional):
   - Remove `<PrivacyDisclaimer />` components from JSX

The app will function exactly as before with no disclaimers visible.

## Future Enhancements

- Analytics tracking for disclaimer interactions
- Localization support for different languages
- Customizable disclaimer content
- A/B testing for different disclaimer styles
- Integration with app privacy policy updates
