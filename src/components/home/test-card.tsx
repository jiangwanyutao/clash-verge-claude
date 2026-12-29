import {
  DragDropProvider,
  PointerSensor,
  type DragEndEvent,
} from '@dnd-kit/react'
import { isSortable } from '@dnd-kit/react/sortable'
import { Box, IconButton, Tooltip } from '@mui/material'
import { nanoid } from 'nanoid'
import { useEffect, useRef, useMemo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import apple from '@/assets/image/test/apple.svg?raw'
import github from '@/assets/image/test/github.svg?raw'
import google from '@/assets/image/test/google.svg?raw'
import youtube from '@/assets/image/test/youtube.svg?raw'
import { SortableItem } from '@/components/base'
import { Add, RefreshRounded } from '@/components/shared/lucide-icons'
import { TestItem } from '@/components/test/test-item'
import { TestViewer, type TestViewerRef } from '@/components/test/test-viewer'
import { useVerge } from '@/hooks/use-verge'
import { emitTestAll } from '@/services/bus'

const TEST_LIST_SENSORS = [PointerSensor]

const DEFAULT_TEST_LIST = [
  {
    uid: nanoid(),
    name: 'Apple',
    url: 'https://www.apple.com',
    icon: apple,
  },
  {
    uid: nanoid(),
    name: 'GitHub',
    url: 'https://www.github.com',
    icon: github,
  },
  {
    uid: nanoid(),
    name: 'Google',
    url: 'https://www.google.com',
    icon: google,
  },
  {
    uid: nanoid(),
    name: 'YouTube',
    url: 'https://www.youtube.com',
    icon: youtube,
  },
]

export const TestCard = () => {
  const { t } = useTranslation()
  const { verge, mutateVerge, patchVerge } = useVerge()
  const viewerRef = useRef<TestViewerRef>(null)

  const testList = useMemo(() => {
    return verge?.test_list ?? DEFAULT_TEST_LIST
  }, [verge?.test_list])

  const onTestListItemChange = useCallback(
    (uid: string, patch?: Partial<IVergeTestItem>) => {
      if (!patch) {
        mutateVerge()
        return
      }

      const newList = testList.map((x) =>
        x.uid === uid ? { ...x, ...patch } : x,
      )

      mutateVerge((prev) => ({ ...prev, test_list: newList }))
    },
    [testList, mutateVerge],
  )

  const onDeleteTestListItem = useCallback(
    (uid: string) => {
      const newList = testList.filter((x) => x.uid !== uid)
      patchVerge({ test_list: newList })
      mutateVerge((prev) => ({ ...prev, test_list: newList }))
    },
    [testList, patchVerge, mutateVerge],
  )

  const onDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { operation, canceled } = event
      const { source, target } = operation

      if (canceled || !target || !isSortable(source)) return

      const { index: newIndex, initialIndex: oldIndex } = source.sortable
      if (
        oldIndex < 0 ||
        newIndex < 0 ||
        oldIndex >= testList.length ||
        newIndex >= testList.length ||
        oldIndex === newIndex
      ) {
        return
      }

      const activeId = testList[oldIndex].uid
      const overId = testList[newIndex].uid
      if (activeId == null || overId == null || activeId === overId) return

      const newList = [...testList]
      const [removed] = newList.splice(oldIndex, 1)
      newList.splice(newIndex, 0, removed)

      mutateVerge((prev) => ({ ...prev, test_list: newList }))
      const patchFn = () => {
        try {
          patchVerge({ test_list: newList })
        } catch {}
      }
      if (window.requestIdleCallback) {
        window.requestIdleCallback(patchFn)
      } else {
        setTimeout(patchFn, 0)
      }
    },
    [testList, mutateVerge, patchVerge],
  )

  useEffect(() => {
    if (verge && !verge.test_list) {
      patchVerge({ test_list: DEFAULT_TEST_LIST })
    }
  }, [verge, patchVerge])

  const handleTestAll = useCallback(() => {
    emitTestAll()
  }, [])

  const handleCreateTest = useCallback(() => {
    viewerRef.current?.create()
  }, [])

  return (
    <Box
      sx={{
        bgcolor: 'var(--fc-card)',
        borderRadius: '22px',
        boxShadow: 'var(--fc-card-shadow)',
        p: '14px 14px',
        minWidth: 0,
        height: '100%',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        gap: '9px',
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
            <circle cx="12" cy="12" r="9" />
            <path d="M3.6 9h16.8M3.6 15h16.8M12 3a14.5 14.5 0 0 0 0 18" />
          </svg>
          {t('home.components.tests.title')}
        </Box>
        <Box sx={{ display: 'flex', gap: '2px' }}>
          <Tooltip title={t('tests.page.actions.testAll')} arrow>
            <IconButton
              size="small"
              onClick={handleTestAll}
              sx={{ width: 22, height: 22, color: 'var(--fc-sub)' }}
            >
              <RefreshRounded sx={{ fontSize: 13.5 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title={t('tests.modals.test.title.create')} arrow>
            <IconButton
              size="small"
              onClick={handleCreateTest}
              sx={{ width: 22, height: 22, color: 'var(--fc-sub)' }}
            >
              <Add sx={{ fontSize: 14 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      <Box
        data-test-card-scroll
        sx={{
          flex: 1,
          minHeight: 0,
          minWidth: 0,
          overflowY: 'auto',
          overflowX: 'hidden',
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': { display: 'none' },
        }}
      >
        <DragDropProvider sensors={TEST_LIST_SENSORS} onDragEnd={onDragEnd}>
          <Box
            sx={{
              width: '100%',
              minWidth: 0,
              height: '100%',
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gridAutoRows: 'minmax(80px, 1fr)',
              gap: '9px',
            }}
          >
            {testList.map((item, index) => (
              <SortableItem
                key={item.uid}
                id={item.uid!}
                index={index}
                style={{ minWidth: 0, width: '100%', height: '100%' }}
              >
                <TestItem
                  itemData={item}
                  onEdit={() => viewerRef.current?.edit(item)}
                  onDelete={onDeleteTestListItem}
                />
              </SortableItem>
            ))}
          </Box>
        </DragDropProvider>
      </Box>

      <TestViewer ref={viewerRef} onChange={onTestListItemChange} />
    </Box>
  )
}
