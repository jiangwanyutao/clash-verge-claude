import { Box } from '@mui/material'
import { useTranslation } from 'react-i18next'

type ThemeValue = IVergeConfig['theme_mode']

interface Props {
  value?: ThemeValue
  onChange?: (value: ThemeValue) => void
}

export const ThemeModeSwitch = (props: Props) => {
  const { value, onChange } = props
  const { t } = useTranslation()

  const modes = ['light', 'dark', 'system'] as const

  return (
    <Box
      role="group"
      sx={{
        display: 'inline-flex',
        gap: '2px',
        p: '2px',
        borderRadius: '999px',
        bgcolor: 'var(--fc-block)',
      }}
    >
      {modes.map((mode) => {
        const selected = mode === value
        return (
          <Box
            key={mode}
            component="button"
            type="button"
            aria-pressed={selected}
            onClick={() => onChange?.(mode)}
            sx={{
              appearance: 'none',
              border: 0,
              px: '10px',
              py: '3.5px',
              borderRadius: '999px',
              fontSize: 11.5,
              fontWeight: 600,
              cursor: 'pointer',
              textTransform: 'capitalize',
              bgcolor: selected ? 'var(--fc-card)' : 'transparent',
              color: selected ? 'var(--fc-fg)' : 'var(--fc-sub)',
              boxShadow: selected
                ? '0 1px 2px rgba(15, 23, 42, 0.08)'
                : 'none',
              transition:
                'background-color 140ms ease-out, color 140ms ease-out',
              '&:hover': !selected ? { color: 'var(--fc-fg)' } : undefined,
            }}
          >
            {t(`settings.sections.appearance.${mode}`)}
          </Box>
        )
      })}
    </Box>
  )
}
