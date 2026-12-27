import { useTheme } from '@mui/material'
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import { Traffic } from 'tauri-plugin-mihomo-api'

const MAX_POINTS = 24
const SAMPLE_INTERVAL_MS = 1000

const zeroTraffic: Traffic = { up: 0, down: 0, upTotal: 0, downTotal: 0 }
const createDefaultList = () =>
  Array.from({ length: MAX_POINTS }, () => ({ ...zeroTraffic }))

export interface TrafficRef {
  appendData: (data: Traffic) => void
  toggleStyle: () => void
}

/**
 * Compact dual-wave Catmull-Rom traffic sparkline for sidebar footer.
 * Click toggles between smooth waves and rounded bars.
 */
export function TrafficGraph({ ref }: { ref?: Ref<TrafficRef> }) {
  const isWaveRef = useRef(true)
  const listRef = useRef<Traffic[]>(createDefaultList())
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const cacheRef = useRef<Traffic | null>(null)
  const drawRef = useRef<() => void>(() => {})

  const { palette } = useTheme()

  useImperativeHandle(ref, () => ({
    appendData: (data: Traffic) => {
      cacheRef.current = data
    },
    toggleStyle: () => {
      isWaveRef.current = !isWaveRef.current
      drawRef.current()
    },
  }))

  useEffect(() => {
    const timer = window.setInterval(() => {
      const data = cacheRef.current ?? zeroTraffic
      cacheRef.current = null
      const list = listRef.current
      list.shift()
      list.push(data)
      drawRef.current()
    }, SAMPLE_INTERVAL_MS)

    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const isDark = palette.mode === 'dark'
    const primary = palette.primary.main || (isDark ? '#f59436' : '#156cf6')
    const ulColor = isDark ? '#fbbf24' : '#38bdf8'

    const draw = () => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight || 28
      if (w <= 0) return

      const dpr = window.devicePixelRatio || 1
      const targetW = Math.round(w * dpr)
      const targetH = Math.round(h * dpr)
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW
        canvas.height = targetH
      }

      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      const list = listRef.current
      const dlData = list.map((d) => d.down)
      const ulData = list.map((d) => d.up)

      if (!isWaveRef.current) {
        const slot = w / list.length
        const bw = Math.max(2, slot * 0.34)
        const maxDl = Math.max(...dlData, 1024) * 1.15
        const maxUl = Math.max(...ulData, 1024) * 1.35
        for (let i = 0; i < list.length; i++) {
          const x = i * slot + slot * 0.12
          const dh = Math.max(2, (dlData[i] / maxDl) * (h - 4))
          const uh = Math.max(1.5, (ulData[i] / maxUl) * (h - 8))
          ctx.fillStyle = `${primary}cc`
          ctx.beginPath()
          ctx.roundRect(x, h - dh, bw, dh, 2)
          ctx.fill()
          ctx.fillStyle = `${ulColor}99`
          ctx.beginPath()
          ctx.roundRect(x + bw + 1, h - uh, bw, uh, 2)
          ctx.fill()
        }
        return
      }

      const plotMini = (
        data: number[],
        yTop: number,
        yBot: number,
        stroke: string,
        fill: string,
      ) => {
        const minV = Math.min(...data) * 0.72
        const maxV = Math.max(...data, 1024) * 1.12
        const span = Math.max(1, maxV - minV)
        const pts = data.map((v, i) => ({
          x: (i / (data.length - 1)) * w,
          y: yBot - ((v - minV) / span) * (yBot - yTop),
        }))

        ctx.beginPath()
        ctx.moveTo(pts[0].x, pts[0].y)
        for (let i = 0; i < pts.length - 1; i++) {
          const p0 = pts[Math.max(0, i - 1)]
          const p1 = pts[i]
          const p2 = pts[i + 1]
          const p3 = pts[Math.min(pts.length - 1, i + 2)]
          ctx.bezierCurveTo(
            p1.x + (p2.x - p0.x) / 5.2,
            p1.y + (p2.y - p0.y) / 5.2,
            p2.x - (p3.x - p1.x) / 5.2,
            p2.y - (p3.y - p1.y) / 5.2,
            p2.x,
            p2.y,
          )
        }
        ctx.strokeStyle = stroke
        ctx.lineWidth = 1.5
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.stroke()

        ctx.lineTo(w, h)
        ctx.lineTo(0, h)
        ctx.closePath()
        ctx.fillStyle = fill
        ctx.fill()
      }

      plotMini(dlData, 4, h - 6, primary, `${primary}24`)
      plotMini(ulData, h * 0.48, h - 2, ulColor, `${ulColor}1a`)
    }

    drawRef.current = draw
    draw()

    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(draw)
      ro.observe(canvas)
    }

    return () => {
      if (drawRef.current === draw) drawRef.current = () => {}
      ro?.disconnect()
    }
  }, [palette])

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  )
}
