/**
 * Design tokens for Albird Maps ("Warm Tactile Cartography", DESIGN.md).
 * All foreground/background pairs were verified against WCAG 2.2 AA (>= 4.5:1 normal text).
 */
export const colors = {
  ivoryPaper: "#F7F7F2",
  cleanWhite: "#FFFFFF",
  warmStone: "#EEECE4",
  sandBorder: "#E5E3DC",
  charcoalPlum: "#3A2F3A",
  mutedPlumSlate: "#645864",

  /** Single primary CTA accent (#FFFFFF on #C92A25 = 5.47:1 WCAG AA+). */
  albirdCrimson: "#C92A25",

  /**
   * Mascot body and large graphic pin fill ONLY.
   * NEVER use behind small white text (contrast 3.25:1 fails WCAG AA).
   */
  albirdMascotRed: "#FF4F4A",
  albirdWingDarkRed: "#E03A36",

  /** Beak gold (#3A2F3A on #FFC81E = 8.21:1 WCAG AAA). */
  beakGold: "#FFC81E",
  beakOrange: "#FF9F0F",

  /** Warning amber (#8F5100 on #FFF7E0 = 5.87:1 WCAG AA+). */
  warningAmberText: "#8F5100",
  warningAmberBg: "#FFF7E0",

  /** Wing forest (#2E7D17 on #FFFFFF = 5.17:1; #ECFDF3 = 4.90:1). */
  wingForestText: "#2E7D17",
  wingForestBg: "#ECFDF3",
  wingAccentGreen: "#5FC41A",

  /** Guard reject crimson (#B42318 on #FEF2F2 = 6.01:1). */
  guardRejectText: "#B42318",
  guardRejectBg: "#FEF2F2",

  baseRouteSlate: "#7D777D",
  userGpsBlue: "#2563EB",
} as const;

export const fonts = {
  sansRegular: "PlusJakartaSans_400Regular",
  sansMedium: "PlusJakartaSans_500Medium",
  sansSemiBold: "PlusJakartaSans_600SemiBold",
  sansBold: "PlusJakartaSans_700Bold",
  monoRegular: "JetBrainsMono_400Regular",
  monoMedium: "JetBrainsMono_500Medium",
  monoSemiBold: "JetBrainsMono_600SemiBold",
  monoBold: "JetBrainsMono_700Bold",
} as const;

export const radii = {
  sheet: 20,
  card: 16,
  input: 12,
  chip: 10,
  meter: 6,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const touchTarget = {
  min: 48,
  primaryCta: 52,
} as const;
