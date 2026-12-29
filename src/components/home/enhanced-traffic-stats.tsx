import { Alert, Box, Button, Typography, useTheme } from '@mui/material'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ErrorBoundary, FallbackProps } from 'react-error-boundary'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { ErrorOutlineRounded } from '@/components/shared/lucide-icons'
import { useConnectionSummaryData } from '@/hooks/use-connection-data'
import { useMemoryData } from '@/hooks/use-memory-data'
import { useTrafficData } from '@/hooks/use-traffic-data'
import { useVerge } from '@/hooks/use-verge'
import { useVisibility } from '@/hooks/use-visibility'
import parseTraffic from '@/utils/parse-traffic'

const WAVE_POINTS = 16
const AMBIENT_BLOB_PATH =
  'M50,6 C58,6 63,12 71,15 C79,18 88,16 92,24 C96,32 91,41 93,50 C95,59 97,69 91,76 C85,83 75,83 66,87 C57,91 50,96 41,94 C32,92 26,84 18,79 C10,74 5,65 6,55 C7,45 14,38 16,28 C18,18 24,10 33,8 C42,6 42,6 50,6 Z'

const fallbackSx = {
  p: 2,
  minHeight: 180,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: '24px',
  bgcolor: 'var(--fc-card)',
  boxShadow: 'var(--fc-card-shadow)',
}

const reloadPage = () => window.location.reload()

const TrafficFallback = ({ error, resetErrorBoundary }: FallbackProps) => {
  const { t } = useTranslation()

  return (
    <Box sx={fallbackSx}>
      <ErrorOutlineRounded color="error" sx={{ fontSize: 36, mb: 1 }} />
      <Typography variant="subtitle2" gutterBottom>
        {t('shared.feedback.errors.trafficStats')}
      </Typography>
      <Alert severity="error" sx={{ mb: 1.5, maxWidth: 360 }}>
        {error instanceof Error
          ? error.message
          : t('shared.feedback.errors.unknown')}
      </Alert>
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button variant="contained" size="small" onClick={resetErrorBoundary}>
          {t('shared.actions.retry')}
        </Button>
        <Button variant="outlined" size="small" onClick={reloadPage}>
          {t('shared.actions.refreshPage')}
        </Button>
      </Box>
    </Box>
  )
}

export const EnhancedTrafficStats = () => {
  const { t } = useTranslation()
  const theme = useTheme()
  const navigate = useNavigate()
  const { verge } = useVerge()
  const pageVisible = useVisibility()

  const isDark = theme.palette.mode === 'dark'
  const trafficGraph = verge?.traffic_graph ?? true
  const displayMemory = verge?.enable_memory_usage ?? true

  const [chartStyle, setChartStyle] = useState<'line' | 'bar'>('line')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dlHistoryRef = useRef<number[]>(Array(WAVE_POINTS).fill(0))
  const ulHistoryRef = useRef<number[]>(Array(WAVE_POINTS).fill(0))
  const peakDlRef = useRef<number>(0)
  const peakUlRef = useRef<number>(0)

  const {
    response: { data: traffic },
  } = useTrafficData({ enabled: pageVisible })

  const {
    response: { data: memory },
  } = useMemoryData({ enabled: displayMemory && pageVisible })

  const {
    response: { data: connectionSummary },
  } = useConnectionSummaryData({ enabled: pageVisible })

  const drawWave = useCallback(() => {
    const cv = canvasRef.current
    if (!cv) return
    const w = cv.clientWidth || 360
    const h = cv.clientHeight || 82
    if (w <= 0) return

    const dpr = window.devicePixelRatio || 1
    const targetW = Math.round(w * dpr)
    const targetH = Math.round(h * dpr)
    if (cv.width !== targetW || cv.height !== targetH) {
      cv.width = targetW
      cv.height = targetH
    }

    const ctx = cv.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)

    const primary =
      theme.palette.primary.main || (isDark ? '#f59436' : '#156cf6')
    const ulColor = isDark ? '#fbbf24' : '#38bdf8'
    const dlH = dlHistoryRef.current
    const ulH = ulHistoryRef.current

    if (chartStyle === 'bar') {
      const padX = 16
      const usableW = w - padX * 2
      const slot = usableW / dlH.length
      const bw = Math.max(4, slot * 0.3)
      const maxDl = Math.max(...dlH, 1024) * 1.2
      const maxUl = Math.max(...ulH, 1024) * 1.65
      for (let i = 0; i < dlH.length; i++) {
        const x = padX + i * slot + slot * 0.14
        const dh = Math.max(4, (dlH[i] / maxDl) * (h - 24))
        const uh = Math.max(3, (ulH[i] / maxUl) * (h - 32))
        ctx.fillStyle = `${primary}cc`
        ctx.beginPath()
        ctx.roundRect(x, h - 14 - dh, bw, dh, 4)
        ctx.fill()
        ctx.fillStyle = `${ulColor}aa`
        ctx.beginPath()
        ctx.roundRect(x + bw + 3, h - 14 - uh, bw, uh, 4)
        ctx.fill()
      }
      return
    }

    const plotOrganicWave = (
      data: number[],
      yTop: number,
      yBot: number,
      strokeColor: string,
      fillTop: string,
      fillBot: string,
      lineWidth: number,
    ) => {
      const minV = Math.min(...data) * 0.72
      const maxV = Math.max(...data, 1024) * 1.12
      const span = Math.max(1, maxV - minV)
      const pts = data.map((v, i) => ({
        x: (i / (data.length - 1)) * (w + 8) - 4,
        y: yBot - ((v - minV) / span) * (yBot - yTop),
      }))
      ctx.beginPath()
      ctx.moveTo(pts[0].x, pts[0].y)
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)]
        const p1 = pts[i]
        const p2 = pts[i + 1]
        const p3 = pts[Math.min(pts.length - 1, i + 2)]
        const cp1x = p1.x + (p2.x - p0.x) / 5.2
        const cp1y = p1.y + (p2.y - p0.y) / 5.2
        const cp2x = p2.x - (p3.x - p1.x) / 5.2
        const cp2y = p2.y - (p3.y - p1.y) / 5.2
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y)
      }
      ctx.strokeStyle = strokeColor
      ctx.lineWidth = lineWidth
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.stroke()

      const grad = ctx.createLinearGradient(0, yTop, 0, h)
      grad.addColorStop(0, fillTop)
      grad.addColorStop(1, fillBot)
      ctx.lineTo(w + 6, h)
      ctx.lineTo(-6, h)
      ctx.closePath()
      ctx.fillStyle = grad
      ctx.fill()
    }

    plotOrganicWave(
      dlH,
      10,
      h - 26,
      primary,
      `${primary}${isDark ? '34' : '26'}`,
      `${primary}02`,
      2.2,
    )
    plotOrganicWave(
      ulH,
      h * 0.4,
      h - 16,
      ulColor,
      `${ulColor}${isDark ? '24' : '1c'}`,
      `${ulColor}01`,
      1.8,
    )
  }, [chartStyle, isDark, theme.palette.primary.main])

  useEffect(() => {
    const down = traffic?.down || 0
    const up = traffic?.up || 0
    if (down > peakDlRef.current) peakDlRef.current = down
    if (up > peakUlRef.current) peakUlRef.current = up

    dlHistoryRef.current.shift()
    dlHistoryRef.current.push(down)
    ulHistoryRef.current.shift()
    ulHistoryRef.current.push(up)
    drawWave()
  }, [traffic, drawWave])

  useEffect(() => {
    drawWave()
    const cv = canvasRef.current
    if (!cv || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(drawWave)
    ro.observe(cv)
    return () => ro.disconnect()
  }, [drawWave])

  const parsed = useMemo(() => {
    const [up, upUnit] = parseTraffic(traffic?.up || 0)
    const [down, downUnit] = parseTraffic(traffic?.down || 0)
    const [inuse, inuseUnit] = parseTraffic(memory?.inuse || 0)
    const [upTotal, upTotalUnit] = parseTraffic(traffic?.upTotal || 0)
    const [downTotal, downTotalUnit] = parseTraffic(traffic?.downTotal || 0)
    const [peakDl, peakDlUnit] = parseTraffic(peakDlRef.current)
    const [peakUl, peakUlUnit] = parseTraffic(peakUlRef.current)

    return {
      up,
      upUnit,
      down,
      downUnit,
      inuse,
      inuseUnit,
      upTotal: `${upTotal} ${upTotalUnit}`,
      downTotal: `${downTotal} ${downTotalUnit}`,
      peakDl: `${peakDl}${peakDlUnit.slice(0, 1)}`,
      peakUl: `${peakUl}${peakUlUnit.slice(0, 1)}`,
      connectionsCount: connectionSummary?.activeConnectionCount ?? 0,
    }
  }, [traffic, memory, connectionSummary])

  const toggleStyle = (e?: React.MouseEvent) => {
    e?.stopPropagation()
    setChartStyle((prev) => (prev === 'line' ? 'bar' : 'line'))
  }

  return (
    <ErrorBoundary
      FallbackComponent={TrafficFallback}
      onError={(error, errorInfo) =>
        console.error('[EnhancedTrafficStats]', error, errorInfo)
      }
    >
      <Box
        onClick={() => toggleStyle()}
        sx={{
          position: 'relative',
          bgcolor: 'var(--fc-card)',
          borderRadius: '24px',
          boxShadow: 'var(--fc-card-shadow)',
          p: trafficGraph ? '15px 17px 80px' : '15px 17px 14px',
          minWidth: 0,
          height: '100%',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          gap: '11px',
          cursor: 'pointer',
          '@container pane (max-width: 520px)': {
            borderRadius: '20px',
            p: trafficGraph ? '13px 14px 76px' : '13px 14px 12px',
          },
          '&:hover .tr-ambient-blob': {
            transform: 'scale(1.04) rotate(8deg)',
            opacity: 0.65,
          },
        }}
      >
        {/* Quiet Organic Ambient Accent */}
        <Box
          component="svg"
          className="tr-ambient-blob"
          viewBox="0 0 100 100"
          aria-hidden="true"
          sx={{
            position: 'absolute',
            right: '-46px',
            top: '-54px',
            width: 210,
            height: 210,
            color: 'var(--fc-cookie)',
            opacity: 0.52,
            pointerEvents: 'none',
            transition:
              'transform 420ms cubic-bezier(0.16, 1, 0.3, 1), opacity 260ms ease-out',
          }}
        >
          <path fill="currentColor" d={AMBIENT_BLOB_PATH} />
        </Box>

        {/* Header */}
        <Box
          sx={{
            position: 'relative',
            zIndex: 2,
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
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
            {t('layout.components.traffic.realtime')}
          </Box>
          {trafficGraph && (
            <Box
              component="button"
              type="button"
              onClick={toggleStyle}
              sx={{
                appearance: 'none',
                border: 0,
                bgcolor: 'var(--fc-block)',
                color: 'var(--fc-sub)',
                height: 24,
                px: '9px',
                borderRadius: '999px',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
                transition:
                  'background-color 140ms ease-out, color 140ms ease-out',
                '&:hover': {
                  bgcolor: 'var(--fc-block-hover)',
                  color: 'var(--fc-fg)',
                },
              }}
            >
              {chartStyle === 'line' ? '波浪图' : '柱状图'}
            </Box>
          )}
        </Box>

        {/* Open Dual-Column Speeds */}
        <Box
          data-numeric
          sx={{
            position: 'relative',
            zIndex: 2,
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '14px',
            alignItems: 'start',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: '3px',
              minWidth: 0,
            }}
          >
            <Box
              component="span"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: 11,
                fontWeight: 600,
                color: 'var(--fc-sub)',
              }}
            >
              <Box
                component="span"
                sx={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  bgcolor: 'var(--fc-primary)',
                }}
              />
              ↓ {t('shared.labels.downloaded')}
            </Box>
            <Box
              sx={{
                fontSize: 'clamp(19px, 2.1vw, 24px)',
                fontWeight: 700,
                letterSpacing: '-0.03em',
                color: 'var(--fc-fg)',
                lineHeight: 1.1,
                whiteSpace: 'nowrap',
              }}
            >
              {parsed.down}
              <Box
                component="span"
                sx={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: 'var(--fc-sub)',
                  ml: '3px',
                }}
              >
                {parsed.downUnit}/s
              </Box>
            </Box>
            <Box
              component="span"
              sx={{
                fontSize: 11,
                color: 'var(--fc-sub)',
                whiteSpace: 'nowrap',
              }}
            >
              {parsed.downTotal} · 峰值 {parsed.peakDl}
            </Box>
          </Box>

          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: '3px',
              minWidth: 0,
            }}
          >
            <Box
              component="span"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: 11,
                fontWeight: 600,
                color: 'var(--fc-sub)',
              }}
            >
              <Box
                component="span"
                sx={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  bgcolor: isDark ? '#fbbf24' : '#38bdf8',
                }}
              />
              ↑ {t('shared.labels.uploaded')}
            </Box>
            <Box
              sx={{
                fontSize: 'clamp(19px, 2.1vw, 24px)',
                fontWeight: 700,
                letterSpacing: '-0.03em',
                color: 'var(--fc-fg)',
                lineHeight: 1.1,
                whiteSpace: 'nowrap',
              }}
            >
              {parsed.up}
              <Box
                component="span"
                sx={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: 'var(--fc-sub)',
                  ml: '3px',
                }}
              >
                {parsed.upUnit}/s
              </Box>
            </Box>
            <Box
              component="span"
              sx={{
                fontSize: 11,
                color: 'var(--fc-sub)',
                whiteSpace: 'nowrap',
              }}
            >
              {parsed.upTotal} · 峰值 {parsed.peakUl}
            </Box>
          </Box>
        </Box>

        {/* Metadata Pills: Active Connections (clickable) + Memory Usage */}
        <Box
          data-numeric
          sx={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            flexWrap: 'wrap',
          }}
        >
          <Box
            component="button"
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              navigate('/connections')
            }}
            sx={{
              appearance: 'none',
              border: 0,
              bgcolor: 'var(--fc-block)',
              color: 'var(--fc-sub)',
              px: '9px',
              py: '3px',
              borderRadius: '999px',
              fontSize: 10.5,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              cursor: 'pointer',
              transition: 'background-color 140ms ease-out',
              '&:hover': { bgcolor: 'var(--fc-block-hover)' },
            }}
          >
            {t('home.components.traffic.metrics.activeConnections')}
            <Box component="strong" sx={{ color: 'var(--fc-fg)' }}>
              {parsed.connectionsCount}
            </Box>
          </Box>

          {displayMemory && (
            <Box
              component="span"
              sx={{
                bgcolor: 'var(--fc-block)',
                color: 'var(--fc-sub)',
                px: '9px',
                py: '3px',
                borderRadius: '999px',
                fontSize: 10.5,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              {t('home.components.traffic.metrics.memoryUsage')}
              <Box component="strong" sx={{ color: 'var(--fc-fg)' }}>
                {parsed.inuse} {parsed.inuseUnit}
              </Box>
            </Box>
          )}
        </Box>

        {/* Full-Bleed Flowing Dual Wave Canvas */}
        {trafficGraph && pageVisible && (
          <canvas
            ref={canvasRef}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              width: '100%',
              height: 80,
              display: 'block',
              pointerEvents: 'none',
            }}
          />
        )}
      </Box>
    </ErrorBoundary>
  )
}
