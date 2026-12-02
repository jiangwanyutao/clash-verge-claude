import {
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
} from '@mui/material'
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
export const LayoutItem = (props: Props) => {
  const { to, children, icon, sortable } = props
  const { verge } = useVerge()
  const { menu_icon } = verge ?? {}
  const navCollapsed = verge?.collapse_navbar ?? false
  const resolved = useResolvedPath(to)
  const match = useMatch({ path: resolved.pathname, end: true })
  const navigate = useNavigate()

  const effectiveMenuIcon =
    navCollapsed && menu_icon === 'disable' ? 'monochrome' : menu_icon

  return (
    <ListItem
      ref={sortable?.ref}
      style={sortable?.style}
      sx={{ maxWidth: 250, mx: 'auto', padding: '1px 0px' }}
    >
      <ListItemButton
        ref={sortable?.handleRef}
        selected={!!match}
        sx={[
          {
            borderRadius: 'var(--glass-radius-control)',
            marginLeft: 1.25,
            paddingLeft: 1,
            paddingRight: 1,
            marginRight: 1.25,
            height: 36,
            py: 0,
            cursor: 'pointer',
            '& .MuiListItemText-primary': {
              color: 'text.secondary',
              fontSize: 14,
              fontWeight: '500',
            },
            '&:hover .MuiListItemText-primary': { color: 'text.primary' },
          },
          {
            '&.Mui-selected, &.Mui-selected:hover': {
              bgcolor: 'var(--glass-bg-strong)',
              boxShadow: 'var(--glass-card-shadow)',
            },
            '&.Mui-selected .MuiListItemText-primary': {
              color: 'text.primary',
            },
            '&.Mui-selected .MuiListItemIcon-root': { color: 'primary.main' },
          },
        ]}
        title={navCollapsed ? children : undefined}
        aria-label={navCollapsed ? children : undefined}
        onClick={() => navigate(to)}
      >
        {(effectiveMenuIcon === 'monochrome' || !effectiveMenuIcon) && (
          <ListItemIcon
            sx={{
              color: 'text.secondary',
              marginLeft: '6px',
              minWidth: 26,
              cursor: 'inherit',
              '& svg': { fontSize: 16 },
            }}
          >
            {icon[0]}
          </ListItemIcon>
        )}
        {effectiveMenuIcon === 'colorful' && (
          <ListItemIcon sx={{ minWidth: 44, cursor: 'inherit' }}>
            {icon[1]}
          </ListItemIcon>
        )}
        <ListItemText primary={children} />
      </ListItemButton>
    </ListItem>
  )
}
