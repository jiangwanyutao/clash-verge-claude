import { Box, Button, ButtonGroup, IconButton } from '@mui/material'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import {
  BaseEmpty,
  BasePage,
  BaseSearchBox,
  VirtualList,
  type VirtualListHandle,
} from '@/components/base'
import LogItem from '@/components/log/log-item'
import {
  PlayCircleOutlineRounded,
  PauseCircleOutlineRounded,
  SwapVertRounded,
} from '@/components/shared/lucide-icons'
import { useClashLog } from '@/hooks/use-clash-log'
import { useLogData } from '@/hooks/use-log-data'
import { usePageSearch } from '@/hooks/use-page-search'
import { useVisibility } from '@/hooks/use-visibility'

const LOG_LEVELS: { value: LogFilter; key: string }[] = [
  { value: 'all', key: 'shared.filters.logLevels.all' },
  { value: 'info', key: 'shared.filters.logLevels.info' },
  { value: 'warn', key: 'shared.filters.logLevels.warn' },
  { value: 'err', key: 'shared.filters.logLevels.error' },
  { value: 'debug', key: 'shared.filters.logLevels.debug' },
]

const LogPage = () => {
  const { t } = useTranslation()
  const pageVisible = useVisibility()
  const [clashLog, setClashLog] = useClashLog()
  const enableLog = clashLog.enable
  const logState = clashLog.logFilter
  const logOrder = clashLog.logOrder ?? 'asc'
  const isDescending = logOrder === 'desc'

  const { searchState, match, onSearch } = usePageSearch('logs')
  const {
    response: { data: logData },
    refreshGetClashLog,
  } = useLogData({ enabled: pageVisible })

  const filterLogs = useMemo(() => {
    if (!logData || logData.length === 0) {
      return []
    }

    const hasSearch = searchState.text.length > 0
    if (!hasSearch && logState === 'all') return logData

    return logData.filter((data) => {
      if (logState !== 'all' && !data.type.includes(logState)) return false
      if (!hasSearch) return true

      const searchText =
        `${data.time || ''} ${data.type} ${data.payload}`.toLowerCase()
      return match(searchText)
    })
  }, [logData, logState, match, searchState.text])

  const scrollRef = useRef({ isNearBottom: true })
  const virtuosoRef = useRef<VirtualListHandle>(null)

  const handleScroll = useCallback((event: Event) => {
    const element = event.currentTarget as HTMLDivElement
    scrollRef.current.isNearBottom =
      element.scrollHeight - element.scrollTop - element.clientHeight <= 20
  }, [])

  useEffect(() => {
    if (!isDescending && scrollRef.current.isNearBottom) {
      virtuosoRef.current?.scrollToIndex(filterLogs.length - 1, {
        behavior: 'smooth',
      })
    }
  }, [isDescending, filterLogs.length])

  const handleLogLevelChange = (newLevel: LogFilter) => {
    setClashLog((pre) => ({ ...pre!, logFilter: newLevel }))
  }

  const handleToggleLog = async () => {
    setClashLog((pre) => ({ ...pre!, enable: !enableLog }))
  }

  const handleToggleOrder = () => {
    setClashLog((pre) => ({
      ...pre!,
      logOrder: pre!.logOrder === 'desc' ? 'asc' : 'desc',
    }))
  }

  return (
    <Box
      sx={{
        height: '100%',
        '& .base-container, & .base-container > section': {
          backgroundColor: 'transparent !important',
        },
      }}
    >
      <BasePage
        full
        title={t('logs.page.title')}
        contentStyle={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'auto',
        }}
        header={
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              flexWrap: 'wrap',
            }}
          >
            <ButtonGroup size="small">
              {LOG_LEVELS.map(({ value, key }) => (
                <Button
                  key={value}
                  variant={logState === value ? 'contained' : 'outlined'}
                  onClick={() => handleLogLevelChange(value)}
                >
                  {t(key)}
                </Button>
              ))}
            </ButtonGroup>
            <Button
              size="small"
              variant="outlined"
              onClick={handleToggleLog}
              startIcon={
                enableLog ? (
                  <PauseCircleOutlineRounded />
                ) : (
                  <PlayCircleOutlineRounded />
                )
              }
            >
              {t(enableLog ? 'shared.actions.pause' : 'shared.actions.resume')}
            </Button>
            <IconButton
              title={t(
                isDescending
                  ? 'logs.actions.showAscending'
                  : 'logs.actions.showDescending',
              )}
              aria-label={t(
                isDescending
                  ? 'logs.actions.showAscending'
                  : 'logs.actions.showDescending',
              )}
              size="small"
              color="inherit"
              onClick={handleToggleOrder}
            >
              <SwapVertRounded
                sx={{
                  transform: isDescending ? 'scaleY(-1)' : 'none',
                  transition: 'transform 0.2s ease',
                }}
              />
            </IconButton>

            <Button
              size="small"
              variant="contained"
              onClick={() => {
                refreshGetClashLog(true)
              }}
            >
              {t('shared.actions.clear')}
            </Button>
          </Box>
        }
      >
        <Box
          sx={{
            pt: 1,
            mb: 0.5,
            mx: '10px',
            display: 'flex',
            alignItems: 'center',
            gap: 2,
          }}
        >
          <BaseSearchBox
            defaultValue={searchState.text}
            {...searchState}
            onSearch={onSearch}
          />
        </Box>

        {filterLogs.length > 0 ? (
          <VirtualList
            ref={virtuosoRef}
            count={filterLogs.length}
            estimateSize={50}
            renderItem={(i) => (
              <LogItem
                value={filterLogs[isDescending ? filterLogs.length - 1 - i : i]}
                searchState={searchState}
              />
            )}
            onScroll={handleScroll}
            style={{
              flex: 1,
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-edge)',
              borderRadius: 'var(--glass-radius-card)',
            }}
          />
        ) : (
          <BaseEmpty />
        )}
      </BasePage>
    </Box>
  )
}

export default LogPage
