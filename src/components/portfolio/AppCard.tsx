import {
  Box,
  Card,
  CardActionArea,
  Chip,
  LinearProgress,
  Typography,
} from '@mui/material'
import { useNavigate } from 'react-router-dom'
import type { ApplicationSummary, Trend } from '../../types'
import {
  aggregateTrend,
  HEALTH_COLORS,
  healthToChipColor,
  scoreToHealth,
} from '../../utils/statusHelpers'

function derivedScoreTrend(s: ApplicationSummary): Trend {
  const invert = (t: Trend): Trend => t === 'up' ? 'down' : t === 'down' ? 'up' : 'stable'
  return aggregateTrend([
    invert(s.vulnTrend),
    invert(s.incidentTrend),
    invert(s.eolTrend),
    s.journeyTrend,
    invert(s.exceptionTrend),
    invert(s.changeTrend),
  ])
}

interface MiniMetricProps {
  label: string
  value: string | number
  isAlert?: boolean
}

function MiniMetric({ label, value, isAlert }: MiniMetricProps) {
  return (
    <Box>
      <Typography
        variant="caption"
        sx={{ color: 'text.secondary', display: 'block', lineHeight: 1.3 }}
      >
        {label}
      </Typography>
      <Typography
        variant="body2"
        sx={{
          fontWeight: 700,
          color: isAlert ? 'error.main' : 'text.primary',
        }}
      >
        {value}
      </Typography>
    </Box>
  )
}

function ScoreBar({ score }: { score: number }) {
  const color =
    score >= 80 ? '#2E7D32' : score >= 60 ? '#E65100' : '#C62828'
  return (
    <LinearProgress
      variant="determinate"
      value={score}
      sx={{
        height: 6,
        borderRadius: 3,
        bgcolor: 'grey.200',
        '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 3 },
      }}
    />
  )
}

interface AppCardProps {
  summary: ApplicationSummary
}

export function AppCard({ summary }: AppCardProps) {
  const navigate = useNavigate()
  const borderColor = HEALTH_COLORS[summary.healthStatus]
  const health = scoreToHealth(summary.overallScore)
  const scoreTrend = derivedScoreTrend(summary)

  return (
    <Card
      sx={{
        overflow: 'hidden',
        transition: 'box-shadow 0.2s, transform 0.2s',
        '&:hover': { boxShadow: 6, transform: 'translateY(-2px)' },
      }}
    >
      <CardActionArea
        onClick={() => navigate(`/application/${summary.id}`)}
        sx={{ display: 'block' }}
      >
        <Box sx={{ borderLeft: `4px solid ${borderColor}`, p: 2 }}>
          {/* Header */}
          <Box
            display="flex"
            alignItems="flex-start"
            justifyContent="space-between"
            mb={0.5}
          >
            <Typography
              variant="subtitle2"
              sx={{ fontWeight: 700, flexGrow: 1, mr: 1 }}
              noWrap
            >
              {summary.name}
            </Typography>
            <Chip
              label={summary.healthStatus}
              color={healthToChipColor(summary.healthStatus)}
              size="small"
              sx={{ fontSize: 10, height: 20, flexShrink: 0 }}
            />
          </Box>

          <Typography variant="caption" color="text.secondary">
            {summary.owner}
          </Typography>

          {/* Score */}
          <Box mt={1.5} mb={1}>
            <Box
              display="flex"
              alignItems="center"
              justifyContent="space-between"
              mb={0.5}
            >
              <Typography variant="caption" color="text.secondary">
                Overall Score
              </Typography>
              <Box display="flex" alignItems="center" gap={0.5}>
                <Typography
                  variant="caption"
                  sx={{ fontWeight: 700, color: HEALTH_COLORS[health] }}
                >
                  {summary.overallScore}
                </Typography>
                {scoreTrend !== 'stable' && (
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 700,
                      color: scoreTrend === 'up' ? '#2E7D32' : '#C62828',
                      lineHeight: 1,
                    }}
                  >
                    {scoreTrend === 'up' ? '↑' : '↓'}
                  </Typography>
                )}
              </Box>
            </Box>
            <ScoreBar score={summary.overallScore} />
          </Box>

          {/* 2×2 mini metric grid */}
          <Box
            display="grid"
            gridTemplateColumns="1fr 1fr"
            gap={1}
            mt={1.5}
          >
            <MiniMetric
              label="Crit Vulns / SLA"
              value={summary.criticalVulnsOutsideSLA}
              isAlert={summary.criticalVulnsOutsideSLA > 0}
            />
            <MiniMetric
              label="P1 Incidents"
              value={summary.p1Incidents}
              isAlert={summary.p1Incidents > 0}
            />
            <MiniMetric
              label="EOL Expired"
              value={summary.eolExpired}
              isAlert={summary.eolExpired > 0}
            />
            <MiniMetric
              label="Journey Score"
              value={summary.journeyScore}
            />
          </Box>
        </Box>
      </CardActionArea>
    </Card>
  )
}
