import { Box, Paper, Stack, Tooltip, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { NARROW_CARD } from '@/components/home/enhanced-card'
import {
  DirectionsRounded,
  LanguageRounded,
  MultipleStopRounded,
} from '@/components/shared/lucide-icons'
import { CLASH_MODES, type ClashMode } from '@/hooks/clash-mode'
import { useClashModeController } from '@/hooks/use-clash-mode-controller'
import type { TranslationKey } from '@/types/generated/i18n-keys'

const MODE_META: Record<
  ClashMode,
  { label: TranslationKey; description: TranslationKey }
> = {
  rule: {
    label: 'home.components.clashMode.labels.rule',
    description: 'home.components.clashMode.descriptions.rule',
  },
  global: {
    label: 'home.components.clashMode.labels.global',
    description: 'home.components.clashMode.descriptions.global',
  },
  direct: {
    label: 'home.components.clashMode.labels.direct',
    description: 'home.components.clashMode.descriptions.direct',
  },
}

const MODE_ICONS: Record<ClashMode, ReactNode> = {
  rule: <MultipleStopRounded fontSize="small" />,
  global: <LanguageRounded fontSize="small" />,
  direct: <DirectionsRounded fontSize="small" />,
}

export const ClashModeCard = () => {
  const { t } = useTranslation()
  const { currentMode, isPending, onChangeMode } = useClashModeController()

  const modeDescription = currentMode
    ? t(MODE_META[currentMode].description)
    : isPending
      ? '\u00A0'
      : t('home.components.clashMode.errors.communication')

  const buttonStyles = (mode: ClashMode) => ({
    cursor: 'pointer',
    px: 0.75,
    py: 0.75,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0.5,
    [NARROW_CARD]: { px: 0.375, gap: 0.25 },
    whiteSpace: 'nowrap',
    bgcolor: mode === currentMode ? 'primary.main' : 'var(--glass-muted)',
    color: mode === currentMode ? 'primary.contrastText' : 'text.primary',
    borderRadius: 'var(--glass-radius-control)',
    transition: 'all 0.2s ease-in-out',
    position: 'relative',
    overflow: 'visible',
    '&:hover': {
      transform: 'translateY(-1px)',
      boxShadow: 'var(--glass-card-shadow)',
    },
    '&:active': {
      transform: 'translateY(1px)',
    },
    '&::after':
      mode === currentMode
        ? {
            content: '""',
            position: 'absolute',
            bottom: -16,
            left: '50%',
            width: 2,
            height: 16,
            bgcolor: 'primary.main',
            transform: 'translateX(-50%)',
          }
        : {},
  })

  const descriptionStyles = {
    width: '95%',
    textAlign: 'center',
    color: 'text.secondary',
    p: 0.8,
    borderRadius: 'var(--glass-radius-control)',
    borderColor: 'primary.main',
    borderWidth: 1,
    borderStyle: 'solid',
    backgroundColor: 'var(--glass-muted)',
    wordBreak: 'break-word',
    hyphens: 'auto',
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
      <Stack
        direction="row"
        sx={{
          display: 'flex',
          justifyContent: 'center',
          gap: 1,
          [NARROW_CARD]: { gap: 0.5 },
          py: 1,
          position: 'relative',
          zIndex: 2,
        }}
      >
        {CLASH_MODES.map((mode) => {
          // Global and Direct bypass rules, so the backend rejects them
          const unavailable = mode !== 'rule'
          return (
            <Tooltip
              key={mode}
              title={unavailable ? t('home.components.clashMode.ruleOnly') : ''}
            >
              <Paper
                elevation={mode === currentMode ? 2 : 0}
                aria-disabled={unavailable}
                onClick={unavailable ? undefined : () => onChangeMode(mode)}
                sx={[
                  buttonStyles(mode),
                  unavailable && {
                    cursor: 'not-allowed',
                    opacity: 0.45,
                    '&:hover': { transform: 'none', boxShadow: 'none' },
                  },
                ]}
              >
                {MODE_ICONS[mode]}
                <Typography
                  variant="body2"
                  sx={{
                    textTransform: 'capitalize',
                    fontWeight: mode === currentMode ? 600 : 400,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {t(MODE_META[mode].label)}
                </Typography>
              </Paper>
            </Tooltip>
          )
        })}
      </Stack>

      <Box
        sx={{
          width: '100%',
          my: 1,
          position: 'relative',
          display: 'flex',
          justifyContent: 'center',
          overflow: 'visible',
        }}
      >
        <Typography variant="caption" component="div" sx={descriptionStyles}>
          {modeDescription}
        </Typography>
      </Box>
    </Box>
  )
}
