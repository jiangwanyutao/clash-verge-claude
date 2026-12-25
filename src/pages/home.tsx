import {
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  FormGroup,
  IconButton,
  Skeleton,
  Tooltip,
} from '@mui/material'
import { useLockFn } from 'ahooks'
import { Suspense, lazy, useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { BasePage } from '@/components/base'
import { ClashModeCard } from '@/components/home/clash-mode-card'
import { CurrentProxyCard } from '@/components/home/current-proxy-card'
import { DedicatedRoutingCard } from '@/components/home/dedicated-routing-card'
import { EnhancedCard } from '@/components/home/enhanced-card'
import { EnhancedTrafficStats } from '@/components/home/enhanced-traffic-stats'
import { HomeProfileCard } from '@/components/home/home-profile-card'
import { ProxyTunCard } from '@/components/home/proxy-tun-card'
import {
  DnsOutlined,
  HelpOutlineRounded,
  HistoryEduOutlined,
  RouterOutlined,
  SettingsOutlined,
  SpeedOutlined,
} from '@/components/shared/lucide-icons'
import { useProfiles } from '@/hooks/use-profiles'
import { useVerge } from '@/hooks/use-verge'
import { entry_lightweight_mode } from '@/services/cmds'
import { mutate } from '@/services/mutate'
import { showNotice } from '@/services/notice-service'
import { CLAUDE_ROUTE_README } from '@/utils/claude-route-links'
import { openExternalUrl } from '@/utils/open-external-url'

const preloadTestCard = () =>
  import('@/components/home/test-card').then((module) => ({
    default: module.TestCard,
  }))
const preloadIpInfoCard = () =>
  import('@/components/home/ip-info-card').then((module) => ({
    default: module.IpInfoCard,
  }))
const preloadClashInfoCard = () =>
  import('@/components/home/clash-info-card').then((module) => ({
    default: module.ClashInfoCard,
  }))
const preloadSystemInfoCard = () =>
  import('@/components/home/system-info-card').then((module) => ({
    default: module.SystemInfoCard,
  }))

const LazyTestCard = lazy(preloadTestCard)
const LazyIpInfoCard = lazy(preloadIpInfoCard)
const LazyClashInfoCard = lazy(preloadClashInfoCard)
const LazySystemInfoCard = lazy(preloadSystemInfoCard)

// Used by bootstrap to initiate optional card imports without blocking render.
// eslint-disable-next-line react-refresh/only-export-components
export const preloadHomePageCards = () =>
  Promise.all([
    preloadTestCard().catch(() => {}),
    preloadIpInfoCard().catch(() => {}),
    preloadClashInfoCard().catch(() => {}),
    preloadSystemInfoCard().catch(() => {}),
  ])

// 定义首页卡片设置接口
interface HomeCardsSettings {
  profile: boolean
  proxy: boolean
  network: boolean
  mode: boolean
  traffic: boolean
  info: boolean
  clashinfo: boolean
  systeminfo: boolean
  test: boolean
  ip: boolean
  [key: string]: boolean
}

const HOME_GRID = 'home-grid'

const DEFAULT_HOME_CARDS: HomeCardsSettings = {
  info: false,
  profile: true,
  proxy: true,
  network: true,
  mode: true,
  traffic: true,
  clashinfo: true,
  systeminfo: true,
  test: true,
  ip: true,
  dedicatedRouting: true,
}

const serializeCardFlags = (cards: HomeCardsSettings) =>
  Object.keys(cards)
    .sort()
    .map((key) => `${key}:${cards[key] ? 1 : 0}`)
    .join('|')

// 首页设置对话框组件接口
interface HomeSettingsDialogProps {
  onClose: () => void
  homeCards: HomeCardsSettings
}

// 首页设置对话框组件
const HomeSettingsDialog = ({
  onClose,
  homeCards,
}: HomeSettingsDialogProps) => {
  const { t } = useTranslation()
  const [cards, setCards] = useState<HomeCardsSettings>(homeCards)
  const { patchVerge } = useVerge()

  const handleToggle = (key: string) => {
    setCards((prev: HomeCardsSettings) => ({
      ...prev,
      [key]: !prev[key],
    }))
  }

  const handleSave = async () => {
    await patchVerge({ home_cards: cards })
    onClose()
  }

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{t('home.page.settings.title')}</DialogTitle>
      <DialogContent>
        <FormGroup>
          <FormControlLabel
            control={
              <Checkbox
                checked={cards.dedicatedRouting ?? true}
                onChange={() => handleToggle('dedicatedRouting')}
              />
            }
            label="专用分流状态"
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={cards.profile || false}
                onChange={() => handleToggle('profile')}
              />
            }
            label={t('home.page.settings.cards.profile')}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={cards.proxy || false}
                onChange={() => handleToggle('proxy')}
              />
            }
            label={t('home.page.settings.cards.currentProxy')}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={cards.network || false}
                onChange={() => handleToggle('network')}
              />
            }
            label={t('home.page.settings.cards.network')}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={cards.mode || false}
                onChange={() => handleToggle('mode')}
              />
            }
            label={t('home.page.settings.cards.proxyMode')}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={cards.traffic || false}
                onChange={() => handleToggle('traffic')}
              />
            }
            label={t('home.page.settings.cards.traffic')}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={cards.test || false}
                onChange={() => handleToggle('test')}
              />
            }
            label={t('home.page.settings.cards.tests')}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={cards.ip || false}
                onChange={() => handleToggle('ip')}
              />
            }
            label={t('home.page.settings.cards.ip')}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={cards.clashinfo || false}
                onChange={() => handleToggle('clashinfo')}
              />
            }
            label={t('home.page.settings.cards.clashInfo')}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={cards.systeminfo || false}
                onChange={() => handleToggle('systeminfo')}
              />
            }
            label={t('home.page.settings.cards.systemInfo')}
          />
        </FormGroup>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('shared.actions.cancel')}</Button>
        <Button onClick={handleSave} color="primary">
          {t('shared.actions.save')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const HomePage = () => {
  const { t } = useTranslation()
  const { verge } = useVerge()
  const { current, mutateProfiles } = useProfiles()

  // 设置弹窗的状态
  const [settingsOpen, setSettingsOpen] = useState(false)

  // 卡片显示状态
  const homeCards = useMemo(
    () => ({
      ...DEFAULT_HOME_CARDS,
      ...(verge?.home_cards as HomeCardsSettings | undefined),
    }),
    [verge?.home_cards],
  )

  // 文档链接函数
  const toGithubDoc = useLockFn(() =>
    openExternalUrl(CLAUDE_ROUTE_README).catch(showNotice.error),
  )

  // 新增：打开设置弹窗
  const openSettings = useCallback(() => {
    setSettingsOpen(true)
  }, [])

  const renderCard = useCallback(
    (
      cardKey: string,
      component: React.ReactNode,
      size: number = 6,
      spanBelowWide?: 6 | 12,
    ) => {
      if (!homeCards[cardKey]) return null

      // 按内容区宽度而非窗口宽度分列，侧栏展开时窗口断点会误判可用空间
      // spanBelowWide：内容区不到 1100px 时改用这个列数，节点卡片借此在小窗口独占一行
      return (
        <Box
          key={cardKey}
          sx={{
            gridColumn: 'span 12',
            minWidth: 0,
            ...(spanBelowWide
              ? {
                  [`@container ${HOME_GRID} (min-width: 540px)`]: {
                    gridColumn: `span ${spanBelowWide}`,
                  },
                  [`@container ${HOME_GRID} (min-width: 1100px)`]: {
                    gridColumn: `span ${size}`,
                  },
                }
              : {
                  [`@container ${HOME_GRID} (min-width: 540px)`]: {
                    gridColumn: `span ${size >= 8 ? 12 : 6}`,
                  },
                  [`@container ${HOME_GRID} (min-width: 620px)`]: {
                    gridColumn: `span ${size}`,
                  },
                }),
          }}
        >
          {component}
        </Box>
      )
    },
    [homeCards],
  )

  const criticalCards = useMemo(
    () => [
      renderCard('proxy', <CurrentProxyCard />, 4, 12),
      renderCard('mode', <ClashModeEnhancedCard />, 4, 6),
      renderCard('network', <NetworkSettingsCard />, 4, 6),
    ],
    [renderCard],
  )

  const nonCriticalCards = useMemo(
    () => [
      renderCard(
        'traffic',
        <EnhancedCard
          title={t('home.page.cards.trafficStats')}
          icon={<SpeedOutlined />}
          iconColor="secondary"
        >
          <EnhancedTrafficStats />
        </EnhancedCard>,
        8,
      ),
      renderCard('dedicatedRouting', <DedicatedRoutingCard />, 4),
      renderCard(
        'profile',
        <HomeProfileCard current={current} onProfileUpdated={mutateProfiles} />,
        4,
      ),
      renderCard(
        'ip',
        <Suspense fallback={<Skeleton variant="rectangular" height={200} />}>
          <LazyIpInfoCard />
        </Suspense>,
        4,
      ),
      renderCard(
        'systeminfo',
        <Suspense fallback={<Skeleton variant="rectangular" height={200} />}>
          <LazySystemInfoCard />
        </Suspense>,
        4,
      ),
      renderCard(
        'test',
        <Suspense fallback={<Skeleton variant="rectangular" height={200} />}>
          <LazyTestCard />
        </Suspense>,
      ),
      renderCard(
        'clashinfo',
        <Suspense fallback={<Skeleton variant="rectangular" height={200} />}>
          <LazyClashInfoCard />
        </Suspense>,
      ),
    ],
    [t, current, mutateProfiles, renderCard],
  )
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
        title={t('home.page.title')}
        contentStyle={{ padding: 2 }}
        header={
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Tooltip title={t('home.page.tooltips.lightweightMode')} arrow>
              <IconButton
                onClick={async () =>
                  await mutate(() => entry_lightweight_mode(), {
                    id: 'entry-lightweight-mode',
                    errorNotice: false,
                  })
                }
                size="small"
                color="inherit"
              >
                <HistoryEduOutlined />
              </IconButton>
            </Tooltip>
            <Tooltip title={t('home.page.tooltips.manual')} arrow>
              <IconButton onClick={toGithubDoc} size="small" color="inherit">
                <HelpOutlineRounded />
              </IconButton>
            </Tooltip>
            <Tooltip title={t('home.page.tooltips.settings')} arrow>
              <IconButton onClick={openSettings} size="small" color="inherit">
                <SettingsOutlined />
              </IconButton>
            </Tooltip>
          </Box>
        }
      >
        <Box
          className="glass-stagger"
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
            gap: 1.5,
            containerType: 'inline-size',
            containerName: HOME_GRID,
          }}
        >
          {criticalCards}

          {nonCriticalCards}
        </Box>

        {/* 首页设置弹窗 */}
        {settingsOpen && (
          <HomeSettingsDialog
            key={serializeCardFlags(homeCards)}
            onClose={() => setSettingsOpen(false)}
            homeCards={homeCards}
          />
        )}
      </BasePage>
    </Box>
  )
}

// 增强版网络设置卡片组件
const NetworkSettingsCard = () => {
  const { t } = useTranslation()
  return (
    <EnhancedCard
      title={t('home.page.cards.networkSettings')}
      icon={<DnsOutlined />}
      iconColor="primary"
      action={null}
    >
      <ProxyTunCard />
    </EnhancedCard>
  )
}

// 增强版 Clash 模式卡片组件
const ClashModeEnhancedCard = () => {
  const { t } = useTranslation()
  return (
    <EnhancedCard
      title={t('home.page.cards.proxyMode')}
      icon={<RouterOutlined />}
      iconColor="info"
      action={null}
    >
      <ClashModeCard />
    </EnhancedCard>
  )
}

export default HomePage
