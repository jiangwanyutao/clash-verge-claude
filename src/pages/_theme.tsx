import getSystem from '@/utils/get-system'
const OS = getSystem()

const SYSTEM_FONT_FAMILY = `-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Geist Variable", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", "Microsoft YaHei", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji"${
  OS === 'windows' ? ', twemoji mozilla' : ''
}`

// Light Theme — Ice Blue (DESIGN.md v16)
export const defaultTheme = {
  primary_color: '#156cf6',
  secondary_color: '#38bdf8',
  primary_text: '#141821',
  secondary_text: '#586274',
  info_color: '#156cf6',
  error_color: '#c02020',
  warning_color: '#945206',
  success_color: '#0e7c47',
  background_color: '#eef0f5',
  font_family: SYSTEM_FONT_FAMILY,
}

// Dark Theme — Warm Obsidian & Amber (DESIGN.md v16)
export const defaultDarkTheme = {
  ...defaultTheme,
  primary_color: '#f59436',
  secondary_color: '#fbbf24',
  primary_text: '#f5f2ed',
  secondary_text: '#a69e94',
  background_color: '#121110',
  info_color: '#f59436',
  error_color: '#f87171',
  warning_color: '#f6c04c',
  success_color: '#3ad98b',
}

// Complete Airy Bento + macOS Vibrancy token system (DESIGN.md v16)
export const fcTokens = {
  light: {
    sidebar: 'rgba(235, 238, 245, 0.72)',
    sidebarBackdrop:
      'radial-gradient(ellipse 95% 65% at 15% 18%, rgba(166, 185, 255, 0.36) 0%, transparent 65%), radial-gradient(ellipse 85% 60% at 80% 82%, rgba(244, 191, 217, 0.28) 0%, transparent 65%), linear-gradient(180deg, #e7ecf7 0%, #eceef5 55%, #f1eaf0 100%)',
    sidebarRim: 'rgba(255, 255, 255, 0.68)',
    sidebarCard: 'rgba(255, 255, 255, 0.56)',
    canvas: '#eef0f5',
    card: '#ffffff',
    block: '#f2f4f8',
    blockHover: '#e8ecf3',
    inset: '#dfe4ee',
    line: 'rgba(15, 23, 42, 0.065)',
    fg: '#141821',
    sub: '#586274',
    primary: '#156cf6',
    primaryDeep: '#0e58d2',
    primarySoft: '#e5f0ff',
    primaryFg: '#ffffff',
    cookie: '#dfeeff',
    ok: '#0e7c47',
    okSoft: '#dcf5e7',
    warn: '#945206',
    warnSoft: '#fdf0d5',
    bad: '#c02020',
    badSoft: '#fee2e2',
    navActive: 'rgba(196, 206, 224, 0.42)',
    cardShadow:
      '0 2px 10px -4px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.03)',
    popperShadow:
      '0 18px 46px -10px rgba(15, 23, 42, 0.24), 0 0 0 0.5px rgba(15, 23, 42, 0.08)',
    modalDim: 'rgba(15, 23, 42, 0.32)',
    scrollThumb: 'rgba(15, 23, 42, 0.16)',
    scrollThumbHover: 'rgba(15, 23, 42, 0.32)',
  },
  dark: {
    sidebar: 'rgba(26, 24, 22, 0.78)',
    sidebarBackdrop:
      'radial-gradient(ellipse 90% 60% at 15% 18%, rgba(62, 48, 34, 0.45) 0%, transparent 65%), radial-gradient(ellipse 85% 60% at 85% 84%, rgba(74, 46, 24, 0.32) 0%, transparent 65%), linear-gradient(180deg, #181614 0%, #141210 100%)',
    sidebarRim: 'rgba(255, 255, 255, 0.09)',
    sidebarCard: 'rgba(255, 255, 255, 0.055)',
    canvas: '#121110',
    card: '#1d1b18',
    block: '#282420',
    blockHover: '#322d27',
    inset: '#342f2a',
    line: 'rgba(255, 255, 255, 0.075)',
    fg: '#f5f2ed',
    sub: '#a69e94',
    primary: '#f59436',
    primaryDeep: '#e07d20',
    primarySoft: 'rgba(245, 148, 54, 0.18)',
    primaryFg: '#17120c',
    cookie: 'rgba(245, 148, 54, 0.12)',
    ok: '#3ad98b',
    okSoft: 'rgba(58, 217, 139, 0.16)',
    warn: '#f6c04c',
    warnSoft: 'rgba(246, 192, 76, 0.18)',
    bad: '#f87171',
    badSoft: 'rgba(248, 113, 113, 0.16)',
    navActive: 'rgba(255, 255, 255, 0.09)',
    cardShadow: '0 2px 10px -2px rgba(0, 0, 0, 0.38)',
    popperShadow:
      '0 22px 54px -10px rgba(0, 0, 0, 0.65), 0 0 0 0.5px rgba(255, 255, 255, 0.10)',
    modalDim: 'rgba(0, 0, 0, 0.62)',
    scrollThumb: 'rgba(255, 255, 255, 0.16)',
    scrollThumbHover: 'rgba(255, 255, 255, 0.32)',
  },
} as const

// Legacy glass token aliases mapped cleanly to crisp Airy Bento surfaces
export const glassTokens = {
  light: {
    windowSurface: fcTokens.light.canvas,
    glass: fcTokens.light.card,
    glassStrong: fcTokens.light.card,
    edge: fcTokens.light.line,
    hairline: fcTokens.light.line,
    muted: fcTokens.light.block,
    highlight: 'rgba(255, 255, 255, 0.85)',
    veil: 'rgba(255, 255, 255, 0)',
  },
  dark: {
    windowSurface: fcTokens.dark.canvas,
    glass: fcTokens.dark.card,
    glassStrong: fcTokens.dark.card,
    edge: fcTokens.dark.line,
    hairline: fcTokens.dark.line,
    muted: fcTokens.dark.block,
    highlight: 'rgba(255, 255, 255, 0.08)',
    veil: 'rgba(18, 17, 16, 0.72)',
  },
} as const

export const glassRadius = {
  window: 18,
  card: 22,
  control: 12,
} as const

export const glassBlur = {
  window: 'blur(42px) saturate(185%)',
  card: 'none',
  overlay: 'blur(24px) saturate(160%)',
} as const
