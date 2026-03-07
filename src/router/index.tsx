import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { Box, CircularProgress } from '@mui/material'
import { AppShell } from '../components/layout/AppShell'

const PortfolioOverview   = lazy(() => import('../pages/PortfolioOverview'))
const ApplicationOverview = lazy(() => import('../pages/ApplicationOverview'))
const Reports             = lazy(() => import('../pages/Reports'))
const AppComparison       = lazy(() => import('../pages/AppComparison'))

function PageLoader() {
  return (
    <Box
      display="flex"
      alignItems="center"
      justifyContent="center"
      minHeight="50vh"
    >
      <CircularProgress />
    </Box>
  )
}

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: '/', element: <Navigate to="/portfolio" replace /> },
      {
        path: '/portfolio',
        element: (
          <Suspense fallback={<PageLoader />}>
            <PortfolioOverview />
          </Suspense>
        ),
      },
      {
        path: '/application/:appId',
        element: (
          <Suspense fallback={<PageLoader />}>
            <ApplicationOverview />
          </Suspense>
        ),
      },
      {
        path: '/reports',
        element: (
          <Suspense fallback={<PageLoader />}>
            <Reports />
          </Suspense>
        ),
      },
      {
        path: '/compare',
        element: (
          <Suspense fallback={<PageLoader />}>
            <AppComparison />
          </Suspense>
        ),
      },
      { path: '*', element: <Navigate to="/portfolio" replace /> },
    ],
  },
])
