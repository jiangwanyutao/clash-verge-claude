import { Box, Button, Stack, Typography } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  type ChainResult,
  chainStatus,
  readRelay,
  testChain,
} from '@/components/proxy/routing-chain'
import { RoutingChainStatus } from '@/components/proxy/routing-chain-status'
import {
  ROUTING_KEY,
  ROUTING_SERVICES,
  type RoutingService,
} from '@/components/proxy/routing-services'
import { NetworkCheckRounded } from '@/components/shared/lucide-icons'
import { ServiceBrandIcon } from '@/components/shared/service-brand-icon'
import { useVerge } from '@/hooks/use-verge'

import { EnhancedCard, NARROW_CARD } from './enhanced-card'

function RoutingRow({
  name,
  enabled,
  exit,
  configuration,
  testUrl,
  timeout,
}: {
  name: RoutingService
  enabled: boolean
  exit: string
  configuration: string
  testUrl: string
  timeout: number
}) {
  const { t } = useTranslation()
  const [result, setResult] = useState<ChainResult | null>(null)
  const [busy, setBusy] = useState(false)
  const relay = readRelay(configuration, exit)
  const check = async () => {
    setBusy(true)
    try {
      setResult(await testChain(name, exit, relay, testUrl, timeout))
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
      }}
    >
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mb: 1 }}>
        <ServiceBrandIcon service={name} size={24} />
        <Typography variant="subtitle2" sx={{ flex: 1, minWidth: 0 }} noWrap>
          {t('proxies.routing.panel.label', { service: name })}
        </Typography>
        <Button
          size="small"
          sx={{
            flexShrink: 0,
            whiteSpace: 'nowrap',
            [NARROW_CARD]: { minWidth: 0, px: 0.5 },
          }}
          disabled={!enabled || !exit || busy}
          onClick={() => void check()}
        >
          {busy
            ? t('home.components.dedicatedRouting.checking')
            : t('home.components.dedicatedRouting.check')}
        </Button>
      </Stack>
      <RoutingChainStatus
        service={name}
        status={chainStatus(enabled && !!exit, busy, result, timeout)}
        exit={exit}
        relay={relay}
        result={result}
        timeout={timeout}
      />
    </Box>
  )
}

export function DedicatedRoutingCard() {
  const { t } = useTranslation()
  const { verge } = useVerge()
  const testUrl =
    verge?.default_latency_test?.trim() ||
    'http://cp.cloudflare.com/generate_204'
  const timeout = verge?.default_latency_timeout || 10000
  return (
    <EnhancedCard
      title={t('home.components.dedicatedRouting.title')}
      icon={<NetworkCheckRounded />}
      iconColor="info"
    >
      {ROUTING_SERVICES.map((name) => {
        const routing = verge?.[ROUTING_KEY[name]]
        return (
          <RoutingRow
            // 出口或中转变化时丢弃旧的检测结果
            key={`${name}:${routing?.enabled}:${routing?.selected_exit}:${routing?.configuration}`}
            name={name}
            enabled={routing?.enabled ?? false}
            exit={routing?.selected_exit ?? ''}
            configuration={routing?.configuration ?? ''}
            testUrl={testUrl}
            timeout={timeout}
          />
        )
      })}
    </EnhancedCard>
  )
}
