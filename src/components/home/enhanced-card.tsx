import { Box, Typography, useTheme } from '@mui/material'
import { forwardRef, ReactNode } from 'react'

export const NARROW_CARD = '@container home-card (max-width: 260px)'

interface EnhancedCardProps {
  title: ReactNode
  icon: ReactNode
  action?: ReactNode
  children: ReactNode
  iconColor?: 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success'
  minHeight?: number | string
  noContentPadding?: boolean
}

export const EnhancedCard = forwardRef<HTMLElement, EnhancedCardProps>(
  (
    {
      title,
      icon,
      action,
      children,
      iconColor = 'primary',
      minHeight,
      noContentPadding = false,
    },
    ref,
  ) => {
    const theme = useTheme()

    const titleTruncateStyle = {
      minWidth: 0,
      maxWidth: '100%',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      display: 'block',
    }

    return (
      <Box
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '22px',
          backgroundColor: 'var(--fc-card)',
          boxShadow: 'var(--fc-card-shadow)',
          overflow: 'hidden',
          containerType: 'inline-size',
          containerName: 'home-card',
        }}
        ref={ref}
      >
        <Box
          sx={{
            px: '15px',
            pt: '12px',
            pb: '8px',
            [NARROW_CARD]: { px: '12px' },
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              minWidth: 0,
              flex: 1,
              overflow: 'hidden',
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                mr: '6px',
                flexShrink: 0,
                color: theme.palette[iconColor]?.main ?? 'var(--fc-sub)',
                '& svg': { fontSize: 15 },
              }}
            >
              {icon}
            </Box>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              {typeof title === 'string' ? (
                <Typography
                  sx={{
                    ...titleTruncateStyle,
                    fontWeight: 600,
                    fontSize: 12,
                    color: 'var(--fc-sub)',
                  }}
                  title={title}
                >
                  {title}
                </Typography>
              ) : (
                <Box sx={titleTruncateStyle}>{title}</Box>
              )}
            </Box>
          </Box>
          {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
        </Box>
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            px: noContentPadding ? 0 : '15px',
            pb: noContentPadding ? 0 : '13px',
            ...(!noContentPadding && { [NARROW_CARD]: { px: '12px' } }),
            ...(minHeight && { minHeight }),
          }}
        >
          {children}
        </Box>
      </Box>
    )
  },
)
