import { Box, IconButton, Tooltip } from '@mui/material'
import { useLockFn } from 'ahooks'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import {
  ChevronRight,
  RestartAltRounded,
} from '@/components/shared/lucide-icons'
import { useClash } from '@/hooks/use-clash'
import { useDisplayedMixedPort } from '@/hooks/use-displayed-mixed-port'
import { useServiceInstaller } from '@/hooks/use-service-installer'
import { useSystemState } from '@/hooks/use-system-state'
import {
  readLastCheckTime,
  updateLastCheckTime,
  useUpdate,
} from '@/hooks/use-update'
import { useVerge } from '@/hooks/use-verge'
import {
  useClashConfigData,
  useRulesData,
  useSystemData,
} from '@/providers/app-data-context'
import { getSystemInfo, restartCore } from '@/services/cmds'
import { mutate } from '@/services/mutate'
import { showNotice } from '@/services/notice-service'
import { useQuery } from '@/services/query-client'
import { version as appVersion } from '@root/package.json'

const getOsInfo = async () => {
  const info = await getSystemInfo()
  const sysName = info.system_name
  let sysVersion = info.system_version
  if (sysName && sysVersion.toLowerCase().startsWith(sysName.toLowerCase())) {
    sysVersion = sysVersion.substring(sysName.length).trim()
  }
  return `${sysName} ${sysVersion}`
}

interface CoreSystemCardProps {
  showCore?: boolean
  showSystem?: boolean
}

/**
 * Merged Core & System 2-Tab Bento Card (DESIGN.md 5.1 Row 3 Col 3).
 * Preserves 100% of ClashInfoCard + SystemInfoCard actions and data bindings.
 */
export const CoreSystemCard = ({
  showCore = true,
  showSystem = true,
}: CoreSystemCardProps) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [tab, setTab] = useState<'core' | 'sys'>(showCore ? 'core' : 'sys')

  const { version: clashVersion } = useClash()
  const { clashConfig } = useClashConfigData()
  const displayedMixedPort = useDisplayedMixedPort()
  const { rules } = useRulesData()
  const { systemProxyAddress } = useSystemData()
  const [restarting, setRestarting] = useState(false)

  const { verge, patchVerge } = useVerge()
  const { runningMode, isAdminMode, isSidecarMode, mutateSystemState } =
    useSystemState()
  const { installServiceAndRestartCore } = useServiceInstaller()
  const { checkUpdate: triggerCheckUpdate } = useUpdate(true)
  const [checkingUpdate, setCheckingUpdate] = useState(false)

  const { data: osInfo = '' } = useQuery({
    queryKey: ['getSystemInfo'],
    queryFn: getOsInfo,
  })

  useEffect(() => {
    if (!verge?.auto_check_update) return
    if (readLastCheckTime() !== null) return

    updateLastCheckTime()
    const timeoutId = window.setTimeout(() => {
      triggerCheckUpdate().catch(console.error)
    }, 5000)
    return () => window.clearTimeout(timeoutId)
  }, [verge?.auto_check_update, triggerCheckUpdate])

  const activeTab = !showCore ? 'sys' : !showSystem ? 'core' : tab

  const onRestart = useLockFn(async () => {
    setRestarting(true)
    try {
      await mutate(() => restartCore(), {
        id: 'restart-core',
        successNotice: t(
          'settings.feedback.notifications.clash.restartSuccess',
        ),
      })
    } catch {
      // handled by mutate funnel
    } finally {
      setRestarting(false)
    }
  })

  const toggleAutoLaunch = useCallback(async () => {
    if (!verge) return
    try {
      await patchVerge({ enable_auto_launch: !verge.enable_auto_launch })
    } catch (err) {
      showNotice.error(err)
    }
  }, [verge, patchVerge])

  const handleRunningModeClick = useCallback(async () => {
    if (isSidecarMode) {
      await installServiceAndRestartCore()
      await mutateSystemState()
    }
  }, [isSidecarMode, installServiceAndRestartCore, mutateSystemState])

  const onCheckUpdate = useLockFn(async () => {
    setCheckingUpdate(true)
    try {
      const result = await triggerCheckUpdate()
      const info = result.data
      if (!info?.available) {
        showNotice.success(
          'settings.components.verge.advanced.notifications.latestVersion',
        )
      } else {
        showNotice.info('shared.feedback.notifications.updateAvailable', 2000)
        navigate('/settings')
      }
    } catch (err) {
      console.warn('update check failed:', err)
      showNotice.warning(err)
    } finally {
      setCheckingUpdate(false)
    }
  })

  const autoLaunchEnabled = Boolean(verge?.enable_auto_launch)

  const modeLabel =
    runningMode === 'NotRunning'
      ? t('home.components.systemInfo.badges.notRunning')
      : isAdminMode && !isSidecarMode
        ? t('home.components.systemInfo.badges.adminServiceMode')
        : isAdminMode
          ? t('home.components.systemInfo.badges.adminMode')
          : isSidecarMode
            ? t('home.components.systemInfo.badges.sidecarMode')
            : t('home.components.systemInfo.badges.serviceMode')

  const kvRowSx = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    fontSize: 12,
    py: '6px',
    borderBottom: '0.5px solid var(--fc-line)',
    '&:last-of-type': { borderBottom: 0 },
  }

  return (
    <Box
      sx={{
        bgcolor: 'var(--fc-card)',
        borderRadius: '22px',
        boxShadow: 'var(--fc-card-shadow)',
        p: '14px 16px',
        minWidth: 0,
        height: '100%',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        '@container pane (max-width: 520px)': {
          borderRadius: '20px',
          p: '12px',
        },
      }}
    >
      {/* Header: Mini Segmented Switch + Restart Core + Settings */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        <Box
          role="tablist"
          sx={{
            display: 'inline-flex',
            gap: '2px',
            p: '2px',
            borderRadius: '999px',
            bgcolor: 'var(--fc-block)',
          }}
        >
          {showCore && (
            <Box
              component="button"
              type="button"
              role="tab"
              aria-selected={activeTab === 'core'}
              onClick={() => setTab('core')}
              sx={{
                appearance: 'none',
                border: 0,
                px: '9px',
                py: '2.5px',
                borderRadius: '999px',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
                bgcolor:
                  activeTab === 'core' ? 'var(--fc-card)' : 'transparent',
                color: activeTab === 'core' ? 'var(--fc-fg)' : 'var(--fc-sub)',
                boxShadow:
                  activeTab === 'core'
                    ? '0 1px 2px rgba(15, 23, 42, 0.08)'
                    : 'none',
                transition:
                  'background-color 140ms ease-out, color 140ms ease-out',
              }}
            >
              {t('home.components.clashInfo.title')}
            </Box>
          )}
          {showSystem && (
            <Box
              component="button"
              type="button"
              role="tab"
              aria-selected={activeTab === 'sys'}
              onClick={() => setTab('sys')}
              sx={{
                appearance: 'none',
                border: 0,
                px: '9px',
                py: '2.5px',
                borderRadius: '999px',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
                bgcolor: activeTab === 'sys' ? 'var(--fc-card)' : 'transparent',
                color: activeTab === 'sys' ? 'var(--fc-fg)' : 'var(--fc-sub)',
                boxShadow:
                  activeTab === 'sys'
                    ? '0 1px 2px rgba(15, 23, 42, 0.08)'
                    : 'none',
                transition:
                  'background-color 140ms ease-out, color 140ms ease-out',
              }}
            >
              {t('home.components.systemInfo.title')}
            </Box>
          )}
        </Box>

        <Box sx={{ display: 'flex', gap: '2px' }}>
          <Tooltip title={t('shared.actions.restart')}>
            <span>
              <IconButton
                size="small"
                disabled={restarting}
                onClick={onRestart}
                sx={{ width: 22, height: 22, color: 'var(--fc-sub)' }}
              >
                <RestartAltRounded sx={{ fontSize: 13.5 }} />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={t('home.components.systemInfo.actions.settings')}>
            <IconButton
              size="small"
              onClick={() => navigate('/settings')}
              sx={{ width: 22, height: 22, color: 'var(--fc-sub)' }}
            >
              <ChevronRight sx={{ fontSize: 14 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {activeTab === 'core' ? (
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <Box sx={kvRowSx}>
            <Box
              component="span"
              sx={{ color: 'var(--fc-sub)', flexShrink: 0 }}
            >
              {t('home.components.clashInfo.fields.coreVersion')}
            </Box>
            <Box
              component="span"
              sx={{
                fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
                fontWeight: 600,
                color: 'var(--fc-fg)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {clashConfig ? clashVersion || '-' : '-'}
            </Box>
          </Box>

          <Box sx={kvRowSx}>
            <Box
              component="span"
              sx={{ color: 'var(--fc-sub)', flexShrink: 0 }}
            >
              {t('home.components.clashInfo.fields.systemProxyAddress')}
            </Box>
            <Box
              component="span"
              data-numeric
              sx={{
                fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
                fontWeight: 600,
                color: 'var(--fc-fg)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {systemProxyAddress || '-'}
            </Box>
          </Box>

          <Box sx={kvRowSx}>
            <Box
              component="span"
              sx={{ color: 'var(--fc-sub)', flexShrink: 0 }}
            >
              {t('home.components.clashInfo.fields.mixedPort')}
            </Box>
            <Box
              component="span"
              data-numeric
              sx={{
                fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
                fontWeight: 600,
                color: 'var(--fc-fg)',
              }}
            >
              {displayedMixedPort || '-'}
            </Box>
          </Box>

          <Box sx={kvRowSx}>
            <Box
              component="span"
              sx={{ color: 'var(--fc-sub)', flexShrink: 0 }}
            >
              {t('home.components.clashInfo.fields.rulesCount')}
            </Box>
            <Box
              component="span"
              data-numeric
              sx={{ fontWeight: 600, color: 'var(--fc-fg)' }}
            >
              {rules.length.toLocaleString()}
            </Box>
          </Box>
        </Box>
      ) : (
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <Box sx={kvRowSx}>
            <Box
              component="span"
              sx={{ color: 'var(--fc-sub)', flexShrink: 0 }}
            >
              {t('home.components.systemInfo.fields.osInfo')}
            </Box>
            <Box
              component="span"
              title={osInfo}
              sx={{
                fontWeight: 600,
                color: 'var(--fc-fg)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {osInfo || '-'}
            </Box>
          </Box>

          <Box sx={kvRowSx}>
            <Box
              component="span"
              sx={{ color: 'var(--fc-sub)', flexShrink: 0 }}
            >
              {t('home.components.systemInfo.fields.autoLaunch')}
            </Box>
            <Box
              component="button"
              type="button"
              aria-pressed={autoLaunchEnabled}
              onClick={() => void toggleAutoLaunch()}
              sx={{
                appearance: 'none',
                border: 0,
                bgcolor: autoLaunchEnabled
                  ? 'var(--fc-ok-soft)'
                  : 'var(--fc-block)',
                color: autoLaunchEnabled ? 'var(--fc-ok)' : 'var(--fc-fg)',
                px: '8px',
                py: '2px',
                borderRadius: '999px',
                fontSize: 10.5,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {autoLaunchEnabled
                ? t('shared.statuses.enabled')
                : t('shared.statuses.disabled')}
            </Box>
          </Box>

          <Box sx={kvRowSx}>
            <Box
              component="span"
              sx={{ color: 'var(--fc-sub)', flexShrink: 0 }}
            >
              {t('home.components.systemInfo.fields.runningMode')}
            </Box>
            <Box
              component="span"
              onClick={
                isSidecarMode ? () => void handleRunningModeClick() : undefined
              }
              sx={{
                px: '8px',
                py: '1.5px',
                borderRadius: '999px',
                fontSize: 10.5,
                fontWeight: 600,
                bgcolor:
                  runningMode === 'NotRunning'
                    ? 'var(--fc-block)'
                    : 'var(--fc-ok-soft)',
                color:
                  runningMode === 'NotRunning'
                    ? 'var(--fc-sub)'
                    : 'var(--fc-ok)',
                cursor: isSidecarMode ? 'pointer' : 'default',
              }}
            >
              {modeLabel}
            </Box>
          </Box>

          <Box sx={kvRowSx}>
            <Box
              component="span"
              sx={{ color: 'var(--fc-sub)', flexShrink: 0 }}
            >
              {t('home.components.systemInfo.fields.vergeVersion')}
            </Box>
            <Box
              component="button"
              type="button"
              disabled={checkingUpdate}
              onClick={onCheckUpdate}
              sx={{
                appearance: 'none',
                border: 0,
                bgcolor: 'var(--fc-block)',
                color: 'var(--fc-fg)',
                px: '8px',
                py: '2px',
                borderRadius: '999px',
                fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
                fontSize: 10.5,
                fontWeight: 600,
                cursor: 'pointer',
                '&:hover': { bgcolor: 'var(--fc-block-hover)' },
              }}
            >
              {checkingUpdate ? '...' : `v${appVersion}`}
            </Box>
          </Box>
        </Box>
      )}
    </Box>
  )
}
