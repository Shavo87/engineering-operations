import { useState } from 'react'
import {
  AppBar,
  Avatar,
  Box,
  IconButton,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import { Outlet } from 'react-router-dom'
import { Sidebar, DRAWER_WIDTH } from './Sidebar'
import { GlobalTimeRangeControl } from './GlobalTimeRangeControl'
import { useDashboardStore } from '../../store/dashboardStore'

const TOPBAR_HEIGHT = 64

function PersonaSwitcher() {
  const { persona, setPersona } = useDashboardStore()

  return (
    <Box display="flex" alignItems="center" gap={1}>
      <Tooltip title="Jason Baklavas — Portfolio Owner" arrow>
        <Avatar
          onClick={() => setPersona('portfolio-owner')}
          sx={{
            width: 32,
            height: 32,
            fontSize: 13,
            fontWeight: 700,
            bgcolor: persona === 'portfolio-owner' ? '#1565C0' : '#90A4AE',
            cursor: 'pointer',
            border: persona === 'portfolio-owner' ? '2px solid #fff' : '2px solid transparent',
            transition: 'all 0.15s',
          }}
        >
          JB
        </Avatar>
      </Tooltip>
      <Tooltip title="Leslie Parish — Application Owner" arrow>
        <Avatar
          onClick={() => setPersona('application-owner')}
          sx={{
            width: 32,
            height: 32,
            fontSize: 13,
            fontWeight: 700,
            bgcolor: persona === 'application-owner' ? '#7C3AED' : '#90A4AE',
            cursor: 'pointer',
            border: persona === 'application-owner' ? '2px solid #fff' : '2px solid transparent',
            transition: 'all 0.15s',
          }}
        >
          LP
        </Avatar>
      </Tooltip>
    </Box>
  )
}

export function AppShell() {
  const theme = useTheme()
  const isMd = useMediaQuery(theme.breakpoints.up('md'))
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <Box sx={{ display: 'flex' }}>
      {/* Top AppBar */}
      <AppBar
        position="fixed"
        elevation={1}
        sx={{ zIndex: theme.zIndex.drawer + 1, bgcolor: 'primary.dark' }}
      >
        <Toolbar sx={{ gap: 2 }}>
          {!isMd && (
            <IconButton
              color="inherit"
              edge="start"
              onClick={() => setMobileOpen(true)}
            >
              <MenuIcon />
            </IconButton>
          )}

          {/* Title (hidden on md+ since sidebar shows brand) */}
          {!isMd && (
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              <Box component="span" sx={{ color: '#fff' }}>DEV</Box>
              <Box component="span" sx={{ color: '#90CAF9' }}>GRID</Box>
            </Typography>
          )}

          <Box flexGrow={1} />
          <GlobalTimeRangeControl />
          <PersonaSwitcher />
        </Toolbar>
      </AppBar>

      {/* Sidebar */}
      <Sidebar
        open={isMd ? true : mobileOpen}
        onClose={() => setMobileOpen(false)}
        variant={isMd ? 'permanent' : 'temporary'}
      />

      {/* Main content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          ml: { md: `${DRAWER_WIDTH}px` },
          mt: `${TOPBAR_HEIGHT}px`,
          minHeight: `calc(100vh - ${TOPBAR_HEIGHT}px)`,
          bgcolor: 'background.default',
          p: { xs: 2, md: 3 },
        }}
      >
        <Outlet />
      </Box>
    </Box>
  )
}
