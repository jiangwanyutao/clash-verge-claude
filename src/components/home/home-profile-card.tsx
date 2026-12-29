import { Box, IconButton, Tooltip, Typography, keyframes } from '@mui/material'
import { useLockFn } from 'ahooks'
import dayjs from 'dayjs'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { relayName } from '@/components/profile/profile-relay'
import {
  AltRouteOutlined,
  ChevronRight,
  CloudUploadOutlined,
  LaunchOutlined,
  RefreshRounded,
} from '@/components/shared/lucide-icons'
import { useAppRefreshers } from '@/providers/app-data-context'
import { updateProfile } from '@/services/cmds'
import { mutate } from '@/services/mutate'
import { showNotice } from '@/services/notice-service'
import { isValidUrl } from '@/utils/network'
import { openExternalUrl } from '@/utils/open-external-url'
import parseTraffic from '@/utils/parse-traffic'

const spin = keyframes`
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
`

const parseUrlHost = (url?: string) => {
  if (!url) return 'local'
  if (isValidUrl(url)) return new URL(url).host
  return 'local'
}

const parseExpire = (expire?: number) => {
  if (!expire) return '-'
  return dayjs(expire * 1000).format('YYYY-MM-DD')
}

const calcRemainingDays = (expire?: number): number | null => {
  if (!expire || expire <= 0) return null
  const diff = Math.ceil((expire * 1000 - Date.now()) / 86400000)
  return Math.max(0, diff)
}

const openProfileHome = (url: string) => {
  void openExternalUrl(url).catch(showNotice.error)
}

type ProfileItem = IProfileItem

interface HomeProfileCardProps {
  current: ProfileItem | null | undefined
  onProfileUpdated?: () => void
}

export const HomeProfileCard = ({
  current,
  onProfileUpdated,
}: HomeProfileCardProps) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { refreshAll } = useAppRefreshers()
  const [updating, setUpdating] = useState(false)

  const onUpdateProfile = useLockFn(async () => {
    if (!current?.uid) return

    setUpdating(true)
    try {
      await mutate(
        () => updateProfile(current.uid!, current.option ?? undefined),
        {
          id: `update-profile:${current.uid}`,
          errorNotice: false,
        },
      )
      onProfileUpdated?.()
      refreshAll()
    } catch (err) {
      showNotice.error(err, 3000)
    } finally {
      setUpdating(false)
    }
  })

  const goToProfiles = useCallback(() => {
    navigate('/profile')
  }, [navigate])

  const usedTraffic = useMemo(() => {
    if (!current?.extra) return 0
    return current.extra.upload + current.extra.download
  }, [current?.extra])

  const trafficPercentage = useMemo(() => {
    if (!current?.extra || !current.extra.total || current.extra.total <= 0)
      return 0
    return Math.min(Math.round((usedTraffic / current.extra.total) * 100), 100)
  }, [current?.extra, usedTraffic])

  const remainingDays = calcRemainingDays(current?.extra?.expire)
  const relay = current ? relayName(current.option?.relay) : null

  return (
    <Box
      sx={{
        bgcolor: 'var(--fc-card)',
        borderRadius: '22px',
        boxShadow: 'var(--fc-card-shadow)',
        p: '13px 15px',
        minWidth: 0,
        height: '100%',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        '@container pane (max-width: 520px)': {
          borderRadius: '20px',
          p: '12px 13px',
        },
      }}
    >
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            minWidth: 0,
            flex: 1,
          }}
        >
          <Box
            component="svg"
            width="13.5"
            height="13.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            sx={{ color: 'var(--fc-sub)', flexShrink: 0 }}
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </Box>
          <Typography
            title={current?.name || t('profiles.page.title')}
            noWrap
            sx={{
              fontSize: 13.5,
              fontWeight: 700,
              color: 'var(--fc-fg)',
              minWidth: 0,
            }}
          >
            {current?.name || t('profiles.page.title')}
          </Typography>
          {remainingDays !== null && (
            <Box
              component="span"
              data-numeric
              sx={{
                fontSize: 10.5,
                fontWeight: 600,
                px: '7px',
                py: '1.5px',
                borderRadius: '999px',
                bgcolor: 'var(--fc-primary-soft)',
                color: 'var(--fc-primary-deep)',
                flexShrink: 0,
              }}
            >
              余 {remainingDays} 天
            </Box>
          )}
          {relay && (
            <Tooltip
              title={t('profiles.components.relay.chip', { name: relay })}
            >
              <AltRouteOutlined
                sx={{ fontSize: 14, color: 'var(--fc-primary)', flexShrink: 0 }}
              />
            </Tooltip>
          )}
        </Box>

        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '2px',
            flexShrink: 0,
          }}
        >
          {current && current.type === 'remote' && (
            <Tooltip title={t('profiles.components.menu.update')}>
              <IconButton
                size="small"
                onClick={onUpdateProfile}
                sx={{ width: 24, height: 24, color: 'var(--fc-sub)' }}
              >
                <RefreshRounded
                  sx={{
                    fontSize: 14,
                    animation: updating ? `${spin} 1s linear infinite` : 'none',
                  }}
                />
              </IconButton>
            </Tooltip>
          )}
          {current?.home && (
            <Tooltip title={current.home}>
              <IconButton
                size="small"
                onClick={() => openProfileHome(current.home!)}
                sx={{ width: 24, height: 24, color: 'var(--fc-sub)' }}
              >
                <LaunchOutlined sx={{ fontSize: 13.5 }} />
              </IconButton>
            </Tooltip>
          )}
          <Tooltip title={t('profiles.page.title')}>
            <IconButton
              size="small"
              onClick={goToProfiles}
              sx={{ width: 24, height: 24, color: 'var(--fc-sub)' }}
            >
              <ChevronRight sx={{ fontSize: 14 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {current ? (
        <>
          {/* 3-Cell Tonal Metadata Strip */}
          <Box
            data-numeric
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: '7px',
              '@container pane (max-width: 520px)': {
                gridTemplateColumns: '1fr 1fr',
              },
            }}
          >
            <Box
              onClick={() => current.home && openProfileHome(current.home)}
              sx={{
                bgcolor: 'var(--fc-block)',
                borderRadius: '12px',
                p: '9px 10px',
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
                cursor: current.home ? 'pointer' : 'default',
                '&:hover': current.home
                  ? { bgcolor: 'var(--fc-block-hover)' }
                  : undefined,
              }}
            >
              <Box
                component="span"
                sx={{ fontSize: 10, color: 'var(--fc-sub)' }}
              >
                {t('shared.labels.from')}
              </Box>
              <Box
                component="span"
                title={parseUrlHost(current.url)}
                sx={{
                  fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'var(--fc-fg)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {parseUrlHost(current.url)}
              </Box>
            </Box>

            <Box
              onClick={current.type === 'remote' ? onUpdateProfile : undefined}
              title={
                current.type === 'remote'
                  ? t('profiles.components.menu.update')
                  : undefined
              }
              sx={{
                bgcolor: 'var(--fc-block)',
                borderRadius: '12px',
                p: '9px 10px',
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
                cursor: current.type === 'remote' ? 'pointer' : 'default',
                transition: 'background-color 140ms ease-out',
                '&:hover':
                  current.type === 'remote'
                    ? { bgcolor: 'var(--fc-block-hover)' }
                    : undefined,
              }}
            >
              <Box
                component="span"
                sx={{ fontSize: 10, color: 'var(--fc-sub)' }}
              >
                {t('shared.labels.updateTime')}
              </Box>
              <Box
                component="span"
                sx={{
                  fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'var(--fc-fg)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {current.updated
                  ? dayjs(current.updated * 1000).format('MM-DD HH:mm')
                  : '-'}
              </Box>
            </Box>

            <Box
              sx={{
                bgcolor: 'var(--fc-block)',
                borderRadius: '12px',
                p: '9px 10px',
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
                '@container pane (max-width: 520px)': {
                  gridColumn: 'span 2',
                },
              }}
            >
              <Box
                component="span"
                sx={{ fontSize: 10, color: 'var(--fc-sub)' }}
              >
                {t('shared.labels.expireTime')}
              </Box>
              <Box
                component="span"
                sx={{
                  fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'var(--fc-fg)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {parseExpire(current.extra?.expire)}
              </Box>
            </Box>
          </Box>

          {/* Quota Numbers + Signature Wavy Progress Bar */}
          <Box
            sx={{
              mt: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '7px',
            }}
          >
            <Box
              data-numeric
              sx={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                fontSize: 11,
              }}
            >
              {current.extra && current.extra.total > 0 ? (
                <>
                  <span>
                    <Box
                      component="strong"
                      sx={{ color: 'var(--fc-fg)', fontWeight: 700 }}
                    >
                      {parseTraffic(usedTraffic).join(' ')}
                    </Box>
                    <Box component="span" sx={{ color: 'var(--fc-sub)' }}>
                      {' '}
                      / {parseTraffic(current.extra.total).join(' ')}
                    </Box>
                  </span>
                  <Box
                    component="span"
                    sx={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--fc-primary)',
                    }}
                  >
                    {trafficPercentage}%
                  </Box>
                </>
              ) : (
                <Box component="span" sx={{ color: 'var(--fc-sub)' }}>
                  {current.desc || parseUrlHost(current.url)}
                </Box>
              )}
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              {trafficPercentage > 0 && (
                <Box
                  component="svg"
                  viewBox="0 0 72 10"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  sx={{
                    height: 10,
                    width: `${Math.max(8, trafficPercentage)}%`,
                    flexShrink: 0,
                    color: 'var(--fc-primary)',
                  }}
                >
                  <path
                    d="M1,5 Q5,1 9,5 T17,5 T25,5 T33,5 T41,5 T49,5 T57,5 T65,5 T71,5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </Box>
              )}
              <Box
                sx={{
                  flex: 1,
                  height: '3.5px',
                  borderRadius: '999px',
                  bgcolor: 'var(--fc-inset)',
                  position: 'relative',
                  '&::after': {
                    content: '""',
                    position: 'absolute',
                    right: 0,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: 4,
                    height: 4,
                    borderRadius: '50%',
                    bgcolor: 'var(--fc-primary)',
                  },
                }}
              />
            </Box>
          </Box>
        </>
      ) : (
        <Box
          onClick={goToProfiles}
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 0.75,
            p: 2,
            borderRadius: '14px',
            bgcolor: 'var(--fc-block)',
            cursor: 'pointer',
            transition: 'background-color 140ms ease-out',
            '&:hover': { bgcolor: 'var(--fc-block-hover)' },
          }}
        >
          <CloudUploadOutlined
            sx={{ fontSize: 32, color: 'var(--fc-primary)' }}
          />
          <Typography
            sx={{ fontSize: 13, fontWeight: 700, color: 'var(--fc-fg)' }}
          >
            {t('profiles.page.actions.import')} {t('profiles.page.title')}
          </Typography>
          <Typography sx={{ fontSize: 11, color: 'var(--fc-sub)' }}>
            {t('profiles.components.card.labels.clickToImport')}
          </Typography>
        </Box>
      )}
    </Box>
  )
}
