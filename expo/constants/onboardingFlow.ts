/**
 * Onboarding screens that render the atmospheric StepDots, in display order.
 * The Welcome screen (app/index) sits before this flow and shows no pips.
 */
export const ONBOARDING_PROGRESS_ROUTES = [
  'founder',
  'step3-privacy',
  'step4',
  'step5',
  'step7',
  'step12',
] as const;

export type OnboardingProgressRoute = (typeof ONBOARDING_PROGRESS_ROUTES)[number];

export function getOnboardingProgress(route: OnboardingProgressRoute): {
  currentStep: number;
  totalSteps: number;
} {
  const index = ONBOARDING_PROGRESS_ROUTES.indexOf(route);
  return {
    currentStep: index + 1,
    totalSteps: ONBOARDING_PROGRESS_ROUTES.length,
  };
}
