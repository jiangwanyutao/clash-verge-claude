import {
  alpha,
  Box,
  CircularProgress,
  Stack,
  Typography,
  useTheme,
} from '@mui/material'
import { useTranslation } from 'react-i18next'

import {
  CheckCircleOutlineRounded,
  ChevronRightRounded,
  ErrorOutlineRounded,
  HelpOutlineRounded,
  PauseCircleOutlineRounded,
  WarningRounded,
} from '@/components/shared/lucide-icons'

import { type ChainResult, type ChainStatus, delayOk } from './routing-chain'
import type { RoutingService } from './routing-services'

type Tone = 'success' | 'error' | 'warning' | 'info' | 'grey'

interface Props {
  service: RoutingService
  status: ChainStatus
  exit: string
  relay: string | null
  result: ChainResult | null
  timeout: number
}

export function RoutingChainStatus({
  service,
  status,
  exit,
  relay,
  result,
  timeout,
}: Props) {
  const { t } = useTranslation()
  const theme = useTheme()
  const blocked = service === 'Claude'

  const view: Record<
    ChainStatus,
    { tone: Tone; icon: React.ReactNode; title: string; hint: string }
  > = {
    off: {
      tone: blocked ? 'warning' : 'grey',
      icon: <PauseCircleOutlineRounded />,
      title: blocked
        ? t('proxies.routing.chain.status.blocked')
        : t('proxies.routing.chain.status.off'),
      hint: blocked
        ? t('proxies.routing.chain.hint.blocked')
        : t('proxies.routing.chain.hint.off', { service }),
    },
    untested: {
      tone: 'grey',
      icon: <HelpOutlineRounded />,
      title: t('proxies.routing.chain.status.untested'),
      hint: t('proxies.routing.chain.hint.untested'),
    },
    testing: {
      tone: 'info',
      icon: <CircularProgress size={18} color="inherit" />,
      title: t('proxies.routing.chain.status.testing'),
      hint: '',
    },
    ok: {
      tone: 'success',
      icon: <CheckCircleOutlineRounded />,
      title: relay
        ? t('proxies.routing.chain.status.relayOk')
        : t('proxies.routing.chain.status.directOk'),
      hint: '',
    },
    relayDown: {
      tone: 'error',
      icon: <ErrorOutlineRounded />,
      title: t('proxies.routing.chain.status.relayDown'),
      hint: t('proxies.routing.chain.hint.relayDown'),
    },
    exitDown: {
      tone: 'error',
      icon: <WarningRounded />,
      title: t('proxies.routing.chain.status.exitDown'),
      hint: relay
        ? t('proxies.routing.chain.hint.exitDownRelay')
        : t('proxies.routing.chain.hint.exitDown'),
    },
  }
  const { tone, icon, title, hint } = view[status]
  const color =
    tone === 'grey' ? theme.palette.text.secondary : theme.palette[tone].main

  // 链路上某一段的耗时；该段出问题时标红，没测到的段显示灰色
  const segment = (name: string, delay: number | null | undefined) => {
    const measured = status !== 'testing' && delay != null
    const failed = measured && !delayOk(delay, timeout)
    return (
      <Box
        component="span"
        sx={{
          display: 'inline-flex',
          alignItems: 'baseline',
          gap: 0.5,
          minWidth: 0,
          px: 0.75,
          py: 0.25,
          borderRadius: 'var(--glass-radius-control)',
          bgcolor: failed
            ? alpha(theme.palette.error.main, 0.12)
            : 'var(--glass-muted)',
          color: failed ? 'error.main' : 'text.primary',
        }}
      >
        <Box
          component="span"
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            maxWidth: 160,
          }}
        >
          {name}
        </Box>
        {measured && (
          <Box
            component="span"
            sx={{
              fontVariantNumeric: 'tabular-nums',
              fontWeight: 600,
              color: failed ? 'error.main' : 'success.main',
            }}
          >
            {failed ? t('proxies.routing.chain.failed') : `${delay}ms`}
          </Box>
        )}
      </Box>
    )
  }
  const arrow = (
    <ChevronRightRounded sx={{ fontSize: 16, color: 'text.disabled' }} />
  )

  return (
    <Box
      role="status"
      sx={{
        p: 1.25,
        borderRadius: 'var(--glass-radius-control)',
        bgcolor: alpha(color, 0.08),
        border: `1px solid ${alpha(color, 0.24)}`,
      }}
    >
      <Stack
        direction="row"
        sx={{ alignItems: 'center', flexWrap: 'wrap', columnGap: 1 }}
      >
        <Box sx={{ display: 'flex', color, '& svg': { fontSize: 20 } }}>
          {icon}
        </Box>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, color }}>
          {title}
        </Typography>
        {hint && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ minWidth: 0 }}
          >
            {hint}
          </Typography>
        )}
      </Stack>
      {status !== 'off' && exit && (
        <Stack
          direction="row"
          sx={{
            mt: 1,
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 0.5,
            typography: 'caption',
          }}
        >
          {segment(t('proxies.routing.chain.local'), null)}
          {arrow}
          {relay && (
            <>
              {segment(relay, result?.relay)}
              {arrow}
            </>
          )}
          {/* 中转不通时出口那段没有意义，显示为未连通 */}
          {segment(exit, status === 'relayDown' ? null : result?.exit)}
          {!relay && (
            <Typography variant="caption" color="text.secondary">
              {t('proxies.routing.chain.direct')}
            </Typography>
          )}
        </Stack>
      )}
    </Box>
  )
}
