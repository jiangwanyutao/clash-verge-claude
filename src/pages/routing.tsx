import { Box } from '@mui/material'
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
    <Box sx={{ height: '100%' }}>
      <BasePage
        title={t('proxies.routing.page.title')}
        contentStyle={{
          display: 'flex',
          flexDirection: 'column',
          gap: 11,
        }}
      >
        <Box
          className="glass-stagger"
          sx={{
            display: 'grid',
            gap: '11px',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            '@container pane (max-width: 640px)': {
              gridTemplateColumns: '1fr',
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
