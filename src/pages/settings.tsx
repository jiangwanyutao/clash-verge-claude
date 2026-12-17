import { Box, ButtonGroup, IconButton, Grid, useTheme } from '@mui/material'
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

const SettingPage = () => {
  const { t } = useTranslation()
  const theme = useTheme()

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

  const cardSx = {
    borderRadius: 'var(--glass-radius-card)',
    bgcolor: 'var(--glass-bg)',
    border: '1px solid var(--glass-edge)',
    boxShadow: 'var(--glass-card-shadow)',
    backdropFilter: 'var(--glass-blur-card)',
    WebkitBackdropFilter: 'var(--glass-blur-card)',
    '@supports not (backdrop-filter: blur(1px))': {
      bgcolor: theme.palette.background.paper,
    },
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
      <SettingsSearch>
        {(searchHeader, results, hidden) => (
          <BasePage
            title={t('settings.page.title')}
            header={
              <Box
                sx={{
                  display: 'flex',
                  gap: 1,
                  flexWrap: 'wrap',
                  alignItems: 'center',
                }}
              >
                {searchHeader}
                <ButtonGroup
                  variant="contained"
                  aria-label={t('settings.page.actionsGroupLabel')}
                >
                  <IconButton
                    size="medium"
                    color="inherit"
                    title={t('settings.page.actions.manual')}
                    onClick={toGithubDoc}
                  >
                    <HelpOutlineRounded fontSize="inherit" />
                  </IconButton>

                  <IconButton
                    size="medium"
                    color="inherit"
                    title={t('settings.page.actions.github')}
                    onClick={toGithubRepo}
                  >
                    <GitHub fontSize="inherit" />
                  </IconButton>
                </ButtonGroup>
              </Box>
            }
          >
            {results}
            <Grid
              container
              spacing={1.5}
              columns={{ xs: 6, sm: 6, md: 12 }}
              sx={{ display: hidden ? 'none' : undefined }}
            >
              <Grid size={6}>
                <Box sx={{ ...cardSx, marginBottom: 1.5 }}>
                  <SettingSystem onError={onError} />
                </Box>
                <Box sx={cardSx}>
                  <SettingClash onError={onError} />
                </Box>
              </Grid>
              <Grid size={6}>
                <Box sx={{ ...cardSx, marginBottom: 1.5 }}>
                  <SettingVergeBasic onError={onError} />
                </Box>
                <Box sx={cardSx}>
                  <SettingVergeAdvanced onError={onError} />
                </Box>
              </Grid>
            </Grid>
          </BasePage>
        )}
      </SettingsSearch>
    </Box>
  )
}

export default SettingPage
