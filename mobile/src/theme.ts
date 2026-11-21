/**
 * Design tokens, mirroring the web app's "answer sheet" system
 * (app/globals.css) so both apps feel like one product.
 */
export const colors = {
  ink: '#16223f',
  ink2: '#3a4767',
  muted: '#66728f',
  line: '#dbe0eb',
  lineStrong: '#c3cadb',
  paper: '#f4f6fa',
  card: '#ffffff',
  brand: '#2346d8',
  brandStrong: '#1a35a8',
  brandSoft: '#e8edff',
  pen: '#c9354a',
  penSoft: '#fcebee',
  pass: '#0f7d56',
  passSoft: '#e2f4ec',
  warn: '#a86a10',
  warnSoft: '#fff3d9',
  mark: '#ffe45c',
  white: '#ffffff',
} as const;

/**
 * Android picks custom fonts by file name, not by fontWeight, so each weight
 * is its own family. Always set type through these.
 */
export const fonts = {
  body: 'PublicSans_400Regular',
  bodyMedium: 'PublicSans_500Medium',
  bodySemibold: 'PublicSans_600SemiBold',
  bodyBold: 'PublicSans_700Bold',
  display: 'BricolageGrotesque_700Bold',
  displaySemibold: 'BricolageGrotesque_600SemiBold',
} as const;

export const radius = { control: 6, panel: 10, pill: 999 } as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const type = {
  hero: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, color: colors.ink, letterSpacing: -0.5 },
  title: { fontFamily: fonts.display, fontSize: 24, lineHeight: 28, color: colors.ink, letterSpacing: -0.3 },
  heading: { fontFamily: fonts.displaySemibold, fontSize: 18, lineHeight: 23, color: colors.ink },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.ink },
  bodyStrong: { fontFamily: fonts.bodySemibold, fontSize: 15, lineHeight: 22, color: colors.ink },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.muted },
  smallStrong: { fontFamily: fonts.bodySemibold, fontSize: 13, lineHeight: 18, color: colors.ink2 },
  label: { fontFamily: fonts.bodySemibold, fontSize: 14, lineHeight: 20, color: colors.ink },
  number: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32, color: colors.ink, fontVariant: ['tabular-nums' as const] },
} as const;

/** Minimum comfortable touch target (Android and Apple guidelines). */
export const TOUCH = 44;
