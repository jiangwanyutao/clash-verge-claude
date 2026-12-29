import { Box, Tooltip, Typography } from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import { ErrorBoundary } from 'react-error-boundary'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import {
  ROUTING_KEY,
  ROUTING_SERVICES,
} from '@/components/proxy/routing-services'
import { ErrorOutlineRounded } from '@/components/shared/lucide-icons'
import {
  SERVICE_BRAND_COLOR,
  SERVICE_BRAND_GLYPH,
} from '@/components/shared/service-brand-color'
import { useConnectionData } from '@/hooks/use-connection-data'
import { useMemoryData } from '@/hooks/use-memory-data'
import { useTrafficData } from '@/hooks/use-traffic-data'
import { useVerge } from '@/hooks/use-verge'
import { useVisibility } from '@/hooks/use-visibility'
import parseTraffic from '@/utils/parse-traffic'

import { routingSpeed, type RoutingSpeed } from './routing-speed'
import { TrafficGraph, type TrafficRef } from './traffic-graph'

type PillState = 'ok' | 'off' | 'err'

const PILL_STYLES: Record<PillState, { bg: string; color: string }> = {
  ok: { bg: 'var(--fc-ok-soft)', color: 'var(--fc-ok)' },
  off: { bg: 'var(--fc-nav-active)', color: 'var(--fc-sub)' },
  err: { bg: 'var(--fc-bad-soft)', color: 'var(--fc-bad)' },
}

const unavailableSx = {
  p: 1,
  minHeight: 56,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  bgcolor: 'var(--fc-bad-soft)',
  borderRadius: '14px',
  color: 'var(--fc-bad)',
}

const TrafficUnavailableFallback = () => {
  const { t } = useTranslation()

  return (
    <Box sx={unavailableSx}>
      <ErrorOutlineRounded sx={{ mr: 0.75, fontSize: 16 }} />
      <Typography variant="caption">
        {t('shared.feedback.errors.trafficUnavailable')}
      </Typography>
    </Box>
  )
}

const PulseSvg = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
  </svg>
)

const formatCompactSpeed = (bytes: number) => {
  const [val, unit] = parseTraffic(bytes)
  const shortUnit = unit === 'B' ? 'B' : unit.slice(0, 1)
  return `${val}${shortUnit}/s`
}

export const LayoutTraffic = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { verge } = useVerge()

  const trafficGraph = verge?.traffic_graph ?? true
  const displayMemory = verge?.enable_memory_usage ?? true

  const trafficRef = useRef<TrafficRef>(null)
  const pageVisible = useVisibility()
  const routingEnabled = ROUTING_SERVICES.some(
    (service) => verge?.[ROUTING_KEY[service]]?.enabled,
  )
  const {
    response: { data: connections },
  } = useConnectionData({ enabled: pageVisible && routingEnabled })
  const latestRef = useRef<{ data: IConnectionsItem[]; at: number } | null>(
    null,
  )
  const initialConnectionsRef = useRef(connections)
  const [speeds, setSpeeds] = useState<RoutingSpeed | null>(null)

  useEffect(() => {
    if (connections !== initialConnectionsRef.current) {
      latestRef.current = {
        data: connections.activeConnections,
        at: performance.now(),
      }
    }
  }, [connections])

  useEffect(() => {
    let previous: typeof latestRef.current = null
    const timer = window.setInterval(() => {
      const current = latestRef.current
      if (
        !pageVisible ||
        !routingEnabled ||
        !current ||
        performance.now() - current.at > 4000
      ) {
        previous = null
        setSpeeds(null)
        return
      }
      if (previous && current.at !== previous.at) {
        setSpeeds(
          routingSpeed(previous.data, current.data, current.at - previous.at),
        )
      }
      previous = current
    }, 1000)
    return () => window.clearInterval(timer)
  }, [pageVisible, routingEnabled])

  const {
    response: { data: traffic },
    connected,
  } = useTrafficData({ enabled: pageVisible })
  const {
    response: { data: memory },
  } = useMemoryData({ enabled: displayMemory && pageVisible })

  useEffect(() => {
    if (trafficRef.current) {
      trafficRef.current.appendData({
        up: traffic?.up || 0,
        down: traffic?.down || 0,
        upTotal: traffic?.upTotal || 0,
        downTotal: traffic?.downTotal || 0,
      })
    }
  }, [traffic])

  const [up, upUnit] = parseTraffic(traffic?.up || 0)
  const [down, downUnit] = parseTraffic(traffic?.down || 0)
  const [inuse, inuseUnit] = parseTraffic(memory?.inuse || 0)

  const trafficPillState: PillState = connected ? 'ok' : 'off'
  const trafficTooltip = `${t('layout.components.traffic.realtime')}：↓${down} ${downUnit}/s · ↑${up} ${upUnit}/s${displayMemory ? ` · ${inuse} ${inuseUnit}` : ''}`

  return (
    <ErrorBoundary
      FallbackComponent={TrafficUnavailableFallback}
      onError={(error, errorInfo) =>
        console.error('[LayoutTraffic]', error, errorInfo)
      }
    >
      <Box
        sx={{
          bgcolor: 'var(--fc-sidebar-card)',
          borderRadius: '14px',
          p: '9px 10px',
        }}
      >
        {/* Expanded Sidebar View */}
        <div className="side-tr-expanded-box">
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 11,
              color: 'var(--fc-sub)',
            }}
          >
            <span>{t('layout.components.traffic.realtime')}</span>
            <Box
              component="span"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontWeight: 600,
                color: connected ? 'var(--fc-ok)' : 'var(--fc-sub)',
              }}
            >
              <Box
                component="span"
                sx={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  bgcolor: 'currentColor',
                }}
              />
              {connected
                ? t('layout.components.traffic.connected').replace(
                    '流量连接',
                    '',
                  )
                : t('layout.components.traffic.disconnected').replace(
                    '流量',
                    '',
                  )}
            </Box>
          </Box>

          {trafficGraph && pageVisible && (
            <div
              className="the-traffic-graph"
              style={{
                width: '100%',
                height: 28,
                cursor: 'pointer',
                borderRadius: 6,
                overflow: 'hidden',
              }}
              onClick={() => trafficRef.current?.toggleStyle()}
            >
              <TrafficGraph ref={trafficRef} />
            </div>
          )}

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '3px 8px',
              fontSize: 11.5,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <Box
              title={t('home.components.traffic.metrics.uploadSpeed')}
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-start',
                gap: '4px',
                fontWeight: 600,
                color: 'var(--fc-fg)',
                whiteSpace: 'nowrap',
              }}
            >
              <Box
                component="span"
                sx={{ fontSize: 10.5, fontWeight: 700, color: 'var(--fc-sub)' }}
              >
                ↑
              </Box>
              <span>{formatCompactSpeed(traffic?.up || 0)}</span>
            </Box>

            <Box
              title={t('home.components.traffic.metrics.downloadSpeed')}
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: '4px',
                fontWeight: 600,
                color: 'var(--fc-fg)',
                whiteSpace: 'nowrap',
              }}
            >
              <Box
                component="span"
                sx={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: 'var(--fc-primary-deep)',
                }}
              >
                ↓
              </Box>
              <span>{formatCompactSpeed(traffic?.down || 0)}</span>
            </Box>

            {displayMemory && (
              <Box
                title={t('home.components.traffic.metrics.memoryUsage')}
                sx={{
                  gridColumn: '1 / -1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 11,
                  color: 'var(--fc-sub)',
                  pt: '2px',
                }}
              >
                <span>{t('home.components.traffic.metrics.memoryUsage')}</span>
                <Box
                  component="strong"
                  sx={{ color: 'var(--fc-fg)', fontWeight: 600 }}
                >
                  {inuse} {inuseUnit}
                </Box>
              </Box>
            )}
          </Box>

          <Box sx={{ height: '0.5px', bgcolor: 'var(--fc-line)', my: '2px' }} />

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            {ROUTING_SERVICES.map((service) => {
              const routing = verge?.[ROUTING_KEY[service]]
              const Glyph = SERVICE_BRAND_GLYPH[service]
              const enabled = Boolean(
                routing?.enabled && routing?.selected_exit,
              )
              const blocked = service === 'Claude' && !enabled
              const speed = enabled && pageVisible ? speeds?.[service] : null
              const totalDown = speed?.down ?? 0
              const speedLabel = speed
                ? `↓${formatCompactSpeed(totalDown)}`
                : '—'

              return (
                <Box
                  key={service}
                  onClick={() => navigate('/routing')}
                  title={t('layout.components.traffic.routingHint', {
                    exit:
                      routing?.selected_exit ||
                      t('layout.components.traffic.exitNotConfigured'),
                  })}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: 11.5,
                    cursor: 'pointer',
                    p: '2px 3px',
                    borderRadius: '7px',
                    transition: 'background-color 140ms ease-out',
                    '&:hover': { bgcolor: 'var(--fc-nav-active)' },
                  }}
                >
                  <Box
                    sx={{
                      width: 14,
                      height: 14,
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                      color: enabled
                        ? SERVICE_BRAND_COLOR[service]
                        : 'var(--fc-sub)',
                      opacity: enabled ? 1 : 0.42,
                    }}
                  >
                    <Glyph size={13.5} />
                  </Box>
                  <Box
                    sx={{
                      width: 5.5,
                      height: 5.5,
                      borderRadius: '50%',
                      flexShrink: 0,
                      bgcolor: enabled
                        ? 'var(--fc-ok)'
                        : blocked
                          ? 'var(--fc-bad)'
                          : 'var(--fc-sub)',
                      opacity: enabled || blocked ? 1 : 0.45,
                    }}
                  />
                  <Box
                    component="span"
                    sx={{
                      color: 'var(--fc-sub)',
                      fontSize: 11.5,
                      fontWeight: 500,
                      minWidth: 0,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {service}
                  </Box>
                  <Box
                    component="span"
                    data-numeric
                    sx={{
                      ml: 'auto',
                      pl: '4px',
                      flexShrink: 0,
                      fontSize: 11,
                      fontWeight: enabled ? 600 : 600,
                      color: enabled
                        ? 'var(--fc-fg)'
                        : blocked
                          ? 'var(--fc-warn)'
                          : 'var(--fc-sub)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {enabled
                      ? speedLabel
                      : blocked
                        ? t('layout.components.traffic.routingBlocked')
                        : t('layout.components.traffic.routingOff')}
                  </Box>
                </Box>
              )
            })}
          </Box>
        </div>

        {/* Collapsed Sidebar View: 4 Semantic Status Icon Pills (Green / Grey / Red) */}
        <div className="side-tr-collapsed-stack">
          <Tooltip title={trafficTooltip} placement="right" arrow>
            <Box
              component="button"
              type="button"
              onClick={() => navigate('/connections')}
              aria-label={trafficTooltip}
              sx={{
                appearance: 'none',
                border: 0,
                width: 42,
                height: 22,
                borderRadius: '8px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                bgcolor: PILL_STYLES[trafficPillState].bg,
                color: PILL_STYLES[trafficPillState].color,
                transition: 'transform 140ms ease-out',
                '&:hover': { transform: 'scale(1.05)' },
              }}
            >
              <PulseSvg />
            </Box>
          </Tooltip>

          {ROUTING_SERVICES.map((service) => {
            const routing = verge?.[ROUTING_KEY[service]]
            const Glyph = SERVICE_BRAND_GLYPH[service]
            const enabled = Boolean(routing?.enabled && routing?.selected_exit)
            const state: PillState = enabled
              ? 'ok'
              : service === 'Claude'
                ? 'err'
                : 'off'
            const statusText = enabled
              ? `${service}：${routing?.selected_exit}`
              : service === 'Claude'
                ? `${service}：${t('layout.components.traffic.routingBlocked')}`
                : `${service}：${t('layout.components.traffic.routingOff')}`

            return (
              <Tooltip key={service} title={statusText} placement="right" arrow>
                <Box
                  component="button"
                  type="button"
                  onClick={() => navigate('/routing')}
                  aria-label={statusText}
                  sx={{
                    appearance: 'none',
                    border: 0,
                    width: 42,
                    height: 22,
                    borderRadius: '8px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    bgcolor: PILL_STYLES[state].bg,
                    color: PILL_STYLES[state].color,
                    opacity: state === 'off' ? 0.78 : 1,
                    transition: 'transform 140ms ease-out',
                    '&:hover': { transform: 'scale(1.05)' },
                  }}
                >
                  <Glyph size={14} />
                </Box>
              </Tooltip>
            )
          })}
        </div>
      </Box>
    </ErrorBoundary>
  )
}
