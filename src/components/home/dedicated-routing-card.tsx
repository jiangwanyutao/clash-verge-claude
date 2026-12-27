import { Box, IconButton, Tooltip } from '@mui/material'
import { useCallback, useEffect, useEffectEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import {
  type ChainResult,
  chainStatus,
  readRelay,
  testChain,
} from '@/components/proxy/routing-chain'
import {
  ROUTING_KEY,
  ROUTING_SERVICES,
  type RoutingService,
} from '@/components/proxy/routing-services'
import { ChevronRight } from '@/components/shared/lucide-icons'
import {
  SERVICE_BRAND_COLOR,
  SERVICE_BRAND_GLYPH,
} from '@/components/shared/service-brand-color'
import { useVerge } from '@/hooks/use-verge'

interface RowProps {
  name: RoutingService
  enabled: boolean
  exit: string
  configuration: string
  testUrl: string
  timeout: number
  checkAllNonce: number
  onJump: () => void
}

function RoutingRow({
  name,
  enabled,
  exit,
  configuration,
  testUrl,
  timeout,
  checkAllNonce,
  onJump,
}: RowProps) {
  const { t } = useTranslation()
  const [result, setResult] = useState<ChainResult | null>(null)
  const [busy, setBusy] = useState(false)
  const relay = readRelay(configuration, exit)
  const Glyph = SERVICE_BRAND_GLYPH[name]
  const active = enabled && Boolean(exit)
  const status = chainStatus(active, busy, result, timeout)

  const check = useCallback(async () => {
    if (!active || busy) return
    setBusy(true)
    try {
      setResult(await testChain(name, exit, relay, testUrl, timeout))
    } finally {
      setBusy(false)
    }
  }, [active, busy, exit, name, relay, testUrl, timeout])

  const onCheckAllTrigger = useEffectEvent(() => {
    if (active) {
      void check()
    }
  })

  useEffect(() => {
    if (checkAllNonce > 0) {
      onCheckAllTrigger()
    }
  }, [checkAllNonce])

  const chainSummary = !exit
    ? t('layout.components.traffic.exitNotConfigured')
    : relay
      ? `${relay} → ${exit}`
      : `${t('proxies.routing.chain.direct')} → ${exit}`

  let pillText: string
  let pillBg: string
  let pillColor: string

  if (busy) {
    pillText = '...'
    pillBg = 'var(--fc-card)'
    pillColor = 'var(--fc-sub)'
  } else if (!active) {
    const blocked = name === 'Claude'
    pillText = blocked
      ? t('layout.components.traffic.routingBlocked')
      : t('layout.components.traffic.routingOff')
    pillBg = blocked ? 'var(--fc-warn-soft)' : 'var(--fc-card)'
    pillColor = blocked ? 'var(--fc-warn)' : 'var(--fc-sub)'
  } else if (status === 'ok' && result?.exit != null) {
    const ms = result.exit
    pillText = `${ms}ms`
    pillBg = ms < 160 ? 'var(--fc-ok-soft)' : 'var(--fc-warn-soft)'
    pillColor = ms < 160 ? 'var(--fc-ok)' : 'var(--fc-warn)'
  } else if (status === 'relayDown' || status === 'exitDown') {
    pillText = t('proxies.routing.chain.failed')
    pillBg = 'var(--fc-bad-soft)'
    pillColor = 'var(--fc-bad)'
  } else {
    pillText = t('proxies.routing.panel.stats.protected')
    pillBg = 'var(--fc-ok-soft)'
    pillColor = 'var(--fc-ok)'
  }

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
        bgcolor: 'var(--fc-block)',
        borderRadius: '13px',
        p: '7px 10px',
        minWidth: 0,
      }}
    >
      <Box
        onClick={onJump}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          minWidth: 0,
          flex: 1,
          cursor: 'pointer',
        }}
      >
        <Box
          sx={{
            width: 16,
            height: 16,
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
            color: active ? SERVICE_BRAND_COLOR[name] : 'var(--fc-sub)',
            opacity: active ? 1 : 0.45,
          }}
        >
          <Glyph size={15} />
        </Box>
        <Box
          sx={{
            minWidth: 0,
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: '1px',
          }}
        >
          <Box
            sx={{
              fontSize: 12,
              fontWeight: 700,
              color: 'var(--fc-fg)',
              lineHeight: 1.25,
            }}
          >
            {name}
          </Box>
          <Box
            title={chainSummary}
            sx={{
              fontSize: 10.5,
              color: 'var(--fc-sub)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {chainSummary}
          </Box>
        </Box>
      </Box>

      <Box
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          flexShrink: 0,
        }}
      >
        <Box
          component="span"
          data-numeric
          sx={{
            fontSize: 10.5,
            fontWeight: 600,
            px: '8px',
            py: '2px',
            borderRadius: '999px',
            bgcolor: pillBg,
            color: pillColor,
            whiteSpace: 'nowrap',
          }}
        >
          {pillText}
        </Box>
        <Box
          component="button"
          type="button"
          disabled={!active || busy}
          onClick={(e) => {
            e.stopPropagation()
            void check()
          }}
          sx={{
            appearance: 'none',
            border: 0,
            bgcolor: 'var(--fc-card)',
            color: 'var(--fc-fg)',
            height: 23,
            px: '8px',
            borderRadius: '999px',
            fontSize: 10.5,
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'background-color 140ms ease-out, color 140ms ease-out',
            '&:hover:not(:disabled)': {
              bgcolor: 'var(--fc-primary)',
              color: 'var(--fc-primary-fg)',
            },
            '&:disabled': { opacity: 0.45, cursor: 'not-allowed' },
          }}
        >
          {busy
            ? t('home.components.dedicatedRouting.checking')
            : t('home.components.dedicatedRouting.check')}
        </Box>
      </Box>
    </Box>
  )
}

export function DedicatedRoutingCard() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { verge } = useVerge()
  const [checkAllNonce, setCheckAllNonce] = useState(0)

  const testUrl =
    verge?.default_latency_test?.trim() ||
    'http://cp.cloudflare.com/generate_204'
  const timeout = verge?.default_latency_timeout || 10000

  const anyEnabled = ROUTING_SERVICES.some((name) => {
    const r = verge?.[ROUTING_KEY[name]]
    return Boolean(r?.enabled && r?.selected_exit)
  })

  return (
    <Box
      sx={{
        bgcolor: 'var(--fc-card)',
        borderRadius: '22px',
        boxShadow: 'var(--fc-card-shadow)',
        p: '13px 15px',
        minWidth: 0,
        height: '100%',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        '@container pane (max-width: 520px)': {
          borderRadius: '20px',
          p: '12px 13px',
        },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        <Box
          component="span"
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--fc-sub)',
          }}
        >
          <svg
            width="13.5"
            height="13.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="6" cy="19" r="3" />
            <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
            <circle cx="18" cy="5" r="3" />
          </svg>
          {t('home.components.dedicatedRouting.title')}
        </Box>

        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <Box
            component="button"
            type="button"
            disabled={!anyEnabled}
            onClick={() => setCheckAllNonce((n) => n + 1)}
            sx={{
              appearance: 'none',
              border: 0,
              bgcolor: 'var(--fc-block)',
              color: 'var(--fc-sub)',
              height: 23,
              px: '8px',
              borderRadius: '999px',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer',
              transition:
                'background-color 140ms ease-out, color 140ms ease-out',
              '&:hover:not(:disabled)': {
                bgcolor: 'var(--fc-block-hover)',
                color: 'var(--fc-fg)',
              },
              '&:disabled': { opacity: 0.45, cursor: 'not-allowed' },
            }}
          >
            全检
          </Box>
          <Tooltip title={t('proxies.routing.page.title')}>
            <IconButton
              size="small"
              onClick={() => navigate('/routing')}
              sx={{ width: 23, height: 23, color: 'var(--fc-sub)' }}
            >
              <ChevronRight sx={{ fontSize: 14 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '6px',
        }}
      >
        {ROUTING_SERVICES.map((name) => {
          const routing = verge?.[ROUTING_KEY[name]]
          return (
            <RoutingRow
              key={`${name}:${routing?.enabled}:${routing?.selected_exit}:${routing?.configuration}`}
              name={name}
              enabled={routing?.enabled ?? false}
              exit={routing?.selected_exit ?? ''}
              configuration={routing?.configuration ?? ''}
              testUrl={testUrl}
              timeout={timeout}
              checkAllNonce={checkAllNonce}
              onJump={() => navigate('/routing')}
            />
          )
        })}
      </Box>
    </Box>
  )
}
