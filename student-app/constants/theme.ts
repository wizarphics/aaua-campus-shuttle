// Design tokens for the student app. Mirrored in tailwind.config.js so the
// same values are available as className utilities and as literal colours for
// components such as ActivityIndicator, Map markers and icon fills.
export const colors = {
  primary: '#0B3D2E',
  primaryDark: '#082E23',
  primaryLight: '#0F6E56',
  primarySoft: '#E7F1EC',
  accent: '#E8B84B',
  accentSoft: '#FFF4D8',
  surface: '#F7F6F2',
  surfaceCard: '#FFFFFF',
  surfaceMuted: '#F1F0EA',
  textPrimary: '#1A1A1A',
  textSecondary: '#6B6B66',
  border: '#E2E0D5',
  borderStrong: '#CDCABC',
  success: '#0F6E56',
  warning: '#B77B0B',
  danger: '#A32D2D',
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
} as const;

export const shadow = {
  card: {
    shadowColor: '#0B3D2E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 3,
  },
  floating: {
    shadowColor: '#0B3D2E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 8,
  },
} as const;
