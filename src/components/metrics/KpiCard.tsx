import {
  Box,
  Card,
  CardActionArea,
  Skeleton,
  Tooltip,
  Typography,
} from '@mui/material'
import TrendingUpIcon from '@mui/icons-material/TrendingUp'
import TrendingDownIcon from '@mui/icons-material/TrendingDown'
import TrendingFlatIcon from '@mui/icons-material/TrendingFlat'
import type { ReactNode } from 'react'
import type { HealthStatus, Trend } from '../../types'
import { HEALTH_COLORS, HEALTH_BG_COLORS } from '../../utils/statusHelpers'

// ─── Trend Indicator ──────────────────────────────────────────────────────────

interface TrendIndicatorProps {
  trend: Trend
  label?: string
  /** If true, an upward trend is bad (e.g. more vulns = worse) */
  isPositiveWhenDown?: boolean
}

export function TrendIndicator({ trend, label, isPositiveWhenDown }: TrendIndicatorProps) {
  let color = '#757575' // stable → grey
  let Icon = TrendingFlatIcon

  if (trend === 'up') {
    color = isPositiveWhenDown ? '#C62828' : '#2E7D32'
    Icon = TrendingUpIcon
  } else if (trend === 'down') {
    color = isPositiveWhenDown ? '#2E7D32' : '#C62828'
    Icon = TrendingDownIcon
  }

  return (
    <Box display="flex" alignItems="center" gap={0.25}>
      <Icon sx={{ fontSize: 16, color }} />
      {label && (
        <Typography variant="caption" sx={{ color, fontWeight: 600 }}>
          {label}
        </Typography>
      )}
    </Box>
  )
}

// ─── KpiCard ──────────────────────────────────────────────────────────────────

export interface KpiCardProps {
  title: string
  primaryValue: string | number
  primaryLabel?: string
  status: HealthStatus
  trend?: Trend
  trendLabel?: string
  /** If true, down trend is good (e.g. fewer vulns is better) */
  trendIsPositiveWhenDown?: boolean
  icon?: ReactNode
  onClick?: () => void
  loading?: boolean
  children?: ReactNode
  tooltip?: string
}

export function KpiCard({
  title,
  primaryValue,
  primaryLabel,
  status,
  trend,
  trendLabel,
  trendIsPositiveWhenDown = false,
  icon,
  onClick,
  loading = false,
  children,
  tooltip,
}: KpiCardProps) {
  const borderColor = HEALTH_COLORS[status]
  const bgColor = status === 'critical' || status === 'warning' ? HEALTH_BG_COLORS[status] : undefined

  const content = (
    <Box
      sx={{
        p: 2.5,
        borderLeft: `4px solid ${borderColor}`,
        bgcolor: bgColor,
        minHeight: 140,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
      }}
    >
      {/* Header */}
      <Box display="flex" alignItems="center" justifyContent="space-between">
        <Typography
          variant="overline"
          sx={{ color: 'text.secondary', lineHeight: 1.4, fontWeight: 600 }}
        >
          {title}
        </Typography>
        {icon && (
          <Box sx={{ color: borderColor, display: 'flex' }}>{icon}</Box>
        )}
      </Box>

      {/* Primary value */}
      {loading ? (
        <Skeleton variant="text" width={80} height={48} />
      ) : (
        <Box display="flex" alignItems="baseline" gap={1}>
          <Typography variant="h4" sx={{ fontWeight: 700, color: borderColor, lineHeight: 1 }}>
            {primaryValue}
          </Typography>
          {primaryLabel && (
            <Typography variant="body2" color="text.secondary">
              {primaryLabel}
            </Typography>
          )}
        </Box>
      )}

      {/* Trend */}
      {trend && !loading && (
        <TrendIndicator
          trend={trend}
          label={trendLabel}
          isPositiveWhenDown={trendIsPositiveWhenDown}
        />
      )}

      {/* Domain-specific children */}
      {!loading && children && (
        <Box mt={0.5} display="flex" flexDirection="column" gap={0.5}>
          {children}
        </Box>
      )}
    </Box>
  )

  const card = (
    <Card sx={{ overflow: 'hidden' }}>
      {onClick ? (
        <CardActionArea onClick={onClick} sx={{ display: 'block' }}>
          {content}
        </CardActionArea>
      ) : (
        content
      )}
    </Card>
  )

  if (tooltip) {
    return <Tooltip title={tooltip} placement="top" arrow>{card}</Tooltip>
  }
  return card
}
