import { alpha, Box, styled } from '@mui/material'

export const ProfileBox = styled(Box)(
  ({ theme, 'aria-selected': selected }) => {
    const { primary, text } = theme.palette

    return {
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      gap: 8,
      width: '100%',
      cursor: 'pointer',
      textAlign: 'left',
      padding: 14,
      boxSizing: 'border-box',
      backgroundColor: 'var(--glass-bg)',
      border: '1px solid var(--glass-edge)',
      borderRadius: 'var(--glass-radius-card)',
      boxShadow: 'var(--glass-card-shadow)',
      backdropFilter: 'var(--glass-blur-card)',
      WebkitBackdropFilter: 'var(--glass-blur-card)',
      '@supports not (backdrop-filter: blur(1px))': {
        backgroundColor: theme.palette.background.paper,
      },
      ...(selected && {
        outline: `2px solid ${alpha(primary.main, 0.6)}`,
        outlineOffset: -1,
      }),
      fontVariantNumeric: 'tabular-nums',
      fontSize: 12,
      color: text.secondary,
      '& h2': { color: text.primary },
    }
  },
)
