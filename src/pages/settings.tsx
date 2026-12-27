import { Box, IconButton, Tooltip } from '@mui/material'
import { useLockFn } from 'ahooks'
import { useTranslation } from 'react-i18next'

import { BasePage } from '@/components/base'
import SettingClash from '@/components/setting/setting-clash'
import SettingSystem from '@/components/setting/setting-system'
import SettingVergeAdvanced from '@/components/setting/setting-verge-advanced'
import SettingVergeBasic from '@/components/setting/setting-verge-basic'
import { SettingsSearch } from '@/components/setting/settings-search'
import { GitHub, HelpOutlineRounded } from '@/components/shared/lucide-icons'
import { showNotice } from '@/services/notice-service'
import { CLAUDE_ROUTE_README } from '@/utils/claude-route-links'
import { openExternalUrl } from '@/utils/open-external-url'

const cardSx = {
  borderRadius: '22px',
  bgcolor: 'var(--fc-card)',
  boxShadow: 'var(--fc-card-shadow)',
  px: '14px',
  py: '10px',
  minWidth: 0,
  overflow: 'hidden',
}

const roundActionSx = {
  width: 30,
  height: 30,
  borderRadius: '999px',
  bgcolor: 'var(--fc-card)',
  color: 'var(--fc-sub)',
  boxShadow: 'var(--fc-card-shadow)',
  '&:hover': {
    bgcolor: 'var(--fc-card)',
    color: 'var(--fc-fg)',
  },
}

const SettingPage = () => {
  const { t } = useTranslation()

  const onError = (err: any) => {
    showNotice.error(err)
  }

  const toGithubRepo = useLockFn(() =>
    openExternalUrl(
      'https://github.com/jiangwanyutao/clash-verge-claude',
    ).catch(onError),
  )

  const toGithubDoc = useLockFn(() =>
    openExternalUrl(CLAUDE_ROUTE_README).catch(onError),
  )

  return (
    <Box sx={{ height: '100%' }}>
      <SettingsSearch>
        {(searchHeader, results, hidden) => (
          <BasePage
            title={t('settings.page.title')}
            header={
              <Box
                sx={{
                  display: 'flex',
                  gap: '8px',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                }}
              >
                {searchHeader}
                <Tooltip title={t('settings.page.actions.manual')} arrow>
                  <IconButton
                    size="small"
                    sx={roundActionSx}
                    onClick={toGithubDoc}
                  >
                    <HelpOutlineRounded sx={{ fontSize: 15 }} />
                  </IconButton>
                </Tooltip>
                <Tooltip title={t('settings.page.actions.github')} arrow>
                  <IconButton
                    size="small"
                    sx={roundActionSx}
                    onClick={toGithubRepo}
                  >
                    <GitHub sx={{ fontSize: 15 }} />
                  </IconButton>
                </Tooltip>
              </Box>
            }
          >
            {results}
            {/* Balanced 2-Column Independent Vertical Stack (Zero Stretched Dead Voids) */}
            <Box
              className="glass-stagger"
              sx={{
                display: hidden ? 'none' : 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: '11px',
                alignItems: 'start',
                '@container pane (max-width: 520px)': {
                  gridTemplateColumns: '1fr',
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '11px',
                  minWidth: 0,
                }}
              >
                <Box sx={cardSx}>
                  <SettingSystem onError={onError} />
                </Box>
                <Box sx={cardSx}>
                  <SettingClash onError={onError} />
                </Box>
              </Box>

              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '11px',
                  minWidth: 0,
                }}
              >
                <Box sx={cardSx}>
                  <SettingVergeBasic onError={onError} />
                </Box>
                <Box sx={cardSx}>
                  <SettingVergeAdvanced onError={onError} />
                </Box>
              </Box>
            </Box>
          </BasePage>
        )}
      </SettingsSearch>
    </Box>
  )
}

export default SettingPage
