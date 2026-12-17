import type { BoxProps, SvgIconProps, TypographyProps } from '@mui/material'
import { Box, Typography } from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import { ErrorBoundary } from 'react-error-boundary'
import { useTranslation } from 'react-i18next'

import {
  ROUTING_KEY,
  ROUTING_SERVICES,
} from '@/components/proxy/routing-services'
import {
  ArrowDownwardRounded,
  ArrowUpwardRounded,
  ErrorOutlineRounded,
  MemoryRounded,
} from '@/components/shared/lucide-icons'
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

const unavailableSx = {
  p: 1,
  minHeight: 60,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  bgcolor: 'error.light',
  borderRadius: 1,
  color: 'error.contrastText',
}

const TrafficUnavailableFallback = () => {
  const { t } = useTranslation()

  return (
    <Box sx={unavailableSx}>
      <ErrorOutlineRounded sx={{ mr: 1, fontSize: 20 }} />
      <Typography variant="caption">
        {t('shared.feedback.errors.trafficUnavailable')}
      </Typography>
    </Box>
  )
}

export const LayoutTraffic = () => {
  const { t } = useTranslation()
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

  const boxStyle: Pick<BoxProps, 'sx'> = {
    sx: {
      display: 'flex',
      alignItems: 'center',
      whiteSpace: 'nowrap',
    },
  }
  const iconStyle: Pick<SvgIconProps, 'sx'> = {
    sx: { mr: '4px', fontSize: 16 },
  }
  const valStyle: Pick<TypographyProps, 'component' | 'sx'> = {
    component: 'span',
    sx: {
      flex: '1 1 auto',
      userSelect: 'none',
      textAlign: 'right',
      fontVariantNumeric: 'tabular-nums',
    },
  }
  const unitStyle: Pick<TypographyProps, 'component' | 'color' | 'sx'> = {
    component: 'span',
    color: 'grey.500',
    sx: {
      flex: '0 0 auto',
      ml: '4px',
      userSelect: 'none',
      fontSize: '12px',
    },
  }

  const cardSx = {
    p: 1.25,
    bgcolor: 'var(--glass-bg-strong)',
    border: '1px solid var(--glass-edge)',
    borderRadius: 'var(--glass-radius-card)',
    boxShadow: 'var(--glass-card-shadow)',
  }

  return (
    <ErrorBoundary
      FallbackComponent={TrafficUnavailableFallback}
      onError={(error, errorInfo) =>
        console.error('[LayoutTraffic]', error, errorInfo)
      }
    >
      <Box
        className="glass-stagger"
        sx={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          gap: 1,
        }}
      >
        <Box sx={cardSx}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              mb: 0.5,
            }}
          >
            <Typography variant="caption" color="text.secondary">
              {t('layout.components.traffic.realtime')}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Box
                className={connected ? 'glass-pulse' : undefined}
                sx={{
                  width: 8,
                  height: 8,
                  flexShrink: 0,
                  borderRadius: '50%',
                  bgcolor: connected ? 'success.main' : 'grey.500',
                  color: connected ? 'success.main' : 'grey.500',
                }}
              />
              <Typography
                variant="caption"
                sx={{ color: connected ? 'success.main' : 'text.secondary' }}
              >
                {connected
                  ? t('layout.components.traffic.connected')
                  : t('layout.components.traffic.disconnected')}
              </Typography>
            </Box>
          </Box>
          {trafficGraph && pageVisible && (
            <div
              className="the-traffic-graph"
              style={{ width: '100%', height: 44, marginBottom: 4 }}
              onClick={trafficRef.current?.toggleStyle}
            >
              <TrafficGraph ref={trafficRef} />
            </div>
          )}

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(96px, 1fr))',
              gap: 0.5,
              columnGap: 1,
            }}
          >
            <Box
              title={`${t('home.components.traffic.metrics.uploadSpeed')}`}
              {...boxStyle}
              sx={{
                ...boxStyle.sx,
              }}
            >
              <ArrowUpwardRounded
                {...iconStyle}
                color={(traffic?.up || 0) > 0 ? 'secondary' : 'disabled'}
              />
              <Typography {...valStyle} color="secondary">
                {up}
              </Typography>
              <Typography {...unitStyle}>{upUnit}/s</Typography>
            </Box>

            <Box
              title={`${t('home.components.traffic.metrics.downloadSpeed')}`}
              {...boxStyle}
              sx={{
                ...boxStyle.sx,
              }}
            >
              <ArrowDownwardRounded
                {...iconStyle}
                color={(traffic?.down || 0) > 0 ? 'primary' : 'disabled'}
              />
              <Typography {...valStyle} color="primary">
                {down}
              </Typography>
              <Typography {...unitStyle}>{downUnit}/s</Typography>
            </Box>

            {displayMemory && (
              <Box
                title={`${t('home.components.traffic.metrics.memoryUsage')} `}
                {...boxStyle}
                sx={{
                  ...boxStyle.sx,
                  gridColumn: '1 / -1',
                  cursor: 'auto',
                }}
                color={'disabled'}
                onClick={async () => {}}
              >
                <MemoryRounded {...iconStyle} />
                <Typography {...valStyle}>{inuse}</Typography>
                <Typography {...unitStyle}>{inuseUnit}</Typography>
              </Box>
            )}
          </Box>

          <Box
            sx={{
              mt: 1,
              pt: 1,
              borderTop: '1px solid var(--glass-hairline)',
              display: 'flex',
              flexDirection: 'column',
              gap: 0.5,
            }}
          >
            {ROUTING_SERVICES.map((service) => {
              const routing = verge?.[ROUTING_KEY[service]]
              const Glyph = SERVICE_BRAND_GLYPH[service]
              const enabled = routing?.enabled
              const speed = enabled && pageVisible ? speeds?.[service] : null
              const format = (value: number) =>
                speed ? `${parseTraffic(value).join(' ')}/s` : '—'
              return (
                <Box
                  key={service}
                  title={t('layout.components.traffic.routingHint', {
                    exit:
                      routing?.selected_exit ||
                      t('layout.components.traffic.exitNotConfigured'),
                  })}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    columnGap: 0.5,
                  }}
                >
                  {/* Speeds keep their width; only the name gives way in a narrow sidebar. */}
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.75,
                      minWidth: 0,
                    }}
                  >
                    {/* 品牌图标兼作状态灯：启用为品牌色带呼吸光晕，未启用为灰色 */}
                    <Box
                      className={enabled ? 'glass-pulse' : undefined}
                      sx={{
                        width: 14,
                        height: 14,
                        flexShrink: 0,
                        display: 'flex',
                        borderRadius: '50%',
                        color: enabled
                          ? SERVICE_BRAND_COLOR[service]
                          : 'grey.500',
                        '& svg': { position: 'relative', zIndex: 1 },
                      }}
                    >
                      <Glyph size={14} />
                    </Box>
                    <Typography variant="caption" color="text.secondary" noWrap>
                      {service}
                    </Typography>
                  </Box>
                  {enabled ? (
                    <Typography
                      variant="caption"
                      component="span"
                      data-numeric
                      sx={{
                        ml: 'auto',
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.25,
                        fontVariantNumeric: 'tabular-nums',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <ArrowUpwardRounded
                        sx={{ fontSize: 12 }}
                        color={speed && speed.up > 0 ? 'secondary' : 'disabled'}
                      />
                      {format(speed?.up ?? 0)}
                      <ArrowDownwardRounded
                        sx={{ fontSize: 12, ml: 0.25 }}
                        color={speed && speed.down > 0 ? 'primary' : 'disabled'}
                      />
                      {format(speed?.down ?? 0)}
                    </Typography>
                  ) : (
                    <Typography
                      variant="caption"
                      // Claude is rejected by the core while its routing is off
                      color={
                        service === 'Claude' ? 'warning.main' : 'text.secondary'
                      }
                      sx={{ ml: 'auto', flexShrink: 0, whiteSpace: 'nowrap' }}
                    >
                      {service === 'Claude'
                        ? t('layout.components.traffic.routingBlocked')
                        : t('layout.components.traffic.routingOff')}
                    </Typography>
                  )}
                </Box>
              )
            })}
          </Box>
        </Box>
      </Box>
    </ErrorBoundary>
  )
}
