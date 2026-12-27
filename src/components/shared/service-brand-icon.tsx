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
        display: 'grid',
        placeItems: 'center',
        bgcolor: 'var(--fc-block)',
        borderRadius: size >= 32 ? '11px' : '8px',
        color: SERVICE_BRAND_COLOR[service],
      }}
    >
      <Glyph size={Math.round(size * 0.56)} />
    </Box>
  )
}
