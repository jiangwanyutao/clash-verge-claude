import { Box, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import { BasePage } from '@/components/base'
import { ClaudeRoutingPanel } from '@/components/proxy/claude-routing-panel'
import { ROUTING_SERVICES } from '@/components/proxy/routing-services'
import { useConnectionData } from '@/hooks/use-connection-data'
import { useClashConfigData } from '@/providers/app-data-context'

const RoutingPage = () => {
  const { t } = useTranslation()
  const { clashConfig } = useClashConfigData()
  const mode = clashConfig?.mode?.toLowerCase() ?? ''
  const { response } = useConnectionData({ enabled: true })
  const connections = response.data.activeConnections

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
        title={t('proxies.routing.page.title')}
        contentStyle={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'auto',
        }}
      >
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mx: '10px', mt: 0.5, mb: 1.5 }}
        >
          {t('proxies.routing.page.description')}
        </Typography>
        <Box
          className="glass-stagger"
          sx={{
            mx: '10px',
            display: 'grid',
            gap: 1.5,
            gridTemplateColumns: {
              xs: '1fr',
              md: 'repeat(2, minmax(0, 1fr))',
            },
          }}
        >
          {ROUTING_SERVICES.map((service) => (
            <ClaudeRoutingPanel
              key={service}
              mode={mode}
              service={service}
              variant="full"
              connections={connections}
            />
          ))}
        </Box>
      </BasePage>
    </Box>
  )
}

export default RoutingPage
