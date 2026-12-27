import { Box, Button, Tooltip, Typography } from '@mui/material'
import { useLockFn } from 'ahooks'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  BaseDialog,
  BaseEmpty,
  BaseLoading,
  BasePage,
  TooltipIcon,
} from '@/components/base'
import { ProviderButton } from '@/components/proxy/provider-button'
import {
  parseChainConfigItems,
  type ProxyChainItem,
} from '@/components/proxy/proxy-chain-model'
import { ProxyGroups } from '@/components/proxy/proxy-groups'
import {
  LanOutlined,
  LanRounded,
  WarningRounded,
} from '@/components/shared/lucide-icons'
import { useClashModeController } from '@/hooks/use-clash-mode-controller'
import {
  getRuntimeProxyChainConfig,
  updateProxyChainConfigInRuntime,
} from '@/services/cmds'
import { mutate } from '@/services/mutate'
import { showNotice } from '@/services/notice-service'
import { debugLog } from '@/utils/debug'

const ProxyPage = () => {
  const { t } = useTranslation()

  // 从 localStorage 恢复链式代理按钮状态
  const [isChainMode, setIsChainMode] = useState(() => {
    try {
      const saved = localStorage.getItem('proxy-chain-mode-enabled')
      return saved === 'true'
    } catch {
      return false
    }
  })
  const [chainConfirmOpen, setChainConfirmOpen] = useState(false)

  const [chainConfigItems, setChainConfigItems] = useState<
    ProxyChainItem[] | null
  >(null)

  const { currentMode, isPending } = useClashModeController()
  const chainWarning = t('proxies.page.chain.warning')

  const applyChainMode = (enabled: boolean) => {
    setIsChainMode(enabled)
    if (!enabled) setChainConfigItems(null)
    localStorage.setItem('proxy-chain-mode-enabled', enabled.toString())
  }

  const onExitChainMode = useLockFn(async () => {
    // 退出链式代理模式时，清除链式代理配置
    try {
      debugLog('Exiting chain mode, clearing chain configuration')
      const result = await mutate(() => updateProxyChainConfigInRuntime(null), {
        id: 'update-proxy-chain-runtime',
        errorNotice: false,
      })
      if (!result.ok) return
      debugLog('Chain configuration cleared successfully')
    } catch (error) {
      console.error('Failed to clear chain configuration:', error)
      showNotice.error(error)
      return
    }
    applyChainMode(false)
  })

  const onToggleChainMode = () => {
    if (isChainMode) onExitChainMode().catch(() => {})
    else setChainConfirmOpen(true)
  }

  // 当开启链式代理模式时，获取配置数据
  useEffect(() => {
    if (!isChainMode) return

    let cancelled = false

    const fetchChainConfig = async () => {
      try {
        const exitNode = localStorage.getItem('proxy-chain-exit-node')

        if (!exitNode) {
          console.error('No proxy chain exit node found in localStorage')
          if (!cancelled) {
            setChainConfigItems([])
          }
          return
        }

        const configData = await getRuntimeProxyChainConfig(exitNode)
        if (!cancelled) {
          setChainConfigItems(
            configData ? parseChainConfigItems(configData) : [],
          )
        }
      } catch (error) {
        console.error('Failed to get runtime proxy chain config:', error)
        if (!cancelled) {
          setChainConfigItems([])
        }
      }
    }

    fetchChainConfig().catch(() => {})

    return () => {
      cancelled = true
    }
  }, [isChainMode])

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
        contentStyle={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
        }}
        title={
          isChainMode ? (
            <Box
              component="span"
              data-tauri-drag-region="true"
              sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}
            >
              {t('proxies.page.title.chainMode')}
              <TooltipIcon
                title={chainWarning}
                icon={WarningRounded}
                color="warning"
                sx={{ p: 0.25 }}
              />
            </Box>
          ) : (
            t('proxies.page.title.default')
          )
        }
        header={
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <ProviderButton />

            <Tooltip title={t('home.components.clashMode.ruleOnly')} arrow>
              <Box
                component="span"
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  height: 28,
                  px: '10px',
                  borderRadius: '999px',
                  bgcolor: 'var(--fc-card)',
                  boxShadow: 'var(--fc-card-shadow)',
                  color: 'var(--fc-sub)',
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: 'help',
                  whiteSpace: 'nowrap',
                }}
              >
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="11" width="18" height="11" rx="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                {t(`proxies.page.modes.${currentMode || 'rule'}`)}
              </Box>
            </Tooltip>

            <Button
              size="small"
              variant={isChainMode ? 'contained' : 'outlined'}
              onClick={onToggleChainMode}
              startIcon={
                isChainMode ? (
                  <LanRounded fontSize="small" />
                ) : (
                  <LanOutlined fontSize="small" />
                )
              }
            >
              {t('proxies.page.actions.toggleChain')}
            </Button>
          </Box>
        }
      >
        <Box sx={{ flex: 1, minHeight: 0 }}>
          {currentMode ? (
            <ProxyGroups
              mode={currentMode}
              isChainMode={isChainMode}
              chainConfigItems={chainConfigItems}
              onExitChainMode={onExitChainMode}
            />
          ) : isPending ? (
            <BaseLoading />
          ) : (
            <BaseEmpty textKey="home.components.clashMode.errors.communication" />
          )}
        </Box>
        <BaseDialog
          open={chainConfirmOpen}
          title={t('proxies.page.actions.toggleChain')}
          okBtn={t('proxies.page.chain.confirmEnable')}
          cancelBtn={t('proxies.page.chain.keepDisabled')}
          contentSx={{ width: { xs: 320, sm: 420 } }}
          onCancel={() => setChainConfirmOpen(false)}
          onClose={() => setChainConfirmOpen(false)}
          onOk={() => {
            setChainConfirmOpen(false)
            applyChainMode(true)
          }}
        >
          <Typography variant="body2">{chainWarning}</Typography>
        </BaseDialog>
      </BasePage>
    </Box>
  )
}

export default ProxyPage
