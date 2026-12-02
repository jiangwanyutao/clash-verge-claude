import { alpha, Components, Theme } from '@mui/material'
import { createElement } from 'react'

import {
  CheckCircleOutlined,
  ErrorOutlineRounded,
  ExpandMoreRounded,
  InfoOutlined,
  WarningRounded,
} from '@/components/shared/lucide-icons'
import { glassBlur, glassRadius } from '@/pages/_theme'

const alertIcon = (Icon: typeof InfoOutlined) =>
  createElement(Icon, { fontSize: 'inherit' })

const glassVar = {
  glass: 'var(--glass-bg)',
  glassStrong: 'var(--glass-bg-strong)',
  edge: 'var(--glass-edge)',
  hairline: 'var(--glass-hairline)',
  muted: 'var(--glass-muted)',
  cardShadow: 'var(--glass-card-shadow)',
}

const overlaySurface = {
  backgroundColor: glassVar.glassStrong,
  backgroundImage: 'none',
  border: `1px solid ${glassVar.edge}`,
  backdropFilter: glassBlur.overlay,
  WebkitBackdropFilter: glassBlur.overlay,
}

// Backdrop blur is limited to overlays and cards; plain Papers stay
// translucent only, because long lists of them make blur too expensive.
export const createGlassComponents = (): Components<Theme> => ({
  MuiPaper: {
    styleOverrides: {
      root: {
        backgroundImage: 'none',
      },
      outlined: {
        backgroundColor: glassVar.glass,
        borderColor: glassVar.edge,
      },
      rounded: {
        borderRadius: glassRadius.card,
      },
    },
  },
  MuiCard: {
    styleOverrides: {
      root: {
        backgroundColor: glassVar.glass,
        border: `1px solid ${glassVar.edge}`,
        borderRadius: glassRadius.card,
        backdropFilter: glassBlur.card,
        WebkitBackdropFilter: glassBlur.card,
      },
    },
  },
  MuiDialog: {
    styleOverrides: {
      root: ({ theme }) => ({
        '& .MuiBackdrop-root:not(.MuiBackdrop-invisible)': {
          backgroundColor:
            theme.palette.mode === 'dark'
              ? 'rgba(0, 0, 0, 0.45)'
              : 'rgba(15, 23, 42, 0.18)',
        },
        '& .MuiButton-contained:not(.Mui-disabled)': {
          boxShadow: `0 6px 16px -6px ${alpha(theme.palette.primary.main, 0.7)}, inset 0 1px 0 rgba(255, 255, 255, 0.3)`,
        },
      }),
      paper: {
        ...overlaySurface,
        borderRadius: glassRadius.window,
      },
    },
  },
  MuiDialogTitle: {
    styleOverrides: {
      root: {
        padding: '16px 20px 12px',
        fontSize: 15,
        fontWeight: 600,
        lineHeight: 1.5,
      },
    },
  },
  MuiDialogContent: {
    styleOverrides: {
      root: {
        paddingLeft: 20,
        paddingRight: 20,
      },
    },
  },
  MuiDialogActions: {
    styleOverrides: {
      root: {
        padding: '12px 20px',
        gap: 8,
        borderTop: `1px solid ${glassVar.hairline}`,
        '& > :not(style) ~ :not(style)': { marginLeft: 0 },
        '& .MuiButton-root': {
          height: 32,
          padding: '0 12px',
          fontSize: 12,
          borderRadius: 8,
        },
        '& .MuiButton-contained': { padding: '0 16px' },
      },
    },
  },
  MuiMenu: {
    styleOverrides: {
      paper: {
        ...overlaySurface,
        borderRadius: glassRadius.control + 2,
      },
    },
  },
  MuiPopover: {
    styleOverrides: {
      paper: {
        ...overlaySurface,
        borderRadius: glassRadius.control + 2,
      },
    },
  },
  MuiDrawer: {
    styleOverrides: {
      paper: {
        ...overlaySurface,
        borderRadius: 0,
      },
    },
  },
  MuiTooltip: {
    styleOverrides: {
      tooltip: ({ theme }) => ({
        ...overlaySurface,
        color: theme.palette.text.primary,
        borderRadius: 8,
        fontSize: 12,
      }),
      arrow: {
        color: glassVar.glassStrong,
      },
    },
  },
  MuiButton: {
    defaultProps: {
      disableElevation: true,
    },
    styleOverrides: {
      root: {
        borderRadius: glassRadius.control,
        textTransform: 'none',
        fontWeight: 500,
      },
      outlined: {
        borderColor: glassVar.hairline,
        backgroundColor: glassVar.muted,
      },
    },
  },
  MuiIconButton: {
    styleOverrides: {
      root: {
        borderRadius: glassRadius.control,
      },
      sizeMedium: { fontSize: '1.25rem' },
    },
  },
  MuiChip: {
    styleOverrides: {
      root: {
        borderRadius: 999,
        fontWeight: 500,
      },
      outlined: {
        borderColor: glassVar.hairline,
        backgroundColor: glassVar.muted,
      },
    },
  },
  MuiListItemButton: {
    styleOverrides: {
      root: ({ theme }) => ({
        borderRadius: glassRadius.control,
        '&.Mui-selected': {
          backgroundColor: alpha(theme.palette.primary.main, 0.14),
        },
        '&.Mui-selected:hover': {
          backgroundColor: alpha(theme.palette.primary.main, 0.2),
        },
      }),
    },
  },
  MuiSwitch: {
    styleOverrides: {
      root: ({ theme }) => ({
        width: 36,
        height: 21,
        padding: 0,
        '& .MuiSwitch-switchBase': {
          padding: 2,
          color: '#fff',
          transition: 'transform .2s cubic-bezier(.3,.7,.4,1.3)',
          '&.Mui-checked': {
            transform: 'translateX(15px)',
            color: '#fff',
            '& + .MuiSwitch-track': {
              backgroundColor: theme.palette.primary.main,
              opacity: 1,
            },
          },
          '&.Mui-disabled': {
            color: theme.palette.mode === 'dark' ? '#8b93a3' : '#e6e8ee',
            '& + .MuiSwitch-track': {
              opacity: 0.4,
            },
          },
        },
        '& .MuiSwitch-thumb': {
          width: 17,
          height: 17,
        },
        '& .MuiSwitch-track': {
          borderRadius: 999,
          backgroundColor: 'rgba(120, 130, 150, 0.3)',
          opacity: 1,
          transition: 'background .2s',
        },
      }),
    },
  },
  MuiOutlinedInput: {
    styleOverrides: {
      root: {
        borderRadius: glassRadius.control,
        backgroundColor: glassVar.muted,
      },
      notchedOutline: {
        borderColor: glassVar.hairline,
      },
    },
  },
  MuiDivider: {
    styleOverrides: {
      root: {
        borderColor: glassVar.hairline,
      },
    },
  },
  // 统一图标三档尺寸：导航与按钮 20px，卡片标题与小按钮 18px，行内由调用方指定 16px 以下
  MuiSvgIcon: {
    styleOverrides: {
      fontSizeMedium: { fontSize: '1.25rem' },
      fontSizeSmall: { fontSize: '1.125rem' },
    },
  },
  // MUI 内置的实心图标换成同一套 lucide 线条图标
  MuiSelect: {
    defaultProps: { IconComponent: ExpandMoreRounded },
  },
  MuiAlert: {
    styleOverrides: {
      icon: { fontSize: '1.25rem' },
    },
    defaultProps: {
      iconMapping: {
        success: alertIcon(CheckCircleOutlined),
        info: alertIcon(InfoOutlined),
        warning: alertIcon(WarningRounded),
        error: alertIcon(ErrorOutlineRounded),
      },
    },
  },
})
