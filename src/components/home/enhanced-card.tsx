import { Box, Typography, useTheme } from '@mui/material'
import React, { forwardRef, ReactNode } from 'react'

// 首页三列时卡片约 200px，此宽度以下收紧卡内留白与控件
export const NARROW_CARD = '@container home-card (max-width: 260px)'

// 自定义卡片组件接口
interface EnhancedCardProps {
  title: ReactNode
  icon: ReactNode
  action?: ReactNode
  children: ReactNode
  iconColor?: 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success'
  minHeight?: number | string
  noContentPadding?: boolean
}

// 自定义卡片组件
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

    // 统一的标题截断样式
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
          borderRadius: 'var(--glass-radius-card)',
          backgroundColor: 'var(--glass-bg)',
          border: '1px solid var(--glass-edge)',
          boxShadow: 'var(--glass-card-shadow)',
          backdropFilter: 'var(--glass-blur-card)',
          WebkitBackdropFilter: 'var(--glass-blur-card)',
          '@supports not (backdrop-filter: blur(1px))': {
            backgroundColor: theme.palette.background.paper,
          },
          containerType: 'inline-size',
          containerName: 'home-card',
        }}
        ref={ref}
      >
        <Box
          sx={{
            px: 2,
            py: 1,
            [NARROW_CARD]: { px: 1.5 },
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: 1,
            borderColor: 'var(--glass-hairline)',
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
                mr: 1,
                [NARROW_CARD]: { mr: 0.75 },
                flexShrink: 0,
                color: theme.palette[iconColor].main,
                '& svg': { fontSize: 18 },
              }}
            >
              {icon}
            </Box>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              {typeof title === 'string' ? (
                <Typography
                  variant="h6"
                  sx={{
                    ...titleTruncateStyle,
                    fontWeight: 'medium',
                    fontSize: 15,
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
          {action && (
            <Box sx={{ ml: 0.5, [NARROW_CARD]: { ml: 0.25 }, flexShrink: 0 }}>
              {action}
            </Box>
          )}
        </Box>
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            p: noContentPadding ? 0 : 2,
            ...(!noContentPadding && { [NARROW_CARD]: { p: 1.5 } }),
            ...(minHeight && { minHeight }),
          }}
        >
          {children}
        </Box>
      </Box>
    )
  },
)
