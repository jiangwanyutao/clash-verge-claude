import { Box, Paper, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import { ROUTING_SERVICES } from '@/components/proxy/routing-services'
import { useConnectionData } from '@/hooks/use-connection-data'
import parseTraffic from '@/utils/parse-traffic'

// eslint-disable-next-line react-refresh/only-export-components
export function routingTraffic(connections: IConnectionsItem[], group: string) {
  return connections.reduce(
    (total, connection) => {
      if (connection.chains?.includes(group)) {
        total.count += 1
        total.upload += connection.upload
        total.download += connection.download
      }
      return total
    },
    { count: 0, upload: 0, download: 0 },
  )
}

const formatBytes = (bytes: number) => parseTraffic(bytes).join(' ')

export function RoutingTraffic({ enabled }: { enabled: boolean }) {
  const { t } = useTranslation()
  const { response } = useConnectionData({ enabled })
  const connections = response.data.activeConnections

  return (
    <Paper
      variant="outlined"
      sx={(theme) => ({
        mx: '10px',
        p: 1.5,
        bgcolor: 'var(--glass-bg)',
        borderColor: 'var(--glass-edge)',
        borderRadius: 'var(--glass-radius-card)',
        boxShadow: 'var(--glass-card-shadow)',
        backdropFilter: 'var(--glass-blur-card)',
        WebkitBackdropFilter: 'var(--glass-blur-card)',
        fontVariantNumeric: 'tabular-nums',
        '@supports not (backdrop-filter: blur(1px))': {
          bgcolor: theme.palette.background.paper,
        },
      })}
    >
      <Typography variant="subtitle2">
        {t('proxies.routing.traffic.title')}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {t('proxies.routing.traffic.hint')}
      </Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 1 }}>
        {ROUTING_SERVICES.map((service) => {
          const total = routingTraffic(connections, `${service}-Verge`)
          return (
            <Box
              key={service}
              sx={{
                flex: 1,
                p: 1,
                borderRadius: 'var(--glass-radius-control)',
                bgcolor: 'var(--glass-muted)',
              }}
            >
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {t('proxies.routing.traffic.connections', {
                  service,
                  count: total.count,
                })}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {t('proxies.routing.traffic.usage', {
                  up: formatBytes(total.upload),
                  down: formatBytes(total.download),
                })}
              </Typography>
            </Box>
          )
        })}
      </Stack>
    </Paper>
  )
}
