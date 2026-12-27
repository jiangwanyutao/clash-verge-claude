import {
  Box,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListSubheader,
} from '@mui/material'
import CircularProgress from '@mui/material/CircularProgress'
import React, { ReactNode, useState } from 'react'

import { ChevronRightRounded } from '@/components/shared/lucide-icons'
import isAsyncFunction from '@/utils/is-async-function'

interface ItemProps {
  'data-setting-target'?: string
  label: ReactNode
  extra?: ReactNode
  children?: ReactNode
  secondary?: ReactNode
  onClick?: () => void | Promise<any>
}

export const SettingItem: React.FC<ItemProps> = ({
  'data-setting-target': searchTarget,
  label,
  extra,
  children,
  secondary,
  onClick,
}) => {
  const clickable = !!onClick

  const primary = (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        fontSize: '12.5px',
        fontWeight: 500,
        color: 'var(--fc-fg)',
      }}
    >
      <span>{label}</span>
      {extra ? extra : null}
    </Box>
  )

  const [isLoading, setIsLoading] = useState(false)
  const handleClick = () => {
    if (onClick) {
      if (isAsyncFunction(onClick)) {
        setIsLoading(true)
        onClick()!.finally(() => setIsLoading(false))
      } else {
        onClick()
      }
    }
  }

  return clickable ? (
    <ListItem
      data-setting-target={searchTarget}
      disablePadding
      sx={{
        borderBottom: '0.5px solid var(--fc-line)',
        '&:last-of-type': { borderBottom: 0 },
      }}
    >
      <ListItemButton
        onClick={handleClick}
        disabled={isLoading}
        sx={{
          px: '6px',
          py: '7px',
          borderRadius: '9px',
          '&:hover': { bgcolor: 'var(--fc-block)' },
        }}
      >
        <ListItemText
          primary={primary}
          secondary={secondary}
          sx={{ my: 0 }}
          slotProps={{
            secondary: { sx: { fontSize: 10.5, color: 'var(--fc-sub)' } },
          }}
        />
        {isLoading ? (
          <CircularProgress color="inherit" size={16} />
        ) : (
          <ChevronRightRounded sx={{ fontSize: 16, color: 'var(--fc-sub)' }} />
        )}
      </ListItemButton>
    </ListItem>
  ) : (
    <ListItem
      data-setting-target={searchTarget}
      sx={{
        px: '6px',
        py: '7px',
        gap: '8px',
        borderRadius: '9px',
        borderBottom: '0.5px solid var(--fc-line)',
        '&:last-of-type': { borderBottom: 0 },
        '&:hover': { bgcolor: 'var(--fc-block)' },
      }}
    >
      <ListItemText
        primary={primary}
        secondary={secondary}
        sx={{ my: 0 }}
        slotProps={{
          secondary: { sx: { fontSize: 10.5, color: 'var(--fc-sub)' } },
        }}
      />
      {children}
    </ListItem>
  )
}

export const SettingList: React.FC<{
  title: string
  children: ReactNode
}> = ({ title, children }) => (
  <List disablePadding>
    <ListSubheader
      sx={{
        background: 'transparent',
        px: '6px',
        py: '4px',
        mb: '4px',
        fontSize: '12px',
        fontWeight: 600,
        lineHeight: 1.5,
        color: 'var(--fc-sub)',
      }}
      disableSticky
    >
      {title}
    </ListSubheader>

    {children}
  </List>
)
