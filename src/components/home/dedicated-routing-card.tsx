import { Box, Button, Stack, Typography } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { delayProxyByName } from 'tauri-plugin-mihomo-api'

import { NetworkCheckRounded } from '@/components/shared/lucide-icons'
import { ServiceBrandIcon } from '@/components/shared/service-brand-icon'
import { useVerge } from '@/hooks/use-verge'

import { EnhancedCard, NARROW_CARD } from './enhanced-card'

function RoutingRow({
  name,
  enabled,
  exit,
}: {
  name: 'Claude' | 'Codex'
  enabled: boolean
  exit: string
}) {
  const { t } = useTranslation()
  const [result, setResult] = useState<string>(() =>
    t('home.components.dedicatedRouting.untested'),
  )
  const [busy, setBusy] = useState(false)
  // Claude is rejected by the core whenever its routing is off
  const blocked = name === 'Claude' && !enabled
  const statusKey = enabled ? 'on' : blocked ? 'blocked' : 'off'
  const check = async () => {
    setBusy(true)
    try {
      const response = await delayProxyByName(
        `${name}-Verge`,
        'https://www.gstatic.com/generate_204',
        5000,
      )
      setResult(
        response.delay > 0
          ? `${response.delay} ms`
          : t('home.components.dedicatedRouting.failed'),
      )
    } catch {
      setResult(t('home.components.dedicatedRouting.failed'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Box
      sx={{
        p: 1.25,
        mb: 1,
        bgcolor: 'var(--glass-muted)',
        borderRadius: 'var(--glass-radius-control)',
        display: 'flex',
        alignItems: 'center',
        gap: 1.25,
      }}
    >
      <ServiceBrandIcon service={name} size={32} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack
          direction="row"
          sx={{ alignItems: 'center', justifyContent: 'space-between' }}
          spacing={1}
        >
          <Typography
            variant="subtitle2"
            color={blocked ? 'warning.main' : undefined}
          >
            {t(`home.components.dedicatedRouting.status.${statusKey}`, {
              name,
            })}
          </Typography>
          <Button
            size="small"
            sx={{
              flexShrink: 0,
              whiteSpace: 'nowrap',
              [NARROW_CARD]: { minWidth: 0, px: 0.5 },
            }}
            disabled={!enabled || busy}
            onClick={() => void check()}
          >
            {busy
              ? t('home.components.dedicatedRouting.checking')
              : t('home.components.dedicatedRouting.check')}
          </Button>
        </Stack>
        <Typography variant="body2" color="text.secondary">
          {t('home.components.dedicatedRouting.exit', {
            exit:
              exit || t('home.components.dedicatedRouting.exitNotConfigured'),
          })}
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {t('home.components.dedicatedRouting.latency', {
            value: enabled
              ? result
              : t('home.components.dedicatedRouting.untested'),
          })}
        </Typography>
      </Box>
    </Box>
  )
}

export function DedicatedRoutingCard() {
  const { t } = useTranslation()
  const { verge } = useVerge()
  return (
    <EnhancedCard
      title={t('home.components.dedicatedRouting.title')}
      icon={<NetworkCheckRounded />}
      iconColor="info"
    >
      {(['Claude', 'Codex'] as const).map((name) => {
        const routing =
          name === 'Claude' ? verge?.claude_routing : verge?.codex_routing
        return (
          <RoutingRow
            key={`${name}:${routing?.enabled}:${routing?.selected_exit}`}
            name={name}
            enabled={routing?.enabled ?? false}
            exit={routing?.selected_exit ?? ''}
          />
        )
      })}
    </EnhancedCard>
  )
}
