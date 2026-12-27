import { Box, Button, IconButton, Skeleton, Tooltip, Typography } from '@mui/material'
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow'
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'

import {
  RefreshOutlined,
  VisibilityOffOutlined,
  VisibilityOutlined,
} from '@/components/shared/lucide-icons'
import { useLocalStorage } from '@/hooks/use-local-storage'
import { getIpInfo } from '@/services/api'
import { useQuery } from '@/services/query-client'

const IP_REFRESH_SECONDS = 300
const COUNTDOWN_TICK_INTERVAL = 5_000
const IP_INFO_CACHE_KEY = 'cv_ip_info_cache'

type CountDownState =
  | {
      type: 'countdown'
      remainingSeconds: number
    }
  | {
      type: 'revalidating'
    }

function useIPInfo() {
  return useQuery({
    queryKey: [IP_INFO_CACHE_KEY],
    queryFn: getIpInfo,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
    retryDelay: 30_000,
  })
}

export const IpInfoCard = () => {
  const { t } = useTranslation()
  const [showIp, setShowIp] = useState(true)
  const [autoRefresh, setAutoRefresh] = useLocalStorage(
    'ip-info-auto-refresh',
    true,
  )
  const appWindow = useMemo(() => getCurrentWebviewWindow(), [])

  const [hasIntersected, setHasIntersected] = useState(false)
  const containerRef = useCallback((element: HTMLElement | null) => {
    if (!element) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting || e.intersectionRatio > 0)) {
        setHasIntersected(true)
        observer.disconnect()
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const [countdown, setCountdown] = useState<CountDownState>({
    type: 'countdown',
    remainingSeconds: IP_REFRESH_SECONDS,
  })

  const { data: ipInfo, error, isLoading, refetch: mutate } = useIPInfo()

  const onCountdownTick = useEffectEvent(async () => {
    const now = Date.now()
    const ts = ipInfo?.lastFetchTs
    if (!ts) return

    const elapsed = Math.floor((now - ts) / 1000)
    const remaining = IP_REFRESH_SECONDS - elapsed

    if (remaining <= 0) {
      if (
        hasIntersected &&
        navigator.onLine &&
        countdown.type !== 'revalidating' &&
        (await appWindow.isVisible())
      ) {
        setCountdown({ type: 'revalidating' })
        try {
          await mutate()
        } finally {
          setCountdown({
            type: 'countdown',
            remainingSeconds: IP_REFRESH_SECONDS,
          })
        }
      }
    } else {
      setCountdown({
        type: 'countdown',
        remainingSeconds: remaining,
      })
    }
  })

  useEffect(() => {
    if (!autoRefresh) return

    let timer: number | null = null
    if (hasIntersected) {
      timer = window.setInterval(onCountdownTick, COUNTDOWN_TICK_INTERVAL)
    }

    function onVisibilityChange() {
      if (document.hidden) {
        if (timer != null) {
          clearInterval(timer)
          timer = null
        }
      } else if (hasIntersected && timer == null) {
        timer = window.setInterval(onCountdownTick, COUNTDOWN_TICK_INTERVAL)
      }
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      if (timer != null) clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [autoRefresh, hasIntersected])

  const countryCode = ipInfo?.country_code?.toUpperCase() || '--'
  const ispText = ipInfo?.organization || ipInfo?.asn_organization || '-'
  const cityText = ipInfo?.city || ipInfo?.country || '-'

  return (
    <Box
      ref={containerRef}
      sx={{
        bgcolor: 'var(--fc-card)',
        borderRadius: '22px',
        boxShadow: 'var(--fc-card-shadow)',
        p: '12px 14px',
        minWidth: 0,
        height: '100%',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        gap: '7px',
        '@container pane (max-width: 520px)': {
          borderRadius: '20px',
          p: '12px',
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
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          {t('home.components.ipInfo.title')}
        </Box>
        <Box sx={{ display: 'flex', gap: '2px' }}>
          <Tooltip title={t('home.components.ipInfo.labels.ip')}>
            <IconButton
              size="small"
              onClick={() => setShowIp((prev) => !prev)}
              sx={{ width: 22, height: 22, color: 'var(--fc-sub)' }}
            >
              {showIp ? (
                <VisibilityOffOutlined sx={{ fontSize: 13.5 }} />
              ) : (
                <VisibilityOutlined sx={{ fontSize: 13.5 }} />
              )}
            </IconButton>
          </Tooltip>
          <Tooltip title={t('shared.actions.refresh')}>
            <IconButton
              size="small"
              onClick={() => void mutate()}
              sx={{ width: 22, height: 22, color: 'var(--fc-sub)' }}
            >
              <RefreshOutlined sx={{ fontSize: 13.5 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {isLoading ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, flex: 1 }}>
          <Skeleton variant="rounded" height={24} sx={{ borderRadius: '8px' }} />
          <Skeleton variant="rounded" height={26} sx={{ borderRadius: '10px' }} />
          <Skeleton variant="rounded" height={26} sx={{ borderRadius: '10px' }} />
        </Box>
      ) : error ? (
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
          }}
        >
          <Typography
            variant="caption"
            sx={{ color: 'var(--fc-bad)', textAlign: 'center' }}
          >
            {error instanceof Error
              ? error.message
              : t('home.components.ipInfo.errors.load')}
          </Typography>
          <Button size="small" variant="outlined" onClick={() => void mutate()}>
            {t('shared.actions.retry')}
          </Button>
        </Box>
      ) : (
        <>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              minWidth: 0,
            }}
          >
            <Box
              component="span"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: 19,
                px: '6px',
                borderRadius: '6px',
                bgcolor: 'var(--fc-block)',
                color: 'var(--fc-sub)',
                fontSize: 10,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {countryCode}
            </Box>
            <Box
              component="span"
              data-numeric
              title={showIp ? ipInfo?.ip : undefined}
              sx={{
                fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
                fontSize: 14,
                fontWeight: 700,
                color: 'var(--fc-fg)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {showIp ? ipInfo?.ip || '-' : '••••••••••'}
            </Box>
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '6px',
            }}
          >
            <Box
              sx={{
                bgcolor: 'var(--fc-block)',
                borderRadius: '10px',
                p: '5.5px 8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '4px',
                fontSize: 10.5,
                color: 'var(--fc-sub)',
                minWidth: 0,
              }}
            >
              <span>ASN</span>
              <Box
                component="strong"
                data-numeric
                sx={{
                  fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
                  fontSize: 11,
                  color: 'var(--fc-fg)',
                  fontWeight: 700,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {ipInfo?.asn ? `AS${ipInfo.asn}` : '-'}
              </Box>
            </Box>

            <Box
              sx={{
                bgcolor: 'var(--fc-block)',
                borderRadius: '10px',
                p: '5.5px 8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '4px',
                fontSize: 10.5,
                color: 'var(--fc-sub)',
                minWidth: 0,
              }}
            >
              <span>{t('home.components.ipInfo.labels.location')}</span>
              <Box
                component="strong"
                title={cityText}
                sx={{
                  fontSize: 11,
                  color: 'var(--fc-fg)',
                  fontWeight: 700,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {cityText}
              </Box>
            </Box>
          </Box>

          <Box
            sx={{
              bgcolor: 'var(--fc-block)',
              borderRadius: '10px',
              p: '5.5px 8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '6px',
              fontSize: 10.5,
              color: 'var(--fc-sub)',
              minWidth: 0,
            }}
          >
            <span style={{ flexShrink: 0 }}>
              {t('home.components.ipInfo.labels.isp')}
            </span>
            <Box
              component="strong"
              title={ispText}
              sx={{
                fontSize: 11,
                color: 'var(--fc-fg)',
                fontWeight: 700,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {ispText}
            </Box>
          </Box>

          <Box
            sx={{
              mt: 'auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '6px',
              fontSize: 10.5,
              color: 'var(--fc-sub)',
            }}
          >
            <Box
              component="button"
              type="button"
              aria-pressed={autoRefresh}
              onClick={() => setAutoRefresh(!autoRefresh)}
              data-numeric
              sx={{
                appearance: 'none',
                border: 0,
                bgcolor: autoRefresh ? 'var(--fc-ok-soft)' : 'var(--fc-block)',
                color: autoRefresh ? 'var(--fc-ok)' : 'var(--fc-sub)',
                px: '8px',
                py: '2px',
                borderRadius: '999px',
                fontSize: 10.5,
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'background-color 140ms ease-out',
              }}
            >
              {t('home.components.ipInfo.labels.autoRefresh')}
              {autoRefresh
                ? countdown.type === 'countdown'
                  ? ` ${countdown.remainingSeconds}s`
                  : '...'
                : ''}
            </Box>
            <Box
              component="span"
              title={ipInfo?.timezone}
              sx={{
                fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {ipInfo?.timezone || '--'}
            </Box>
          </Box>
        </>
      )}
    </Box>
  )
}
