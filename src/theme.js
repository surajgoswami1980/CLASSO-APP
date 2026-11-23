// Shared mobile design tokens. Existing token names remain stable for every screen.
export const colors = {
  primary: '#1769E0',
  primary700: '#0F4FB8',
  primary800: '#0B3E91',
  primaryLight: '#E8F1FF',
  primarySoft: '#F3F7FF',
  cyan: '#0891B2',
  cyanLight: '#CFFAFE',
  navy: '#082B5B',
  navy900: '#061D40',
  bg: '#F4F7FC',
  canvas: '#F4F8FE',
  card: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceMuted: '#F8FAFD',
  border: '#DCE4EF',
  borderLight: '#EAF0F7',
  text: '#10213B',
  textMuted: '#5D6B82',
  textLight: '#8794A8',
  white: '#FFFFFF',
  green: '#15803D',
  greenBg: '#DCFCE7',
  red: '#C92A2A',
  redBg: '#FEECEC',
  amber: '#B86900',
  amberBg: '#FFF2D6',
  purple: '#6D3CC7',
  purpleBg: '#F1EAFE',
  teal: '#0F8278',
  tealBg: '#D8F7F2',
  sky: '#087EBC',
  skyBg: '#E1F4FD',
  pink: '#C12768',
  pinkBg: '#FCE8F1',
  indigo: '#4549C7',
  indigoBg: '#E9EAFF',
};

export const gradients = {
  brand: ['#1769E0', '#0B3E91'],
  brandDeep: ['#0F4FB8', '#061D40'],
  promo: ['#0C8EC4', '#1769E0'],
};

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  xxl: 28,
  full: 999,
};

export const typography = {
  caption: { fontSize: 11, lineHeight: 16 },
  bodySmall: { fontSize: 13, lineHeight: 19 },
  body: { fontSize: 15, lineHeight: 22 },
  title: { fontSize: 18, lineHeight: 24, fontWeight: '700' },
  heading: { fontSize: 24, lineHeight: 30, fontWeight: '800' },
};

// One shadow vocabulary across iOS and Android. Elevation keeps cards legible
// on Android while the subtle shadow values avoid heavy floating surfaces.
export const shadows = {
  card: {
    shadowColor: '#10213B',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 3,
  },
  raised: {
    shadowColor: '#061D40',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.13,
    shadowRadius: 16,
    elevation: 7,
  },
};

export const layout = {
  screenPadding: 16,
  minTouchTarget: 44,
};