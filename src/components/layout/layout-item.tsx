import { ListItem, ListItemButton, ListItemIcon } from '@mui/material'
import type { ReactNode } from 'react'
import { useMatch, useNavigate, useResolvedPath } from 'react-router'

import type { SortableItemRenderProps } from '@/components/base/sortable-item'
import { useVerge } from '@/hooks/use-verge'

interface Props {
  to: string
  children: string
  icon: ReactNode[]
  sortable?: SortableItemRenderProps
}

const getShortNavLabel = (label: string, path: string): string => {
  if (path === '/routing' && label.length > 2) {
    return label.includes('分流') ? '分流' : label.slice(0, 5)
  }
  if (label.length <= 4) return label
  return label.slice(0, 5)
}

export const LayoutItem = (props: Props) => {
  const { to, children, icon, sortable } = props
  const { verge } = useVerge()
  const { menu_icon } = verge ?? {}
  const navCollapsed = verge?.collapse_navbar ?? false
  const resolved = useResolvedPath(to)
  const match = useMatch({ path: resolved.pathname, end: true })
  const navigate = useNavigate()

  const effectiveMenuIcon =
    navCollapsed && menu_icon === 'disable'
      ? 'monochrome'
      : (menu_icon ?? 'monochrome')
  const shortLabel = getShortNavLabel(children, to)

  return (
    <ListItem
      ref={sortable?.ref}
      style={sortable?.style}
      disablePadding
      sx={{ width: '100%' }}
    >
      <ListItemButton
        ref={sortable?.handleRef}
        selected={!!match}
        aria-current={match ? 'page' : undefined}
        sx={{
          position: 'relative',
          width: '100%',
          borderRadius: '11px',
          px: '13px',
          py: 0,
          height: 42,
          minHeight: 42,
          gap: '11px',
          fontWeight: 500,
          color: 'var(--fc-sub)',
          transition: 'background-color 140ms ease-out, color 140ms ease-out',
          '&:hover': {
            bgcolor: 'rgba(128, 138, 160, 0.10)',
            color: 'var(--fc-fg)',
            '& .nav-ico-mono': {
              transform: 'scale(1.06)',
            },
          },
          '&.Mui-selected, &.Mui-selected:hover': {
            bgcolor: 'var(--fc-nav-active)',
            color: 'var(--fc-fg)',
            fontWeight: 600,
          },
          '&.Mui-selected::before': {
            content: '""',
            position: 'absolute',
            left: '2px',
            top: '50%',
            transform: 'translateY(-50%)',
            width: '3.5px',
            height: '18px',
            borderRadius: '999px',
            bgcolor: 'var(--fc-primary)',
          },
          '&.Mui-selected .nav-ico-mono': {
            color: 'var(--fc-primary)',
          },
        }}
        title={children}
        aria-label={children}
        onClick={() => navigate(to)}
      >
        {effectiveMenuIcon === 'monochrome' && (
          <ListItemIcon
            className="nav-ico-mono"
            sx={{
              color: 'inherit',
              minWidth: 19,
              width: 19,
              height: 19,
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
              transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
              '& svg': { fontSize: 19, width: 19, height: 19 },
            }}
          >
            {icon[0]}
          </ListItemIcon>
        )}
        {effectiveMenuIcon === 'colorful' && (
          <ListItemIcon
            sx={{
              minWidth: 20,
              width: 20,
              height: 20,
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
              '& svg': { width: 19, height: 19 },
            }}
          >
            {icon[1]}
          </ListItemIcon>
        )}
        <span className="nav-label-full">{children}</span>
        <span className="nav-label-short">{shortLabel}</span>
      </ListItemButton>
    </ListItem>
  )
}
