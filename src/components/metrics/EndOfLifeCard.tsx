import { Box, Link, Typography } from '@mui/material'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import type { EndOfLifeMetric } from '../../types'
import { KpiCard } from './KpiCard'

interface EndOfLifeCardProps {
  metric: EndOfLifeMetric
  loading?: boolean
  onClick?: () => void
}

export function EndOfLifeCard({ metric, loading, onClick }: EndOfLifeCardProps) {
  const status =
    metric.expiredCount > 0
      ? 'critical'
      : metric.expiringWithin90Days > 0
        ? 'warning'
        : 'healthy'

  return (
    <KpiCard
      title="End of Life"
      primaryValue={metric.totalCount}
      primaryLabel="items"
      status={status}
      trend={metric.trend}
      trendLabel="30d"
      trendIsPositiveWhenDown
      icon={<WarningAmberIcon fontSize="small" />}
      loading={loading}
      onClick={onClick}
    >
      {metric.expiredCount > 0 && (
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Typography variant="caption" sx={{ color: '#C62828', fontWeight: 700 }}>
            Already expired
          </Typography>
          <Typography variant="caption" sx={{ color: '#C62828', fontWeight: 700 }}>
            {metric.expiredCount}
          </Typography>
        </Box>
      )}

      {metric.expiringWithin90Days > 0 && (
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Typography variant="caption" sx={{ color: '#E65100', fontWeight: 600 }}>
            Expiring in 90d
          </Typography>
          <Typography variant="caption" sx={{ color: '#E65100', fontWeight: 600 }}>
            {metric.expiringWithin90Days}
          </Typography>
        </Box>
      )}

      <Box display="flex" alignItems="center" justifyContent="space-between">
        <Typography variant="caption" color="text.secondary">
          VMs
        </Typography>
        <Typography variant="caption" sx={{ fontWeight: 600 }}>
          {metric.vmCount}
        </Typography>
      </Box>

      <Box display="flex" alignItems="center" justifyContent="space-between">
        <Typography variant="caption" color="text.secondary">
          Software
        </Typography>
        <Typography variant="caption" sx={{ fontWeight: 600 }}>
          {metric.softwareCount}
        </Typography>
      </Box>

      {metric.jiraUrl && (
        <Box display="flex" justifyContent="flex-end" mt={0.5}>
          <Link
            href={metric.jiraUrl}
            target="_blank"
            rel="noopener noreferrer"
            underline="hover"
            sx={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 0.25, color: 'primary.main' }}
          >
            View in Jira
            <OpenInNewIcon sx={{ fontSize: 11 }} />
          </Link>
        </Box>
      )}
    </KpiCard>
  )
}
