import { Box, styled } from '@mui/material'

export const ProfileBox = styled(Box)(
  ({ theme, 'aria-selected': selected }) => {
    const { text } = theme.palette

    return {
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      gap: 8,
      width: '100%',
      cursor: 'pointer',
      textAlign: 'left',
      padding: '14px 15px',
      boxSizing: 'border-box',
      backgroundColor: 'var(--fc-card)',
      border: 'none',
      borderRadius: 22,
      boxShadow: selected
        ? 'inset 0 0 0 1.5px var(--fc-primary), var(--fc-card-shadow)'
        : 'var(--fc-card-shadow)',
      transition: 'box-shadow 140ms ease-out, background-color 140ms ease-out',
      fontVariantNumeric: 'tabular-nums',
      fontSize: 12,
      color: text.secondary,
      '& h2': { color: text.primary },
    }
  },
)
