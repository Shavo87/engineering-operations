import { Box } from '@mui/material'
import { Outlet } from 'react-router-dom'
import { TopNav, TOPBAR_HEIGHT } from './TopNav'

export function AppShell() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <TopNav />
      <Box
        component="main"
        sx={{
          mt: `${TOPBAR_HEIGHT}px`,
          minHeight: `calc(100vh - ${TOPBAR_HEIGHT}px)`,
          bgcolor: 'background.default',
          px: { xs: 2, sm: 3, md: 4 },
          py: { xs: 2.5, md: 3 },
          // Max width keeps wide screens comfortable
          maxWidth: 1440,
          width: '100%',
          mx: 'auto',
        }}
      >
        <Outlet />
      </Box>
    </Box>
  )
}
