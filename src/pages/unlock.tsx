import { Box, Button, CircularProgress, Typography } from '@mui/material'
import { Channel } from '@tauri-apps/api/core'
import { useLockFn } from 'ahooks'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { BaseEmpty, BasePage } from '@/components/base'
import { RefreshRounded } from '@/components/shared/lucide-icons'
import {
  checkMediaUnlock,
  checkMediaUnlockItem,
  getUnlockItems,
  type UnlockItem,
} from '@/services/cmds'
import { showNotice } from '@/services/notice-service'

const UNLOCK_RESULTS_STORAGE_KEY = 'clash_verge_unlock_results'

const STATUS_LABEL_KEYS: Record<string, string> = {
  Pending: 'tests.statuses.test.pending',
  Yes: 'tests.statuses.test.yes',
  No: 'tests.statuses.test.no',
  Failed: 'tests.statuses.test.failed',
  Risky: 'tests.statuses.test.risky',
  Completed: 'tests.statuses.test.completed',
  'Disallowed ISP': 'tests.statuses.test.disallowedIsp',
  'Originals Only': 'tests.statuses.test.originalsOnly',
  'No (IP Banned By Disney+)': 'tests.statuses.test.noDisney',
  'Unsupported Country/Region': 'tests.statuses.test.unsupportedRegion',
  'Failed (Network Connection)': 'tests.statuses.test.failedNetwork',
}

const normalizeUnlockName = (name: string) => name.trim().toLowerCase()
const getStatusPriority = (status: string) => (status === 'Pending' ? 0 : 1)
const mergeOptionalFields = (preferred: UnlockItem, fallback: UnlockItem) => ({
  ...preferred,
  region: preferred.region ?? fallback.region,
  check_time: preferred.check_time ?? fallback.check_time,
})

const dedupeUnlockItems = (items: UnlockItem[]) => {
  const map = new Map<string, UnlockItem>()

  items.forEach((item) => {
    const key = normalizeUnlockName(item.name)
    const existing = map.get(key)

    if (!existing) {
      map.set(key, item)
      return
    }

    const existingPriority = getStatusPriority(existing.status)
    const itemPriority = getStatusPriority(item.status)

    if (itemPriority > existingPriority) {
      map.set(key, mergeOptionalFields(item, existing))
      return
    }
    map.set(key, mergeOptionalFields(existing, item))
  })

  return Array.from(map.values())
}

const getStatusPillColors = (status: string) => {
  if (status === 'Yes' || status === 'Completed') {
    return { bg: 'var(--fc-ok-soft)', color: 'var(--fc-ok)' }
  }
  if (status === 'Soon' || status === 'Risky' || status === 'Originals Only') {
    return { bg: 'var(--fc-warn-soft)', color: 'var(--fc-warn)' }
  }
  if (
    status === 'No' ||
    status.includes('Failed') ||
    status === 'Disallowed ISP' ||
    status === 'Blocked' ||
    status === 'Unsupported Country/Region'
  ) {
    return { bg: 'var(--fc-bad-soft)', color: 'var(--fc-bad)' }
  }
  return { bg: 'var(--fc-block)', color: 'var(--fc-sub)' }
}

const UnlockPage = () => {
  const { t } = useTranslation()

  const [unlockItems, setUnlockItems] = useState<UnlockItem[]>([])
  const unlockItemsRef = useRef<UnlockItem[]>([])
  const [isCheckingAll, setIsCheckingAll] = useState(false)
  const [loadingItems, setLoadingItems] = useState<string[]>([])

  const saveResultsToStorage = (items: UnlockItem[]) => {
    try {
      localStorage.setItem(UNLOCK_RESULTS_STORAGE_KEY, JSON.stringify(items))
    } catch (err) {
      console.error('Failed to save results to storage:', err)
    }
  }

  useEffect(() => {
    let storedItems: UnlockItem[] = []
    try {
      const itemsJson = localStorage.getItem(UNLOCK_RESULTS_STORAGE_KEY)
      if (itemsJson) {
        storedItems = dedupeUnlockItems(JSON.parse(itemsJson) as UnlockItem[])
      }
    } catch (err) {
      console.error('Failed to load results from storage:', err)
    }

    void (async () => {
      try {
        const defaultItems = await getUnlockItems()
        const existingMap = new Map(
          storedItems.map((item) => [normalizeUnlockName(item.name), item]),
        )
        const mergedItems = defaultItems.map((item) => {
          const matchedItem = existingMap.get(normalizeUnlockName(item.name))
          return matchedItem ? { ...matchedItem, name: item.name } : item
        })

        const sortedItems = mergedItems.sort((a, b) =>
          a.name.localeCompare(b.name),
        )
        unlockItemsRef.current = sortedItems
        setUnlockItems(sortedItems)
      } catch (err: any) {
        console.error('Failed to get unlock items:', err)
      }
    })()
  }, [])

  const checkAllMedia = useLockFn(async () => {
    const onComplete = new Channel<UnlockItem>((result) => {
      const updatedItems = unlockItemsRef.current.map((item) =>
        item.name === result.name ? result : item,
      )
      unlockItemsRef.current = updatedItems
      setUnlockItems(updatedItems)
      setLoadingItems((items) => items.filter((name) => name !== result.name))
    })

    try {
      setIsCheckingAll(true)
      setLoadingItems(unlockItems.map((item) => item.name))
      const result = await checkMediaUnlock(onComplete)
      const sortedItems = result.sort((a, b) => a.name.localeCompare(b.name))

      unlockItemsRef.current = sortedItems
      setUnlockItems(sortedItems)
      saveResultsToStorage(sortedItems)
    } catch (err: any) {
      showNotice.error('tests.unlock.page.messages.detectionTimeout', err)
      console.error('Failed to check media unlock:', err)
    } finally {
      setLoadingItems([])
      setIsCheckingAll(false)
    }
  })

  const checkSingleMedia = async (name: string) => {
    setLoadingItems((items) => [...items, name])
    try {
      const result = await checkMediaUnlockItem(name)
      const updatedItems = unlockItemsRef.current.map((item) =>
        item.name === name ? result : item,
      )

      unlockItemsRef.current = updatedItems
      setUnlockItems(updatedItems)
      saveResultsToStorage(updatedItems)
    } catch (err: any) {
      showNotice.error(
        'tests.unlock.page.messages.detectionFailedWithName',
        { name },
        err,
      )
      console.error(`Failed to check ${name}:`, err)
    } finally {
      setLoadingItems((items) => items.filter((item) => item !== name))
    }
  }

  const unlockedCount = useMemo(
    () =>
      unlockItems.filter(
        (i) => i.status === 'Yes' || i.status === 'Completed',
      ).length,
    [unlockItems],
  )

  return (
    <BasePage
      title={t('tests.unlock.page.title')}
      header={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {unlockItems.length > 0 && (
            <Box
              component="span"
              data-numeric
              sx={{
                fontSize: 11,
                fontWeight: 600,
                px: '9px',
                py: '3px',
                borderRadius: '999px',
                bgcolor: 'var(--fc-ok-soft)',
                color: 'var(--fc-ok)',
              }}
            >
              {unlockedCount} / {unlockItems.length}
            </Box>
          )}
          <Button
            variant="contained"
            size="small"
            disabled={
              unlockItems.length === 0 ||
              isCheckingAll ||
              loadingItems.length > 0
            }
            onClick={checkAllMedia}
            startIcon={
              isCheckingAll ? (
                <CircularProgress size={14} color="inherit" />
              ) : (
                <RefreshRounded sx={{ fontSize: 15 }} />
              )
            }
          >
            {isCheckingAll
              ? t('tests.unlock.page.actions.testing')
              : t('tests.page.actions.testAll')}
          </Button>
        </Box>
      }
    >
      {unlockItems.length === 0 ? (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '50%',
          }}
        >
          <BaseEmpty textKey="tests.unlock.page.empty" />
        </Box>
      ) : (
        <Box
          className="glass-stagger"
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: '11px',
            '@container pane (max-width: 640px)': {
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            },
            '@container pane (max-width: 520px)': {
              gridTemplateColumns: '1fr',
            },
          }}
        >
          {unlockItems.map((item) => {
            const busy = loadingItems.includes(item.name)
            const badge = getStatusPillColors(item.status)
            return (
              <Box
                key={item.name}
                sx={{
                  bgcolor: 'var(--fc-card)',
                  borderRadius: '20px',
                  boxShadow: 'var(--fc-card-shadow)',
                  p: '13px 14px',
                  minWidth: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <Typography
                    noWrap
                    sx={{
                      fontSize: 13.5,
                      fontWeight: 700,
                      color: 'var(--fc-fg)',
                    }}
                  >
                    {item.name}
                  </Typography>
                  <Box
                    component="span"
                    sx={{
                      fontSize: 11,
                      fontWeight: 600,
                      px: '8px',
                      py: '2px',
                      borderRadius: '999px',
                      bgcolor: badge.bg,
                      color: badge.color,
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                  >
                    {busy
                      ? t('tests.unlock.page.actions.testing')
                      : t(STATUS_LABEL_KEYS[item.status] ?? item.status)}
                  </Box>
                </Box>

                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: 11.5,
                    color: 'var(--fc-sub)',
                  }}
                >
                  <span>Region</span>
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: 18,
                      px: '6px',
                      borderRadius: '6px',
                      bgcolor: 'var(--fc-block)',
                      color: 'var(--fc-sub)',
                      fontSize: 10,
                      fontWeight: 700,
                    }}
                  >
                    {item.region || '--'}
                  </Box>
                </Box>

                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    pt: '7px',
                    borderTop: '0.5px solid var(--fc-line)',
                    fontSize: 10.5,
                    color: 'var(--fc-sub)',
                  }}
                >
                  <Box
                    component="span"
                    data-numeric
                    sx={{
                      fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
                    }}
                  >
                    {item.check_time || '-- --'}
                  </Box>
                  <Box
                    component="button"
                    type="button"
                    disabled={busy || isCheckingAll}
                    onClick={() => void checkSingleMedia(item.name)}
                    sx={{
                      appearance: 'none',
                      border: 0,
                      bgcolor: 'var(--fc-block)',
                      color: 'var(--fc-fg)',
                      height: 24,
                      px: '9px',
                      borderRadius: '999px',
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'background-color 140ms ease-out',
                      '&:hover:not(:disabled)': {
                        bgcolor: 'var(--fc-block-hover)',
                      },
                      '&:disabled': { opacity: 0.45, cursor: 'not-allowed' },
                    }}
                  >
                    {t('tests.components.item.actions.test')}
                  </Box>
                </Box>
              </Box>
            )
          })}
        </Box>
      )}
    </BasePage>
  )
}

export default UnlockPage
