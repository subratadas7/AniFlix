import '@/global.css';

import { Platform } from 'react-native';

export const AniFlixColors = {
  // Core dark cinematic surfaces (Crunchyroll-inspired neutral obsidian, original AniFlix identity)
  bg: '#0F0F0F',
  bgElevated: '#181818',
  surface: '#202020',
  surfaceElevated: '#282828',
  surfaceHighlight: '#303030',

  // Subtle surface overlays & crisp borders (no heavy purple glassmorphism)
  glassBg: 'rgba(24, 24, 24, 0.92)',
  glassBgStrong: 'rgba(15, 15, 15, 0.96)',
  glassTint: 'rgba(255, 255, 255, 0.04)',
  glassBorder: '#303030',
  glassBorderSubtle: '#262626',

  // Primary orange accent — reserved for key CTAs, active nav, progress, and selected states
  accent: '#F47521',
  accentHover: '#FF8A3D',
  accentMuted: 'rgba(244, 117, 33, 0.16)',
  accentBorder: 'rgba(244, 117, 33, 0.45)',

  // Text hierarchy
  text: '#FFFFFF',
  textSecondary: '#A3A3A3',
  textMuted: '#737373',

  // Semantic status accents
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#EF4444',
  info: '#38BDF8',
} as const;

export const Colors = {
  light: {
    text: AniFlixColors.text,
    background: AniFlixColors.bg,
    backgroundElement: AniFlixColors.surface,
    backgroundSelected: AniFlixColors.surfaceHighlight,
    textSecondary: AniFlixColors.textSecondary,
  },
  dark: {
    text: AniFlixColors.text,
    background: AniFlixColors.bg,
    backgroundElement: AniFlixColors.surface,
    backgroundSelected: AniFlixColors.surfaceHighlight,
    textSecondary: AniFlixColors.textSecondary,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radii = {
  xs: 4,
  sm: 4,
  md: 6,
  lg: 8,
  xl: 10,
  pill: 999,
} as const;

export const BottomTabInset = Platform.select({ ios: 76, android: 76, web: 24 }) ?? 24;
export const MaxContentWidth = 1360;
