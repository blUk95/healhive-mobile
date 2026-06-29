/**
 * Onboarding "Atmospheric" typography. Newsreader (serif) carries the
 * headlines with one italic accent per screen; Hanken Grotesk carries body
 * and UI text. Family names match the keys registered in `useFonts` in
 * app/_layout.tsx — keep them in sync.
 */
export const ONBOARDING_FONTS = {
  /** Serif headline — Newsreader Medium */
  serif: "Newsreader_500Medium",
  /** Serif italic accent inside a headline */
  serifItalic: "Newsreader_500Medium_Italic",
  /** Lighter serif (used for large display headlines) */
  serifRegular: "Newsreader_400Regular",
  /** Heavier serif */
  serifSemiBold: "Newsreader_600SemiBold",

  /** Body / UI sans — Hanken Grotesk */
  sans: "HankenGrotesk_400Regular",
  sansMedium: "HankenGrotesk_500Medium",
  sansSemiBold: "HankenGrotesk_600SemiBold",
  sansBold: "HankenGrotesk_700Bold",
  sansExtraBold: "HankenGrotesk_800ExtraBold",
} as const;
