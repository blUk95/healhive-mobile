/**
 * Onboarding-only palette. Locked HealHive colours for the onboarding shell
 * and shared onboarding chrome — not used by main app screens.
 */
export const ONBOARDING_COLORS = {
  /** Warm cream — primary onboarding background */
  cream: "#F8F4ED",
  /** Terracotta — primary onboarding accent */
  terracotta: "#8F4F33",

  /** Mid cream for subtle shell gradient depth */
  creamMid: "#F3EDE3",
  /** Warm cream wash with terracotta undertone */
  creamWarm: "#EDE4D8",

  /** Muted track for progress bar (warm neutral, no lavender) */
  progressTrack: "#E5D9CC",

  /** Primary body text — warm brown */
  text: "#4A3228",
  /** Secondary / muted text */
  textSecondary: "#6B5347",

  white: "#FFFFFF",
  cardBackground: "#FFFFFF",
  border: "#E5D9CC",
  shadow: "#4A3228",

  /** Soft accent fill (replaces legacy sage in onboarding) */
  accentSoft: "#EDE4D8",
  /** Selected / highlighted surface */
  accentSelected: "#E8D4C8",

  /** Muted semantic green — trust/success (privacy lock, confirmed checkmarks) */
  semanticSuccess: "#4A6B52",
  semanticSuccessSoft: "rgba(74, 107, 82, 0.12)",
  semanticSuccessRing: "rgba(74, 107, 82, 0.25)",
} as const;

export const ONBOARDING_GRADIENT = [
  ONBOARDING_COLORS.cream,
  ONBOARDING_COLORS.creamMid,
  ONBOARDING_COLORS.creamWarm,
] as const satisfies readonly [string, string, ...string[]];

/**
 * "Atmospheric" onboarding palette — deep teal grounds trust (Welcome,
 * Privacy), warm cream gradients carry atmosphere between. Serif headlines,
 * organic pebble shapes, palette-as-wayfinding: teal = trust, apricot /
 * terracotta = warmth, coral = selected / earned.
 */
export const ATMOSPHERIC = {
  /** Deep teal anchor (dark screens) */
  teal: "#102C3E",
  tealDeep: "#0B2330",
  tealSoft: "#15333F",
  /** Sage accent on teal */
  sage: "#89CCB9",
  /** Muted teal accent / italic on warm */
  tealAccent: "#077070",

  /** Apricot — high-contrast CTA on teal */
  apricot: "#F2CC8F",
  /** Gold pip */
  gold: "#F4D35E",
  /** Coral / terracotta — selected & earned */
  coral: "#E07A5F",
  coralDeep: "#C25A3F",

  /** Cream text on teal */
  cream: "#FBEFDD",
  /** Ink — dark text on warm + dark CTA */
  ink: "#102C3E",

  /** Soft surface tints on warm cards */
  cardWarm: "rgba(255,252,246,0.8)",
  cardWarmSolid: "#FFFCF6",
} as const;

/** Deep teal screen gradient (Welcome, Privacy). */
export const ATMOSPHERIC_TEAL_GRADIENT = [
  "#15333F",
  "#102C3E",
  "#0B2330",
] as const satisfies readonly [string, string, ...string[]];

/** Warm cream screen gradient (Founder, Recovery, Name, Milestones, Payoff). */
export const ATMOSPHERIC_WARM_GRADIENT = [
  "#F7E7CD",
  "#F2DBBC",
  "#EBCBA4",
] as const satisfies readonly [string, string, ...string[]];

