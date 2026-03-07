import { useState } from 'react'
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Drawer,
  IconButton,
  InputBase,
  List,
  ListItemButton,
  ListItemText,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import SearchIcon from '@mui/icons-material/Search'
import { useNavigate, useLocation } from 'react-router-dom'
import { GlobalTimeRangeControl } from './GlobalTimeRangeControl'
import { useDashboardStore } from '../../store/dashboardStore'

export const TOPBAR_HEIGHT = 56

const NAV_ITEMS = [
  { label: 'Portfolio', path: '/portfolio' },
  { label: 'Compare',   path: '/compare' },
  { label: 'Reports',   path: '/reports' },
]

function DevGridLogo({ onClick }: { onClick: () => void }) {
  return (
    <Box
      display="flex"
      alignItems="center"
      onClick={onClick}
      sx={{ cursor: 'pointer', userSelect: 'none', mr: 3 }}
    >
      <Typography
        variant="h6"
        sx={{ fontWeight: 800, letterSpacing: -0.5, lineHeight: 1, fontSize: 18 }}
      >
        <Box component="span" sx={{ color: '#1a1a1a' }}>DEV</Box>
        <Box
          component="span"
          sx={{
            color: '#1565C0',
            border: '1.5px solid #1565C0',
            borderRadius: '3px',
            px: '4px',
            py: '1px',
            ml: '2px',
            fontSize: 'inherit',
            fontWeight: 'inherit',
          }}
        >
          GRID
        </Box>
      </Typography>
    </Box>
  )
}

function GlobalSearch() {
  const { filters, setSearchQuery } = useDashboardStore()
  const navigate = useNavigate()
  const location = useLocation()

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value)
    if (!location.pathname.startsWith('/portfolio')) {
      navigate('/portfolio')
    }
  }

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        bgcolor: 'grey.100',
        borderRadius: 1,
        px: 1,
        height: 32,
        minWidth: 200,
        mx: 1.5,
        border: '1px solid',
        borderColor: 'transparent',
        '&:focus-within': { borderColor: 'primary.main', bgcolor: '#fff' },
        transition: 'all 0.15s',
      }}
    >
      <SearchIcon sx={{ fontSize: 16, color: 'text.disabled', mr: 0.5 }} />
      <InputBase
        placeholder="Search applications…"
        value={filters.searchQuery}
        onChange={handleChange}
        inputProps={{ 'aria-label': 'search applications' }}
        sx={{ fontSize: 13, flex: 1 }}
      />
    </Box>
  )
}

function PersonaSwitcher() {
  const { persona, setPersona } = useDashboardStore()
  return (
    <Box display="flex" alignItems="center" gap={1} ml={1}>
      <Tooltip title="Jason Baklavas — Portfolio Owner" arrow>
        <Avatar
          onClick={() => setPersona('portfolio-owner')}
          sx={{
            width: 30,
            height: 30,
            fontSize: 12,
            fontWeight: 700,
            bgcolor: persona === 'portfolio-owner' ? '#1565C0' : '#BDBDBD',
            cursor: 'pointer',
            outline: persona === 'portfolio-owner' ? '2px solid #1565C0' : '2px solid transparent',
            outlineOffset: '1px',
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
            width: 30,
            height: 30,
            fontSize: 12,
            fontWeight: 700,
            bgcolor: persona === 'application-owner' ? '#7C3AED' : '#BDBDBD',
            cursor: 'pointer',
            outline: persona === 'application-owner' ? '2px solid #7C3AED' : '2px solid transparent',
            outlineOffset: '1px',
            transition: 'all 0.15s',
          }}
        >
          LP
        </Avatar>
      </Tooltip>
    </Box>
  )
}

export function TopNav() {
  const navigate = useNavigate()
  const location = useLocation()
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const [drawerOpen, setDrawerOpen] = useState(false)

  const isActive = (path: string) => location.pathname.startsWith(path)

  return (
    <>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          bgcolor: '#fff',
          borderBottom: '1px solid',
          borderColor: 'divider',
          zIndex: theme.zIndex.appBar,
        }}
      >
        <Toolbar
          sx={{
            minHeight: `${TOPBAR_HEIGHT}px !important`,
            px: { xs: 2, md: 3 },
          }}
        >
          {/* Mobile hamburger */}
          {isMobile && (
            <IconButton
              size="small"
              onClick={() => setDrawerOpen(true)}
              sx={{ color: 'text.secondary', mr: 1 }}
            >
              <MenuIcon fontSize="small" />
            </IconButton>
          )}

          {/* Logo */}
          <DevGridLogo onClick={() => navigate('/portfolio')} />

          {/* Nav items — hidden on mobile */}
          {!isMobile && (
            <Box display="flex" gap={0.5}>
              {NAV_ITEMS.map((item) => (
                <Button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  disableRipple
                  sx={{
                    color: isActive(item.path) ? 'primary.main' : 'text.secondary',
                    fontWeight: isActive(item.path) ? 600 : 400,
                    fontSize: 14,
                    textTransform: 'none',
                    px: 1.5,
                    minWidth: 0,
                    borderRadius: 1,
                    '&:hover': {
                      bgcolor: 'grey.100',
                      color: isActive(item.path) ? 'primary.main' : 'text.primary',
                    },
                  }}
                >
                  {item.label}
                </Button>
              ))}
            </Box>
          )}

          {/* Global search */}
          {!isMobile && <GlobalSearch />}

          <Box flexGrow={1} />

          {/* Time range control */}
          <GlobalTimeRangeControl />

          {/* Thin divider */}
          <Box sx={{ width: '1px', height: 22, bgcolor: 'divider', mx: 1.5 }} />

          {/* Persona switcher */}
          <PersonaSwitcher />
        </Toolbar>
      </AppBar>

      {/* Mobile slide-out drawer */}
      <Drawer
        anchor="left"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{ sx: { width: 220 } }}
      >
        <Box px={2} pt={2} pb={1}>
          <DevGridLogo onClick={() => { navigate('/portfolio'); setDrawerOpen(false) }} />
        </Box>
        <List dense>
          {NAV_ITEMS.map((item) => (
            <ListItemButton
              key={item.path}
              selected={isActive(item.path)}
              onClick={() => { navigate(item.path); setDrawerOpen(false) }}
            >
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ fontSize: 14 }}
              />
            </ListItemButton>
          ))}
        </List>
      </Drawer>
    </>
  )
}
