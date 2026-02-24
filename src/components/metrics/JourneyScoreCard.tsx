import { Box, Typography } from '@mui/material'
import RouteIcon from '@mui/icons-material/Route'
import type { JourneyScoreMetric } from '../../types'
import { KpiCard, TrendIndicator } from './KpiCard'
import { scoreToHealth } from '../../utils/statusHelpers'

function scorePillColor(score: number): string {
  if (score >= 80) return '#2E7D32'
  if (score >= 60) return '#E65100'
  return '#C62828'
}

interface JourneyScoreCardProps {
  metric: JourneyScoreMetric
  loading?: boolean
  onClick?: () => void
}

export function JourneyScoreCard({ metric, loading, onClick }: JourneyScoreCardProps) {
  const status = scoreToHealth(metric.overallScore)

  return (
    <KpiCard
      title="Journey Score"
      primaryValue={`${metric.overallScore}`}
      primaryLabel="/ 100"
      status={status}
      trend={metric.trend}
      trendLabel="30d"
      icon={<RouteIcon fontSize="small" />}
      loading={loading}
      onClick={onClick}
    >
      {metric.journeys.map((journey) => (
        <Box
          key={journey.journeyId}
          display="flex"
          alignItems="center"
          justifyContent="space-between"
          gap={0.5}
        >
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ flexGrow: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
          >
            {journey.journeyName}
          </Typography>
          <Box
            sx={{
              bgcolor: scorePillColor(journey.score),
              color: '#fff',
              borderRadius: 1,
              px: 0.75,
              py: 0.1,
              fontSize: 11,
              fontWeight: 700,
              minWidth: 28,
              textAlign: 'center',
            }}
          >
            {journey.score}
          </Box>
          <TrendIndicator trend={journey.trend} />
        </Box>
      ))}
    </KpiCard>
  )
}
