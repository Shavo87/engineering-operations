import {
  Box,
  Divider,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Skeleton,
  Typography,
} from '@mui/material'
import DashboardIcon from '@mui/icons-material/Dashboard'
import AppsIcon from '@mui/icons-material/Apps'
import { useNavigate, useLocation } from 'react-router-dom'
import { useApplicationSummaries } from '../../hooks/useApplicationData'

const DRAWER_WIDTH = 240

interface SidebarProps {
  open: boolean
  onClose: () => void
  variant: 'permanent' | 'temporary'
}

export function Sidebar({ open, onClose, variant }: SidebarProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const { data: summaries, isLoading } = useApplicationSummaries()

  const navTo = (path: string) => {
    navigate(path)
    if (variant === 'temporary') onClose()
  }

  const isActive = (path: string) => location.pathname === path

  const content = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Brand header */}
      <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography variant="h6" sx={{ fontWeight: 700, letterSpacing: 0.5 }}>
          <Box component="span" sx={{ color: 'text.primary' }}>DEV</Box>
          <Box component="span" sx={{ color: 'primary.main' }}>GRID</Box>
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Engineering Operations
        </Typography>
      </Box>

      <List sx={{ px: 1, pt: 1 }}>
        <ListItemButton
          selected={isActive('/portfolio')}
          onClick={() => navTo('/portfolio')}
          sx={{ borderRadius: 1, mb: 0.5 }}
        >
          <ListItemIcon sx={{ minWidth: 36 }}>
            <DashboardIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary="Portfolio Overview"
            primaryTypographyProps={{ fontSize: 14, fontWeight: isActive('/portfolio') ? 600 : 400 }}
          />
        </ListItemButton>
      </List>

      <Divider sx={{ mx: 2 }} />

      <Box sx={{ px: 2.5, py: 1 }}>
        <Typography variant="overline" sx={{ color: 'text.secondary', fontSize: 10 }}>
          Applications
        </Typography>
      </Box>

      <List sx={{ px: 1, flexGrow: 1, overflow: 'auto' }}>
        {isLoading
          ? Array.from({ length: 5 }).map((_, i) => (
              <Box key={i} sx={{ px: 1.5, py: 0.5 }}>
                <Skeleton variant="text" width="80%" height={32} />
              </Box>
            ))
          : summaries?.map((app) => {
              const path = `/application/${app.id}`
              return (
                <ListItemButton
                  key={app.id}
                  selected={isActive(path)}
                  onClick={() => navTo(path)}
                  sx={{ borderRadius: 1, mb: 0.25, py: 0.75 }}
                >
                  <ListItemIcon sx={{ minWidth: 30 }}>
                    <AppsIcon
                      sx={{
                        fontSize: 16,
                        color:
                          app.healthStatus === 'critical'
                            ? 'error.main'
                            : app.healthStatus === 'warning'
                              ? 'warning.main'
                              : 'success.main',
                      }}
                    />
                  </ListItemIcon>
                  <ListItemText
                    primary={app.name}
                    primaryTypographyProps={{
                      fontSize: 13,
                      fontWeight: isActive(path) ? 600 : 400,
                      noWrap: true,
                    }}
                  />
                </ListItemButton>
              )
            })}
      </List>
    </Box>
  )

  return (
    <Drawer
      variant={variant}
      open={open}
      onClose={onClose}
      sx={{
        width: DRAWER_WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: DRAWER_WIDTH,
          boxSizing: 'border-box',
        },
      }}
    >
      {content}
    </Drawer>
  )
}

export { DRAWER_WIDTH }
