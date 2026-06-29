/**
 * "Warm organic recovery" palette + type for the restyled in-app screens
 * (Today, Daily prompt, Settings). Carries the atmospheric identity from
 * onboarding into the product. Scoped on purpose: this does NOT replace the
 * global `constants/colors.ts` (doing so would restyle every untouched screen).
 * Migrate screens to these tokens as they're restyled.
 *
 * Source: HealHive colours PDF / design-system tokens.
 */
export const APP_COLORS = {
  // Teal (trust)
  teal: "#102C3E",
  tealDeep: "#077070",
  mint: "#89CCB9",
  mintSoft: "#C5D9D5",
  mintWash: "#DAF0EC",

  // Cream foundation
  cream: "#F8F4ED",
  creamSunken: "#F3EDE3",
  creamWarm: "#EDE4D8",
  hairline: "#E5D9CC",
  paper: "#FEFAF5",

  // Ink ramp (text on cream)
  ink: "#102C3E",
  inkSecondary: "#3D4F4A",
  inkMuted: "#6E7A74",
  inkFaint: "#9AA39D",

  // Terracotta (selected / milestone)
  terracotta: "#D08C60",
  terracottaText: "#B26A3E",
  terracottaHalo: "#FBEAD9",
  terracottaPill: "#F4E0D0",

  // Bright orange (activity)
  orange: "#F4A261",
  orangeLight: "#F9B271",
  orangeTile: "#FFE1A2",
  orangeIcon: "#C9852B",

  // Soft apricot / yellow
  apricot: "#F2CC8F",
  yellowTile: "#FFF3C4",

  // Deep coral (emphasis / danger)
  coral: "#E07A5F",
  coralText: "#C2553B",
  coralSubText: "#C07A68",
  coralSoft: "#FBE6DF",
  coralBorder: "#F3C9BD",
  coralTile: "#F6D2C7",

  // Status
  success: "#4A6B52",
  successSoft: "#E4EDE4",

  white: "#FFFFFF",
  whiteT60: "rgba(255,255,255,0.6)",

  // Focus ring
  focusRing: "rgba(7,112,112,0.45)",
} as const;

/** Cream screen gradient used by Today + Settings backgrounds. */
export const APP_CREAM_GRADIENT = [
  "#F8F4ED",
  "#F3EBDD",
  "#EFE3CF",
] as const satisfies readonly [string, string, ...string[]];

export const APP_RADIUS = {
  card: 20,
  control: 16,
  controlSm: 12,
  pill: 999,
} as const;

/**
 * Font families. Newsreader (serif, warm accents) + Hanken Grotesk are loaded
 * globally in app/_layout.tsx. Serif is used sparingly: greeting name, the
 * recovery-focus line, and the daily-prompt quote/question.
 */
export const APP_FONTS = {
  serif: "Newsreader_500Medium",
  serifRegular: "Newsreader_400Regular",
  serifItalic: "Newsreader_500Medium_Italic",
  sans: "HankenGrotesk_400Regular",
  sansMedium: "HankenGrotesk_500Medium",
  sansSemiBold: "HankenGrotesk_600SemiBold",
  sansBold: "HankenGrotesk_700Bold",
} as const;
