import { Box, Chip, Typography } from '@mui/material'
import BugReportIcon from '@mui/icons-material/BugReport'
import type { IncidentMetric } from '../../types'
import { KpiCard } from './KpiCard'
import { formatHours } from '../../utils/statusHelpers'

interface IncidentCardProps {
  metric: IncidentMetric
  loading?: boolean
  onClick?: () => void
}

export function IncidentCard({ metric, loading, onClick }: IncidentCardProps) {
  const status =
    metric.p1Count > 0 ? 'critical' : metric.openCount > 5 ? 'warning' : 'healthy'

  return (
    <KpiCard
      title="Incidents"
      primaryValue={metric.openCount}
      primaryLabel="open"
      status={status}
      trend={metric.trend}
      trendLabel="30d"
      trendIsPositiveWhenDown
      icon={<BugReportIcon fontSize="small" />}
      loading={loading}
      onClick={onClick}
    >
      <Box display="flex" alignItems="center" justifyContent="space-between">
        <Typography variant="caption" color="text.secondary">
          P1 (critical)
        </Typography>
        <Chip
          label={metric.p1Count}
          color={metric.p1Count > 0 ? 'error' : 'default'}
          size="small"
          sx={{ fontSize: 11, height: 20, fontWeight: 700 }}
        />
      </Box>

      <Box display="flex" alignItems="center" justifyContent="space-between">
        <Typography variant="caption" color="text.secondary">
          P2 (high)
        </Typography>
        <Chip
          label={metric.p2Count}
          color={metric.p2Count > 0 ? 'warning' : 'default'}
          size="small"
          sx={{ fontSize: 11, height: 20 }}
        />
      </Box>

      <Box display="flex" alignItems="center" justifyContent="space-between">
        <Typography variant="caption" color="text.secondary">
          MTTR
        </Typography>
        <Typography variant="caption" sx={{ fontWeight: 600 }}>
          {formatHours(metric.mttr)}
        </Typography>
      </Box>
    </KpiCard>
  )
}
