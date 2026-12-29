import { Components, Theme } from '@mui/material'
import { createElement } from 'react'

import {
  CheckCircleOutlined,
  ErrorOutlineRounded,
  ExpandMoreRounded,
  InfoOutlined,
  WarningRounded,
} from '@/components/shared/lucide-icons'

const alertIcon = (Icon: typeof InfoOutlined) =>
  createElement(Icon, { fontSize: 'inherit' })

const fcVar = {
  card: 'var(--fc-card)',
  block: 'var(--fc-block)',
  blockHover: 'var(--fc-block-hover)',
  inset: 'var(--fc-inset)',
  line: 'var(--fc-line)',
  fg: 'var(--fc-fg)',
  sub: 'var(--fc-sub)',
  primary: 'var(--fc-primary)',
  primarySoft: 'var(--fc-primary-soft)',
  primaryFg: 'var(--fc-primary-fg)',
  cardShadow: 'var(--fc-card-shadow)',
  popperShadow: 'var(--fc-popper-shadow)',
  modalDim: 'var(--fc-modal-dim)',
}

const popperSurface = {
  backgroundColor: fcVar.card,
  backgroundImage: 'none',
  border: `0.5px solid ${fcVar.line}`,
  boxShadow: fcVar.popperShadow,
}

export const createGlassComponents = (): Components<Theme> => ({
  MuiPaper: {
    styleOverrides: {
      root: {
        backgroundImage: 'none',
      },
      outlined: {
        backgroundColor: fcVar.card,
        borderColor: fcVar.line,
      },
      rounded: {
        borderRadius: 22,
      },
    },
  },
  MuiCard: {
    styleOverrides: {
      root: {
        backgroundColor: fcVar.card,
        border: 'none',
        borderRadius: 22,
        boxShadow: fcVar.cardShadow,
      },
    },
  },
  MuiDialog: {
    styleOverrides: {
      root: {
        '& .MuiBackdrop-root:not(.MuiBackdrop-invisible)': {
          backgroundColor: fcVar.modalDim,
          backdropFilter: 'blur(6px)',
          WebkitBackdropFilter: 'blur(6px)',
        },
      },
      paper: {
        backgroundColor: fcVar.card,
        backgroundImage: 'none',
        border: `0.5px solid ${fcVar.line}`,
        borderRadius: 24,
        boxShadow: '0 28px 68px -14px rgba(0, 0, 0, 0.36)',
      },
    },
  },
  MuiDialogTitle: {
    styleOverrides: {
      root: {
        padding: '15px 20px',
        fontSize: 15,
        fontWeight: 700,
        lineHeight: 1.4,
        borderBottom: `0.5px solid ${fcVar.line}`,
      },
    },
  },
  MuiDialogContent: {
    styleOverrides: {
      root: {
        padding: '16px 20px',
      },
    },
  },
  MuiDialogActions: {
    styleOverrides: {
      root: {
        padding: '12px 20px',
        gap: 8,
        borderTop: `0.5px solid ${fcVar.line}`,
        '& > :not(style) ~ :not(style)': { marginLeft: 0 },
        '& .MuiButton-root': {
          height: 30,
          padding: '0 14px',
          fontSize: 12,
          fontWeight: 600,
          borderRadius: 999,
        },
      },
    },
  },
  MuiMenu: {
    styleOverrides: {
      paper: {
        ...popperSurface,
        borderRadius: 16,
        marginTop: 4,
      },
      list: {
        padding: 6,
      },
    },
  },
  MuiMenuItem: {
    styleOverrides: {
      root: {
        borderRadius: 11,
        fontSize: 12.5,
        fontWeight: 500,
        padding: '7px 10px',
        marginBottom: 2,
        '&:last-of-type': { marginBottom: 0 },
        '&:hover': {
          backgroundColor: fcVar.block,
        },
        '&.Mui-selected': {
          backgroundColor: fcVar.primarySoft,
          fontWeight: 600,
          '&:hover': {
            backgroundColor: fcVar.primarySoft,
          },
        },
      },
    },
  },
  MuiPopover: {
    styleOverrides: {
      paper: {
        ...popperSurface,
        borderRadius: 16,
      },
    },
  },
  MuiDrawer: {
    styleOverrides: {
      paper: {
        backgroundColor: fcVar.card,
        backgroundImage: 'none',
        borderRadius: 0,
      },
    },
  },
  MuiTooltip: {
    styleOverrides: {
      tooltip: ({ theme }) => ({
        backgroundColor:
          theme.palette.mode === 'dark'
            ? 'rgba(245, 242, 237, 0.94)'
            : 'rgba(20, 24, 33, 0.92)',
        color: theme.palette.mode === 'dark' ? '#17120c' : '#ffffff',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderRadius: 10,
        fontSize: 11.5,
        fontWeight: 500,
        padding: '5px 10px',
        boxShadow: '0 8px 24px -6px rgba(0, 0, 0, 0.28)',
      }),
      arrow: ({ theme }) => ({
        color:
          theme.palette.mode === 'dark'
            ? 'rgba(245, 242, 237, 0.94)'
            : 'rgba(20, 24, 33, 0.92)',
      }),
    },
  },
  MuiButton: {
    defaultProps: {
      disableElevation: true,
    },
    styleOverrides: {
      root: {
        borderRadius: 999,
        textTransform: 'none',
        fontWeight: 600,
        fontSize: 12,
        transition:
          'background-color 140ms ease-out, color 140ms ease-out, border-color 140ms ease-out',
      },
      sizeSmall: {
        height: 28,
        padding: '0 12px',
        fontSize: 12,
      },
      contained: {
        backgroundColor: fcVar.primary,
        color: fcVar.primaryFg,
        '&:hover': {
          backgroundColor: fcVar.primary,
          filter: 'brightness(0.95)',
        },
      },
      outlined: {
        border: 'none',
        backgroundColor: fcVar.block,
        color: fcVar.fg,
        '&:hover': {
          border: 'none',
          backgroundColor: fcVar.blockHover,
        },
      },
    },
  },
  MuiButtonGroup: {
    styleOverrides: {
      root: {
        borderRadius: 999,
        backgroundColor: fcVar.block,
        padding: 2,
        gap: 2,
        boxShadow: 'none',
      },
      grouped: {
        border: 'none !important',
        borderRadius: '999px !important',
        minWidth: 'auto',
      },
    },
  },
  MuiIconButton: {
    styleOverrides: {
      root: {
        borderRadius: 10,
        transition: 'background-color 140ms ease-out, color 140ms ease-out',
        '&:hover': {
          backgroundColor: fcVar.block,
        },
      },
      sizeMedium: { fontSize: '1.15rem' },
    },
  },
  MuiChip: {
    styleOverrides: {
      root: {
        borderRadius: 999,
        fontWeight: 600,
        fontSize: 11,
        height: 24,
      },
      outlined: {
        borderColor: fcVar.line,
        backgroundColor: fcVar.block,
      },
    },
  },
  MuiListItemButton: {
    styleOverrides: {
      root: {
        borderRadius: 11,
        '&.Mui-selected': {
          backgroundColor: fcVar.primarySoft,
        },
        '&.Mui-selected:hover': {
          backgroundColor: fcVar.primarySoft,
        },
      },
    },
  },
  MuiSwitch: {
    styleOverrides: {
      root: ({ theme }) => ({
        width: 36,
        height: 20,
        padding: 0,
        '& .MuiSwitch-switchBase': {
          padding: 3,
          color: '#ffffff',
          transition: 'transform 170ms cubic-bezier(0.16, 1, 0.3, 1)',
          '&.Mui-checked': {
            transform: 'translateX(16px)',
            color: '#ffffff',
            '& + .MuiSwitch-track': {
              backgroundColor: theme.palette.primary.main,
              opacity: 1,
            },
          },
          '&.Mui-disabled': {
            color: theme.palette.mode === 'dark' ? '#8b93a3' : '#e6e8ee',
            '& + .MuiSwitch-track': {
              opacity: 0.42,
            },
          },
        },
        '& .MuiSwitch-thumb': {
          width: 14,
          height: 14,
        },
        '& .MuiSwitch-track': {
          borderRadius: 999,
          backgroundColor: fcVar.inset,
          opacity: 1,
          transition: 'background-color 170ms ease-out',
        },
      }),
    },
  },
  MuiInputLabel: {
    styleOverrides: {
      root: {
        fontSize: 12.5,
        lineHeight: '1.4375em',
        color: fcVar.sub,
      },
      outlined: {
        transform: 'translate(14px, 16.5px) scale(1)',
        '&.MuiInputLabel-sizeSmall': {
          transform: 'translate(14px, 8.5px) scale(1)',
        },
        '&.MuiInputLabel-shrink': {
          transform: 'translate(14px, -7px) scale(0.85)',
        },
      },
    },
  },
  MuiOutlinedInput: {
    styleOverrides: {
      root: {
        borderRadius: 12,
        backgroundColor: fcVar.block,
        fontSize: 12.5,
        lineHeight: '1.4375em',
        transition:
          'background-color 140ms ease-out, border-color 140ms ease-out',
        '& .MuiOutlinedInput-notchedOutline': {
          borderColor: fcVar.line,
          transition: 'border-color 140ms ease-out',
          '& legend': {
            fontSize: '0.85em',
          },
        },
        '&:hover .MuiOutlinedInput-notchedOutline': {
          borderColor: fcVar.line,
        },
        '&:has(> .MuiSelect-select)': {
          backgroundColor: fcVar.card,
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: fcVar.line,
            borderWidth: 1,
          },
          '&:hover:not(.Mui-disabled)': {
            backgroundColor: fcVar.block,
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: fcVar.primary,
            },
          },
        },
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
          borderColor: fcVar.primary,
          borderWidth: 1.5,
        },
      },
      input: {
        '&.MuiOutlinedInput-inputSizeSmall:not(.MuiSelect-select)': {
          padding: '8.5px 14px',
        },
      },
    },
  },
  MuiDivider: {
    styleOverrides: {
      root: {
        borderColor: fcVar.line,
      },
    },
  },
  MuiSvgIcon: {
    styleOverrides: {
      fontSizeMedium: { fontSize: '1.15rem' },
      fontSizeSmall: { fontSize: '1rem' },
    },
  },
  MuiSelect: {
    defaultProps: {
      IconComponent: ExpandMoreRounded,
      native: false,
      MenuProps: {
        slotProps: {
          paper: {
            sx: {
              borderRadius: '16px',
              bgcolor: 'var(--fc-card)',
              boxShadow: 'var(--fc-popper-shadow)',
              border: '0.5px solid var(--fc-line)',
              mt: 0.5,
            },
          },
        },
      },
    },
    styleOverrides: {
      select: {
        display: 'block',
        minWidth: 0,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        paddingRight: '36px !important',
        fontSize: 12.5,
        fontWeight: 600,
        lineHeight: '1.4375em',
        minHeight: '1.4375em',
        '&.MuiOutlinedInput-inputSizeSmall': {
          paddingTop: '8.5px',
          paddingBottom: '8.5px',
          paddingLeft: '14px',
          paddingRight: '36px !important',
        },
      },
      icon: {
        right: 10,
        top: '50%',
        transform: 'translateY(-50%)',
        color: fcVar.sub,
        flexShrink: 0,
        pointerEvents: 'none',
      },
      iconOpen: {
        transform: 'translateY(-50%) rotate(180deg)',
      },
    },
  },
  MuiAlert: {
    styleOverrides: {
      root: {
        borderRadius: 16,
        border: 'none',
        padding: '6px 14px',
        alignItems: 'center',
        fontSize: 12.5,
        boxShadow: 'none',
        '&.MuiAlert-standardInfo': {
          backgroundColor: fcVar.primarySoft,
          color: fcVar.fg,
          '& .MuiAlert-icon': { color: 'var(--fc-primary-deep)' },
        },
        '&.MuiAlert-standardWarning': {
          backgroundColor: 'var(--fc-warn-soft)',
          color: fcVar.fg,
          '& .MuiAlert-icon': { color: 'var(--fc-warn)' },
        },
        '&.MuiAlert-standardError': {
          backgroundColor: 'var(--fc-bad-soft)',
          color: fcVar.fg,
          '& .MuiAlert-icon': { color: 'var(--fc-bad)' },
        },
        '&.MuiAlert-standardSuccess': {
          backgroundColor: 'var(--fc-ok-soft)',
          color: fcVar.fg,
          '& .MuiAlert-icon': { color: 'var(--fc-ok)' },
        },
      },
      message: {
        padding: '4px 0',
      },
      action: {
        paddingTop: 0,
        alignItems: 'center',
      },
      icon: { fontSize: '1.15rem', padding: '4px 0' },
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
