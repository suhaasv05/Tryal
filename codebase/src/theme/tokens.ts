export const colors = {
  paper: '#F5F1E8',
  card: '#FFFDF8',
  line: '#E2DCCD',
  outline: '#CFC7B5',
  ink: '#1F1D1A',
  body: '#4F4A40',
  muted: '#6B655A',
  accent: '#2E6B4E',
  accentDark: '#1F4D38',
  accentTint: '#DDEBE2',
  accentWash: '#EAF2EC',
  onAccentMuted: '#CFE3D7',
  offDone: '#E9E3D6',
  amberBg: '#FBEBC8',
  amberText: '#6B4A00',
  white: '#FFFFFF',
} as const;

export const fonts = {
  display: 'Fraunces_600SemiBold',
  title: 'Fraunces_600SemiBold',
  body: 'Inter_400Regular',
  label: 'Inter_400Regular',
  button: 'Inter_600SemiBold',
  eyebrow: 'IBMPlexMono_500Medium',
  number: 'IBMPlexMono_500Medium',
  mono: 'IBMPlexMono_500Medium',
} as const;

export const typeScale = {
  display: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36 },
  title: { fontFamily: fonts.title, fontSize: 19, lineHeight: 26 },
  hero: { fontFamily: fonts.display, fontSize: 44, lineHeight: 48 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  label: { fontFamily: fonts.label, fontSize: 13, lineHeight: 17 },
  button: { fontFamily: fonts.button, fontSize: 16, lineHeight: 20 },
  eyebrow: {
    fontFamily: fonts.eyebrow,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.8,
  },
  number: { fontFamily: fonts.number, fontSize: 18, lineHeight: 24 },
} as const;

export const spacing = {
  screenHorizontal: 20,
  tabTop: 28,
  pushedTop: 20,
  xs: 4,
  sm: 8,
  md: 12,
  card: 16,
  block: 16,
  lg: 24,
  xl: 32,
} as const;

export const radii = {
  card: 16,
  button: 14,
  choice: 10,
  chip: 999,
} as const;

export const layout = {
  buttonHeight: 52,
  choiceHeight: 46,
  chipHeight: 36,
  tabBarHeight: 72,
  minTouchTarget: 44,
} as const;

export const tokens = { colors, fonts, typeScale, spacing, radii, layout };
