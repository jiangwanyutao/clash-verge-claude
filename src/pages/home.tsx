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
import { CurrentProxyCard } from '@/components/home/current-proxy-card'
import { DedicatedRoutingCard } from '@/components/home/dedicated-routing-card'
import { EnhancedTrafficStats } from '@/components/home/enhanced-traffic-stats'
import { HomeProfileCard } from '@/components/home/home-profile-card'
import {
  HelpOutlineRounded,
  HistoryEduOutlined,
  SettingsOutlined,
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
const preloadCoreSystemCard = () =>
  import('@/components/home/core-system-card').then((module) => ({
    default: module.CoreSystemCard,
  }))

const LazyTestCard = lazy(preloadTestCard)
const LazyIpInfoCard = lazy(preloadIpInfoCard)
const LazyCoreSystemCard = lazy(preloadCoreSystemCard)

// Used by bootstrap to initiate optional card imports without blocking render.
// eslint-disable-next-line react-refresh/only-export-components
export const preloadHomePageCards = () =>
  Promise.all([
    preloadTestCard().catch(() => {}),
    preloadIpInfoCard().catch(() => {}),
    preloadCoreSystemCard().catch(() => {}),
  ])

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

interface HomeSettingsDialogProps {
  onClose: () => void
  homeCards: HomeCardsSettings
}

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
                checked={cards.proxy || false}
                onChange={() => handleToggle('proxy')}
              />
            }
            label={t('home.page.settings.cards.currentProxy')}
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
                checked={cards.dedicatedRouting ?? true}
                onChange={() => handleToggle('dedicatedRouting')}
              />
            }
            label={t('home.components.dedicatedRouting.title')}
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
        <Button variant="outlined" onClick={onClose}>
          {t('shared.actions.cancel')}
        </Button>
        <Button variant="contained" onClick={handleSave} color="primary">
          {t('shared.actions.save')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const roundActionSx = {
  width: 30,
  height: 30,
  borderRadius: '999px',
  bgcolor: 'var(--fc-card)',
  color: 'var(--fc-sub)',
  boxShadow: 'var(--fc-card-shadow)',
  transition:
    'background-color 140ms ease-out, color 140ms ease-out, transform 140ms ease-out',
  '&:hover': {
    bgcolor: 'var(--fc-card)',
    color: 'var(--fc-fg)',
    transform: 'scale(1.04)',
  },
}

const HomePage = () => {
  const { t } = useTranslation()
  const { verge } = useVerge()
  const { current, mutateProfiles } = useProfiles()
  const [settingsOpen, setSettingsOpen] = useState(false)

  const homeCards = useMemo(
    () => ({
      ...DEFAULT_HOME_CARDS,
      ...(verge?.home_cards as HomeCardsSettings | undefined),
    }),
    [verge?.home_cards],
  )

  const toGithubDoc = useLockFn(() =>
    openExternalUrl(CLAUDE_ROUTE_README).catch(showNotice.error),
  )

  const openSettings = useCallback(() => {
    setSettingsOpen(true)
  }, [])

  const showRow1 = Boolean(homeCards.proxy || homeCards.traffic)
  const showRow2 = Boolean(
    (homeCards.dedicatedRouting ?? true) || homeCards.profile,
  )
  const showCoreSystem = Boolean(homeCards.clashinfo || homeCards.systeminfo)
  const showRow3 = Boolean(homeCards.test || homeCards.ip || showCoreSystem)

  return (
    <Box sx={{ height: '100%' }}>
      <BasePage
        title={t('home.page.title')}
        contentStyle={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}
        header={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Tooltip title={t('home.page.tooltips.lightweightMode')} arrow>
              <IconButton
                onClick={async () =>
                  await mutate(() => entry_lightweight_mode(), {
                    id: 'entry-lightweight-mode',
                    errorNotice: false,
                  })
                }
                size="small"
                sx={roundActionSx}
              >
                <HistoryEduOutlined sx={{ fontSize: 15 }} />
              </IconButton>
            </Tooltip>
            <Tooltip title={t('home.page.tooltips.manual')} arrow>
              <IconButton onClick={toGithubDoc} size="small" sx={roundActionSx}>
                <HelpOutlineRounded sx={{ fontSize: 15 }} />
              </IconButton>
            </Tooltip>
            <Tooltip title={t('home.page.tooltips.settings')} arrow>
              <IconButton
                onClick={openSettings}
                size="small"
                sx={roundActionSx}
              >
                <SettingsOutlined sx={{ fontSize: 15 }} />
              </IconButton>
            </Tooltip>
          </Box>
        }
      >
        {/* Fused 3-Row Proportional Bento (Zero-Scroll Exact Fit at 940×700, Responsive via Container Queries) */}
        <Box
          className="glass-stagger"
          sx={{
            flex: 1,
            minHeight: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: '11px',
            '@container pane (max-width: 640px)': {
              minHeight: 0,
            },
            '@container pane (max-width: 520px)': {
              gap: '9px',
            },
          }}
        >
          {/* Row 1: Unified Status/Proxy Hero + Merged Airy Real-Time Traffic */}
          {showRow1 && (
            <Box
              sx={{
                flex: 1.12,
                minHeight: 0,
                display: 'grid',
                gridTemplateColumns:
                  homeCards.proxy && homeCards.traffic
                    ? 'minmax(0, 1.08fr) minmax(0, 1fr)'
                    : '1fr',
                alignItems: 'stretch',
                gap: '11px',
                '@container pane (max-width: 640px)': {
                  flex: 'none',
                  gridTemplateColumns: '1fr',
                },
                '@container pane (max-width: 520px)': {
                  gap: '9px',
                },
              }}
            >
              {homeCards.proxy && <CurrentProxyCard />}
              {homeCards.traffic && <EnhancedTrafficStats />}
            </Box>
          )}

          {/* Row 2: AI Dedicated Routing + Full Subscription Profile */}
          {showRow2 && (
            <Box
              sx={{
                flex: 1,
                minHeight: 0,
                display: 'grid',
                gridTemplateColumns:
                  (homeCards.dedicatedRouting ?? true) && homeCards.profile
                    ? 'minmax(0, 1.08fr) minmax(0, 1fr)'
                    : '1fr',
                alignItems: 'stretch',
                gap: '11px',
                '@container pane (max-width: 640px)': {
                  flex: 'none',
                  gridTemplateColumns: '1fr',
                },
                '@container pane (max-width: 520px)': {
                  gap: '9px',
                },
              }}
            >
              {(homeCards.dedicatedRouting ?? true) && <DedicatedRoutingCard />}
              {homeCards.profile && (
                <HomeProfileCard
                  current={current}
                  onProfileUpdated={mutateProfiles}
                />
              )}
            </Box>
          )}

          {/* Row 3: Website Test | Exit IP | Core & System 2-Tab Card */}
          {showRow3 && (
            <Box
              sx={{
                flex: 0.94,
                minHeight: 0,
                display: 'grid',
                gridTemplateColumns: `repeat(${
                  [homeCards.test, homeCards.ip, showCoreSystem].filter(Boolean)
                    .length
                }, minmax(0, 1fr))`,
                gap: '11px',
                '@container pane (max-width: 640px)': {
                  flex: 'none',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                },
                '@container pane (max-width: 520px)': {
                  gridTemplateColumns: '1fr',
                  gap: '9px',
                },
              }}
            >
              {homeCards.test && (
                <Suspense
                  fallback={
                    <Skeleton
                      variant="rounded"
                      height={158}
                      sx={{ borderRadius: '22px' }}
                    />
                  }
                >
                  <LazyTestCard />
                </Suspense>
              )}
              {homeCards.ip && (
                <Suspense
                  fallback={
                    <Skeleton
                      variant="rounded"
                      height={158}
                      sx={{ borderRadius: '22px' }}
                    />
                  }
                >
                  <LazyIpInfoCard />
                </Suspense>
              )}
              {showCoreSystem && (
                <Suspense
                  fallback={
                    <Skeleton
                      variant="rounded"
                      height={158}
                      sx={{ borderRadius: '22px' }}
                    />
                  }
                >
                  <LazyCoreSystemCard
                    showCore={Boolean(homeCards.clashinfo)}
                    showSystem={Boolean(homeCards.systeminfo)}
                  />
                </Suspense>
              )}
            </Box>
          )}
        </Box>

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

export default HomePage
