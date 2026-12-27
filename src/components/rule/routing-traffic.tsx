import { Box } from '@mui/material'

import { ROUTING_SERVICES } from '@/components/proxy/routing-services'
import { SERVICE_BRAND_COLOR } from '@/components/shared/service-brand-color'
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
  const { response } = useConnectionData({ enabled })
  const connections = response.data.activeConnections

  return (
    <Box
      data-numeric
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        gap: '8px',
        mb: '10px',
        '@container pane (max-width: 520px)': {
          gridTemplateColumns: '1fr',
        },
      }}
    >
      {ROUTING_SERVICES.map((service) => {
        const total = routingTraffic(connections, `${service}-Verge`)
        const combined = formatBytes(total.upload + total.download)
        return (
          <Box
            key={service}
            sx={{
              bgcolor: 'var(--fc-card)',
              borderRadius: '16px',
              boxShadow: 'var(--fc-card-shadow)',
              p: '9px 12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '6px',
              fontSize: 11.5,
              minWidth: 0,
            }}
          >
            <Box
              component="span"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                minWidth: 0,
              }}
            >
              <Box
                component="span"
                sx={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  bgcolor: SERVICE_BRAND_COLOR[service],
                  flexShrink: 0,
                }}
              />
              <Box
                component="strong"
                sx={{
                  color: 'var(--fc-fg)',
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {service}-Verge
              </Box>
            </Box>
            <Box
              component="span"
              sx={{
                fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
                fontSize: 11,
                color: 'var(--fc-sub)',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              {combined} · {total.count}
            </Box>
          </Box>
        )
      })}
    </Box>
  )
}
