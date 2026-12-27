import { alpha, createTheme, Theme as MuiTheme, Shadows } from '@mui/material'
import {
  getCurrentWebviewWindow,
  WebviewWindow,
} from '@tauri-apps/api/webviewWindow'
import { Theme as TauriOsTheme } from '@tauri-apps/api/window'
import { useEffect, useMemo } from 'react'

import { useVerge } from '@/hooks/use-verge'
import {
  defaultDarkTheme,
  defaultTheme,
  fcTokens,
  glassBlur,
  glassRadius,
  glassTokens,
} from '@/pages/_theme'
import { useSetThemeMode, useThemeMode } from '@/services/states'
import getSystem from '@/utils/get-system'

import { createGlassComponents } from './glass-components'

const CSS_INJECTION_SCOPE_ROOT = '[data-css-injection-root]'
const CSS_INJECTION_SCOPE_LIMIT =
  ':is(.monaco-editor .view-lines, .monaco-editor .view-line, .monaco-editor .margin, .monaco-editor .margin-view-overlays, .monaco-editor .view-overlays, .monaco-editor [class^="mtk"], .monaco-editor [class*=" mtk"])'
const TOP_LEVEL_AT_RULES = [
  '@charset',
  '@import',
  '@namespace',
  '@font-face',
  '@keyframes',
  '@counter-style',
  '@page',
  '@property',
  '@font-feature-values',
  '@color-profile',
]
let cssScopeSupport: boolean | null = null

const canUseCssScope = () => {
  if (cssScopeSupport !== null) {
    return cssScopeSupport
  }
  try {
    const testStyle = document.createElement('style')
    testStyle.textContent = '@scope (:root) { }'
    document.head.appendChild(testStyle)
    cssScopeSupport = !!testStyle.sheet?.cssRules?.length
    document.head.removeChild(testStyle)
  } catch {
    cssScopeSupport = false
  }
  return cssScopeSupport
}

const wrapCssInjectionWithScope = (css?: string) => {
  if (!css?.trim()) {
    return ''
  }
  const lowerCss = css.toLowerCase()
  const hasTopLevelOnlyRule = TOP_LEVEL_AT_RULES.some((rule) =>
    lowerCss.includes(rule),
  )
  if (hasTopLevelOnlyRule) {
    return null
  }
  const scopeRoot = CSS_INJECTION_SCOPE_ROOT
  const scopeLimit = `${CSS_INJECTION_SCOPE_LIMIT} > *`
  const scopedBlock = `@scope (${scopeRoot}) to (${scopeLimit}) {
${css}
}`
  return scopedBlock
}

/**
 * custom theme
 */
export const useCustomTheme = () => {
  const appWindow: WebviewWindow = useMemo(() => getCurrentWebviewWindow(), [])
  const { verge } = useVerge()
  const { theme_mode, theme_setting } = verge ?? {}
  const mode = useThemeMode()
  const setMode = useSetThemeMode()
  const userBackgroundImage = theme_setting?.background_image || ''
  const hasUserBackground = !!userBackgroundImage

  useEffect(() => {
    if (theme_mode === 'light' || theme_mode === 'dark') {
      setMode(theme_mode)
    }
  }, [theme_mode, setMode])

  useEffect(() => {
    if (theme_mode !== 'system') {
      return
    }

    let isMounted = true

    const timerId = setTimeout(() => {
      if (!isMounted) return
      appWindow
        .theme()
        .then((systemTheme) => {
          if (isMounted && systemTheme) {
            setMode(systemTheme)
          }
        })
        .catch((err) => {
          console.error('Failed to get initial system theme:', err)
        })
    }, 0)

    const unlistenPromise = appWindow.onThemeChanged(({ payload }) => {
      if (isMounted) {
        setMode(payload)
      }
    })

    return () => {
      isMounted = false
      clearTimeout(timerId)
      unlistenPromise
        .then((unlistenFn) => {
          if (typeof unlistenFn === 'function') {
            unlistenFn()
          }
        })
        .catch((err) => {
          console.error('Failed to unlisten from theme changes:', err)
        })
    }
  }, [theme_mode, appWindow, setMode])

  useEffect(() => {
    if (theme_mode === undefined) {
      return
    }

    if (theme_mode === 'system') {
      appWindow.setTheme(null).catch((err) => {
        console.error(
          'Failed to set window theme to follow system (setTheme(null)):',
          err,
        )
      })
    } else if (mode) {
      appWindow.setTheme(mode as TauriOsTheme).catch((err) => {
        console.error(`Failed to set window theme to ${mode}:`, err)
      })
    }
    if (getSystem() === 'macos' && mode) {
      const background = mode === 'light' ? defaultTheme : defaultDarkTheme
      appWindow.setBackgroundColor(background.background_color).catch((err) => {
        console.error('Failed to set window background:', err)
      })
    }
  }, [mode, appWindow, theme_mode])

  const theme = useMemo(() => {
    const setting = theme_setting || {}
    const dt = mode === 'light' ? defaultTheme : defaultDarkTheme
    const fc = mode === 'light' ? fcTokens.light : fcTokens.dark
    let muiTheme: MuiTheme

    try {
      muiTheme = createTheme({
        breakpoints: {
          values: { xs: 0, sm: 650, md: 900, lg: 1200, xl: 1536 },
        },
        palette: {
          mode,
          primary: {
            main: setting.primary_color || dt.primary_color,
            contrastText: fc.primaryFg,
          },
          secondary: { main: setting.secondary_color || dt.secondary_color },
          info: { main: setting.info_color || dt.info_color },
          error: { main: setting.error_color || dt.error_color },
          warning: { main: setting.warning_color || dt.warning_color },
          success: { main: setting.success_color || dt.success_color },
          divider: fc.line,
          text: {
            primary: setting.primary_text || dt.primary_text,
            secondary: setting.secondary_text || dt.secondary_text,
          },
          background: {
            paper: fc.card,
            default: fc.canvas,
          },
        },
        shape: { borderRadius: glassRadius.control },
        shadows: Array(25).fill('none') as Shadows,
        typography: {
          fontFamily: setting.font_family
            ? `${setting.font_family}, ${dt.font_family}`
            : dt.font_family,
        },
        components: createGlassComponents(),
      })
    } catch (e) {
      console.error('Error creating MUI theme, falling back to defaults:', e)
      muiTheme = createTheme({
        breakpoints: {
          values: { xs: 0, sm: 650, md: 900, lg: 1200, xl: 1536 },
        },
        palette: {
          mode,
          primary: { main: dt.primary_color, contrastText: fc.primaryFg },
          secondary: { main: dt.secondary_color },
          info: { main: dt.info_color },
          error: { main: dt.error_color },
          warning: { main: dt.warning_color },
          success: { main: dt.success_color },
          divider: fc.line,
          text: { primary: dt.primary_text, secondary: dt.secondary_text },
          background: {
            paper: fc.card,
            default: fc.canvas,
          },
        },
        shape: { borderRadius: glassRadius.control },
        typography: { fontFamily: dt.font_family },
        components: createGlassComponents(),
      })
    }

    const rootEle = document.documentElement
    if (rootEle) {
      const glass = mode === 'light' ? glassTokens.light : glassTokens.dark
      const primaryColor = muiTheme.palette.primary.main

      rootEle.setAttribute('data-theme', mode)
      rootEle.setAttribute('data-css-injection-root', 'true')

      // Core Airy Bento + macOS Vibrancy CSS Custom Properties (DESIGN.md v16)
      rootEle.style.setProperty('--fc-sidebar', fc.sidebar)
      rootEle.style.setProperty('--fc-sidebar-backdrop', fc.sidebarBackdrop)
      rootEle.style.setProperty('--fc-sidebar-rim', fc.sidebarRim)
      rootEle.style.setProperty('--fc-sidebar-card', fc.sidebarCard)
      rootEle.style.setProperty('--fc-canvas', fc.canvas)
      rootEle.style.setProperty('--fc-card', fc.card)
      rootEle.style.setProperty('--fc-block', fc.block)
      rootEle.style.setProperty('--fc-block-hover', fc.blockHover)
      rootEle.style.setProperty('--fc-inset', fc.inset)
      rootEle.style.setProperty('--fc-line', fc.line)
      rootEle.style.setProperty('--fc-fg', fc.fg)
      rootEle.style.setProperty('--fc-sub', fc.sub)
      rootEle.style.setProperty('--fc-primary', primaryColor)
      rootEle.style.setProperty(
        '--fc-primary-deep',
        setting.primary_color ? primaryColor : fc.primaryDeep,
      )
      rootEle.style.setProperty(
        '--fc-primary-soft',
        setting.primary_color ? alpha(primaryColor, 0.14) : fc.primarySoft,
      )
      rootEle.style.setProperty('--fc-primary-fg', fc.primaryFg)
      rootEle.style.setProperty(
        '--fc-cookie',
        setting.primary_color ? alpha(primaryColor, 0.14) : fc.cookie,
      )
      rootEle.style.setProperty('--fc-ok', fc.ok)
      rootEle.style.setProperty('--fc-ok-soft', fc.okSoft)
      rootEle.style.setProperty('--fc-warn', fc.warn)
      rootEle.style.setProperty('--fc-warn-soft', fc.warnSoft)
      rootEle.style.setProperty('--fc-bad', fc.bad)
      rootEle.style.setProperty('--fc-bad-soft', fc.badSoft)
      rootEle.style.setProperty('--fc-nav-active', fc.navActive)
      rootEle.style.setProperty('--fc-card-shadow', fc.cardShadow)
      rootEle.style.setProperty('--fc-popper-shadow', fc.popperShadow)
      rootEle.style.setProperty('--fc-modal-dim', fc.modalDim)
      rootEle.style.setProperty('--fc-scroll-thumb', fc.scrollThumb)
      rootEle.style.setProperty('--fc-scroll-thumb-hover', fc.scrollThumbHover)

      // Legacy variable mappings for 100% compatibility
      rootEle.style.setProperty('--divider-color', fc.line)
      rootEle.style.setProperty('--background-color', fc.canvas)
      rootEle.style.setProperty(
        '--selection-color',
        mode === 'light' ? '#ffffff' : '#17120c',
      )
      rootEle.style.setProperty('--scroller-color', fc.scrollThumb)
      rootEle.style.setProperty('--primary-main', primaryColor)
      rootEle.style.setProperty(
        '--background-color-alpha',
        alpha(primaryColor, 0.12),
      )
      rootEle.style.setProperty(
        '--user-background-image',
        hasUserBackground ? `url('${userBackgroundImage}')` : 'none',
      )
      rootEle.style.setProperty(
        '--glass-veil',
        hasUserBackground ? 'transparent' : glass.veil,
      )
      rootEle.style.setProperty(
        '--background-blend-mode',
        setting.background_blend_mode || 'normal',
      )
      rootEle.style.setProperty(
        '--background-opacity',
        setting.background_opacity !== undefined
          ? String(setting.background_opacity)
          : '1',
      )
      rootEle.style.setProperty('--glass-window-bg', glass.windowSurface)
      rootEle.style.setProperty('--glass-bg', glass.glass)
      rootEle.style.setProperty('--glass-bg-strong', glass.glassStrong)
      rootEle.style.setProperty('--glass-edge', glass.edge)
      rootEle.style.setProperty('--glass-hairline', glass.hairline)
      rootEle.style.setProperty('--glass-muted', glass.muted)
      rootEle.style.setProperty('--glass-highlight', glass.highlight)
      rootEle.style.setProperty('--glass-blur-window', glassBlur.window)
      rootEle.style.setProperty('--glass-blur-card', glassBlur.card)
      rootEle.style.setProperty(
        '--glass-radius-window',
        `${glassRadius.window}px`,
      )
      rootEle.style.setProperty('--glass-radius-card', `${glassRadius.card}px`)
      rootEle.style.setProperty(
        '--glass-radius-control',
        `${glassRadius.control}px`,
      )
      rootEle.style.setProperty('--glass-card-shadow', fc.cardShadow)
    }

    let styleElement = document.querySelector('style#verge-theme')
    if (!styleElement) {
      styleElement = document.createElement('style')
      styleElement.id = 'verge-theme'
      document.head.appendChild(styleElement!)
    }

    if (styleElement) {
      let scopedCss: string | null = null
      if (canUseCssScope() && setting.css_injection) {
        scopedCss = wrapCssInjectionWithScope(setting.css_injection)
      }
      const effectiveInjectedCss = scopedCss ?? setting.css_injection ?? ''
      const globalStyles = `
        body {
          font-family: ${dt.font_family};
          background-color: var(--fc-canvas);
          color: var(--fc-fg);
          ${
            hasUserBackground
              ? `
            background-image: var(--user-background-image);
            background-size: cover;
            background-position: center;
            background-attachment: fixed;
            background-blend-mode: var(--background-blend-mode);
            opacity: var(--background-opacity);
          `
              : ''
          }
        }

        /* Custom 5px overlay-style scrollbars (transparent at rest, soft reveal on hover) */
        *, *::before, *::after {
          scrollbar-width: thin;
          scrollbar-color: transparent transparent;
        }
        *:hover {
          scrollbar-color: var(--fc-scroll-thumb) transparent;
        }
        *::-webkit-scrollbar {
          width: 5px;
          height: 5px;
          background: transparent;
        }
        *::-webkit-scrollbar-track {
          background: transparent;
        }
        *::-webkit-scrollbar-thumb {
          background-color: transparent;
          border-radius: 999px;
        }
        *:hover::-webkit-scrollbar-thumb {
          background-color: var(--fc-scroll-thumb);
        }
        *::-webkit-scrollbar-thumb:hover {
          background-color: var(--fc-scroll-thumb-hover);
        }
        *::-webkit-scrollbar-corner {
          background: transparent;
        }

        /* Keyboard focus ring only */
        :focus {
          outline: none;
        }
        :focus-visible {
          outline: 2px solid ${alpha(muiTheme.palette.primary.main, 0.65)};
          outline-offset: 2px;
        }

        /* Tactile switch styling */
        .MuiSwitch-thumb {
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
        }

        /* Subtle entrance animation */
        @keyframes glass-in {
          from {
            opacity: 0;
            transform: translateY(4px);
          }
          to {
            opacity: 1;
            transform: none;
          }
        }
        @keyframes glass-ping {
          0% {
            transform: scale(1);
            opacity: 0.45;
          }
          100% {
            transform: scale(1.75);
            opacity: 0;
          }
        }
        .glass-stagger > * {
          animation: glass-in 0.22s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .glass-stagger > *:nth-child(2) { animation-delay: 0.03s; }
        .glass-stagger > *:nth-child(3) { animation-delay: 0.06s; }
        .glass-stagger > *:nth-child(4) { animation-delay: 0.09s; }
        .glass-pulse {
          position: relative;
        }
        .glass-pulse::after {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: 999px;
          background: currentColor;
          opacity: 0.32;
          animation: glass-ping 2.2s ease-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
          .glass-pulse::after {
            opacity: 0;
          }
        }

        /* Lucide icons crisp stroke */
        svg.lucide {
          stroke-width: 1.85px;
        }
        svg.lucide * {
          vector-effect: non-scaling-stroke;
        }

        /* Tabular numerals across all numeric metrics */
        .MuiChip-label,
        .MuiTypography-root[data-numeric],
        [data-numeric],
        .num {
          font-variant-numeric: tabular-nums;
        }
      `

      styleElement.innerHTML = effectiveInjectedCss + globalStyles
    }

    return muiTheme
  }, [mode, theme_setting, userBackgroundImage, hasUserBackground])

  useEffect(() => {
    const id = setTimeout(() => {
      const dom = document.querySelector('#Gradient2')
      if (dom) {
        dom.innerHTML = `
        <stop offset="0%" stop-color="${theme.palette.primary.main}" />
        <stop offset="80%" stop-color="${theme.palette.primary.dark}" />
        <stop offset="100%" stop-color="${theme.palette.primary.dark}" />
        `
      }
    }, 0)
    return () => clearTimeout(id)
  }, [theme.palette.primary.main, theme.palette.primary.dark])

  return { theme }
}
