// Theme constants for ROUTN app
// Dark mode by default, minimal, calm design

export const colors = {
  // Backgrounds
  bg: {
    primary: '#0A0A0B',
    secondary: '#141416',
    tertiary: '#1C1C1F',
    elevated: '#232326',
  },
  // Text
  text: {
    primary: '#FAFAFA',
    secondary: '#A1A1AA',
    tertiary: '#71717A',
    muted: '#52525B',
  },
  // Accent colors (subtle)
  accent: {
    blue: '#3B82F6',
    green: '#22C55E',
    amber: '#F59E0B',
    red: '#EF4444',
  },
  // Borders
  border: {
    subtle: '#27272A',
    default: '#3F3F46',
    strong: '#52525B',
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
} as const;

export const borderRadius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  full: 9999,
} as const;

export const fontSize = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
} as const;

export const fontWeight = {
  normal: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

// Animation durations
export const animation = {
  fast: 150,
  normal: 200,
  slow: 300,
} as const;

// Gym mode specific
export const gymMode = {
  fontSize: {
    base: 18,
    lg: 22,
    xl: 26,
  },
  spacing: {
    md: 20,
    lg: 28,
  },
  touchTarget: 56,
} as const;

// For use in StyleSheet
export const theme = {
  colors,
  spacing,
  borderRadius,
  fontSize,
  fontWeight,
  animation,
  gymMode,
} as const;

export type Theme = typeof theme;

// Re-export Colors for backward compatibility
export const Colors = {
  light: {
    text: colors.text.primary,
    background: colors.bg.primary,
    tint: colors.accent.blue,
    icon: colors.text.secondary,
    tabIconDefault: colors.text.tertiary,
    tabIconSelected: colors.text.primary,
  },
  dark: {
    text: colors.text.primary,
    background: colors.bg.primary,
    tint: colors.text.primary,
    icon: colors.text.secondary,
    tabIconDefault: colors.text.tertiary,
    tabIconSelected: colors.text.primary,
  },
} as const;
