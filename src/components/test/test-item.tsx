import { Box, Menu, MenuItem } from '@mui/material'
import { useLockFn } from 'ahooks'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { LanguageRounded } from '@/components/shared/lucide-icons'
import { useIconCache } from '@/hooks/use-icon-cache'
import { cmdTestDelay } from '@/services/cmds'
import delayManager from '@/services/delay'
import { showNotice } from '@/services/notice-service'
import { useTestAllCounter } from '@/store/app-store-context'

interface Props {
  itemData: IVergeTestItem
  onEdit: () => void
  onDelete: (uid: string) => void
}

const getDelayStyle = (delay: number): { color: string; bars: number } => {
  if (delay === -2) return { color: 'var(--fc-sub)', bars: 0 }
  if (delay === -1) return { color: 'var(--fc-sub)', bars: 0 }
  if (delay === 0 || delay >= 10000) return { color: 'var(--fc-bad)', bars: 1 }
  if (delay >= 400) return { color: 'var(--fc-warn)', bars: 2 }
  return { color: 'var(--fc-ok)', bars: 3 }
}

export const TestItem = ({ itemData, onEdit, onDelete: removeTest }: Props) => {
  const { t, i18n } = useTranslation()
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
  const [position, setPosition] = useState({ left: 0, top: 0 })
  const [delay, setDelay] = useState(-1)
  const { uid, name, icon, url } = itemData
  const iconCachePath = useIconCache({ icon: icon!, cacheKey: uid! })

  const onDelay = useCallback(async () => {
    setDelay(-2)
    try {
      const result = await cmdTestDelay(url!)
      setDelay(result)
    } catch (err) {
      setDelay(-1)
      showNotice.error(err)
    }
  }, [url])

  const onEditTest = () => {
    setAnchorEl(null)
    onEdit()
  }

  const onDelete = useLockFn(async () => {
    setAnchorEl(null)
    try {
      removeTest(uid!)
    } catch (err: any) {
      showNotice.error(err)
    }
  })

  const menu = [
    { label: t('shared.actions.edit'), handler: onEditTest },
    { label: t('shared.actions.delete'), handler: onDelete },
  ]

  const testAllCounter = useTestAllCounter()
  const onDelayRef = useRef(onDelay)
  onDelayRef.current = onDelay
  const mountedRef = useRef(false)
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true
      return
    }
    void onDelayRef.current()
  }, [testAllCounter])

  const { color: delayColor, bars } = getDelayStyle(delay)

  const isTimeout = delay === 0 || delay >= 10000
  const fullDelayLabel =
    delay === -2
      ? '...'
      : delay === -1
        ? t('tests.components.item.actions.test')
        : delayManager.formatDelay(delay)
  const delayLabel =
    isTimeout && i18n.language.toLowerCase().startsWith('zh')
      ? '超时'
      : fullDelayLabel

  const iconSrc =
    icon && icon.trim() !== ''
      ? icon.trim().startsWith('http')
        ? iconCachePath === ''
          ? icon
          : iconCachePath
        : icon.trim().startsWith('data')
          ? icon
          : icon.trim().startsWith('<svg')
            ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(icon)}`
            : null
      : null

  return (
    <>
      <Box
        component="button"
        type="button"
        data-sortable-handle
        onClick={(e) => {
          e.preventDefault()
          void onDelay()
        }}
        onContextMenu={(event) => {
          const { clientX, clientY } = event
          setPosition({ top: clientY, left: clientX })
          setAnchorEl(event.currentTarget)
          event.preventDefault()
        }}
        sx={{
          appearance: 'none',
          border: 0,
          width: '100%',
          minWidth: 0,
          height: '100%',
          minHeight: 48,
          overflow: 'hidden',
          bgcolor: 'var(--fc-block)',
          color: 'var(--fc-fg)',
          borderRadius: '14px',
          p: '6px 7px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          textAlign: 'left',
          cursor: 'pointer',
          transition:
            'background-color 140ms ease-out, transform 140ms ease-out',
          '&:hover': {
            bgcolor: 'var(--fc-block-hover)',
            transform: 'translateY(-1px)',
          },
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <Box
            sx={{
              width: 15,
              height: 15,
              display: 'grid',
              placeItems: 'center',
              color: 'var(--fc-fg)',
            }}
          >
            {iconSrc ? (
              <img
                alt={name ?? ''}
                src={iconSrc}
                style={{ width: 14, height: 14, objectFit: 'contain' }}
              />
            ) : (
              <LanguageRounded sx={{ fontSize: 14 }} />
            )}
          </Box>
          <Box
            aria-hidden="true"
            sx={{
              display: 'inline-flex',
              alignItems: 'flex-end',
              gap: '1.5px',
              height: 9,
              color: delayColor,
            }}
          >
            {[3.5, 6, 9].map((h, i) => (
              <Box
                key={h}
                component="span"
                sx={{
                  width: 2,
                  height: h,
                  borderRadius: '1px',
                  bgcolor: 'currentColor',
                  opacity: bars === 0 || i < bars ? 1 : 0.28,
                }}
              />
            ))}
          </Box>
        </Box>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            width: '100%',
            gap: '3px',
            minWidth: 0,
          }}
        >
          <Box
            component="span"
            title={name ?? undefined}
            sx={{
              flex: '1 1 auto',
              minWidth: 0,
              fontSize: 10.5,
              fontWeight: 500,
              color: 'var(--fc-sub)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {name}
          </Box>
          <Box
            component="span"
            title={fullDelayLabel}
            data-numeric
            sx={{
              fontSize: 9.5,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: delayColor,
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            {delayLabel}
          </Box>
        </Box>
      </Box>

      <Menu
        open={!!anchorEl}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorPosition={position}
        anchorReference="anchorPosition"
        transitionDuration={160}
        onContextMenu={(e) => {
          setAnchorEl(null)
          e.preventDefault()
        }}
      >
        {menu.map((item) => (
          <MenuItem
            key={item.label}
            onClick={item.handler}
            sx={{ minWidth: 110 }}
            dense
          >
            {item.label}
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}
