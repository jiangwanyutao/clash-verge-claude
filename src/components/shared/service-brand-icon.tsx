import { Box } from '@mui/material'

import type { RoutingService } from '@/components/proxy/routing-services'

import { SERVICE_BRAND_COLOR, SERVICE_BRAND_GLYPH } from './service-brand-color'

export function ServiceBrandIcon({
  service,
  size = 28,
}: {
  service: RoutingService
  size?: number
}) {
  const Glyph = SERVICE_BRAND_GLYPH[service]
  return (
    <Box
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'var(--glass-muted)',
        border: '1px solid var(--glass-edge)',
        borderRadius: 'var(--glass-radius-control)',
        color: SERVICE_BRAND_COLOR[service],
      }}
    >
      <Glyph size={Math.round(size * 0.5)} />
    </Box>
  )
}
