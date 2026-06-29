// Feature flags for controlling app features
// This allows for safe rollback of features by simply changing the flag values

export const FEATURE_FLAGS = {
  // Privacy disclaimers around surgery date input
  PRIVACY_DISCLAIMERS_ENABLED: true,
  
  // Whether to show disclaimers in settings
  PRIVACY_DISCLAIMERS_IN_SETTINGS: true,
  
  // Whether to show disclaimers in onboarding
  PRIVACY_DISCLAIMERS_IN_ONBOARDING: true,
  
  // Whether to show disclaimers in surgery date picker
  PRIVACY_DISCLAIMERS_IN_PICKER: true,
};

// Helper function to check if a feature is enabled
export const isFeatureEnabled = (feature: keyof typeof FEATURE_FLAGS): boolean => {
  return FEATURE_FLAGS[feature] === true;
};

// Helper function to get feature flag value
export const getFeatureFlag = <K extends keyof typeof FEATURE_FLAGS>(
  feature: K
): typeof FEATURE_FLAGS[K] => {
  return FEATURE_FLAGS[feature];
};
