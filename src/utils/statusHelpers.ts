import type { Application, HealthStatus, Severity, TimeRange, TimeSeriesPoint, Trend, VulnerabilityMetric, ApplicationSummary } from '../types'

// ─── Color Constants ──────────────────────────────────────────────────────────

export const HEALTH_COLORS: Record<HealthStatus, string> = {
  healthy: '#2E7D32',   // green[800]
  warning: '#E65100',   // orange[900]
  critical: '#C62828',  // red[900]
  unknown: '#616161',   // grey[700]
}

export const HEALTH_BG_COLORS: Record<HealthStatus, string> = {
  healthy: '#E8F5E9',
  warning: '#FFF3E0',
  critical: '#FFEBEE',
  unknown: '#F5F5F5',
}

export const SEVERITY_COLORS: Record<Severity, string> = {
  critical: '#C62828',
  high: '#E65100',
  medium: '#F57F17',
  low: '#1565C0',
}

// ─── Health ───────────────────────────────────────────────────────────────────

export function scoreToHealth(score: number): HealthStatus {
  if (score >= 80) return 'healthy'
  if (score >= 60) return 'warning'
  return 'critical'
}

export function healthToChipColor(
  status: HealthStatus,
): 'success' | 'warning' | 'error' | 'default' {
  switch (status) {
    case 'healthy':
      return 'success'
    case 'warning':
      return 'warning'
    case 'critical':
      return 'error'
    default:
      return 'default'
  }
}

// ─── SLA Breach Logic ─────────────────────────────────────────────────────────

/**
 * Implements the key product insight: 5 criticals outside SLA > 10,000 lows within SLA.
 * Returns the worst SLA breach with its count, or null if no breaches.
 */
export function getWorstSLABreach(
  metric: VulnerabilityMetric,
): { severity: Severity; count: number } | null {
  const order: Severity[] = ['critical', 'high', 'medium', 'low']
  for (const sev of order) {
    const bucket = metric.bySeverity.find((b) => b.severity === sev)
    if (bucket && bucket.outsideSLA > 0) {
      return { severity: sev, count: bucket.outsideSLA }
    }
  }
  return null
}

// ─── Formatting ───────────────────────────────────────────────────────────────

export function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`
  return String(n)
}

export function formatScore(score: number): string {
  return score.toFixed(0)
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`
}

export function formatHours(h: number): string {
  if (h < 1) return `${Math.round(h * 60)}m`
  if (h < 24) return `${h.toFixed(1)}h`
  const days = Math.floor(h / 24)
  const remainder = h % 24
  return remainder > 0 ? `${days}d ${remainder.toFixed(0)}h` : `${days}d`
}

// ─── Per-dimension health (for Risk Heatmap) ──────────────────────────────────

export function getVulnHealth(s: ApplicationSummary): HealthStatus {
  if (s.criticalVulnsOutsideSLA > 0) return 'critical'
  if (s.totalVulns > 50) return 'warning'
  return 'healthy'
}

export function getIncidentHealth(s: ApplicationSummary): HealthStatus {
  if (s.p1Incidents > 0) return 'critical'
  if (s.openIncidents > 3) return 'warning'
  return 'healthy'
}

export function getEolHealth(s: ApplicationSummary): HealthStatus {
  if (s.eolExpired > 0) return 'critical'
  if (s.eolExpiringIn90d > 0) return 'warning'
  return 'healthy'
}

export function getJourneyHealth(s: ApplicationSummary): HealthStatus {
  return scoreToHealth(s.journeyScore)
}

export function getExceptionHealth(s: ApplicationSummary): HealthStatus {
  if (s.overdueExceptions > 0) return 'critical'
  if (s.openExceptions > 3) return 'warning'
  return 'healthy'
}

export function getChangeHealth(s: ApplicationSummary): HealthStatus {
  if (s.changeFailureRate > 20) return 'critical'
  if (s.changeFailureRate > 10) return 'warning'
  return 'healthy'
}

// ─── Aggregate portfolio helpers ──────────────────────────────────────────────

export function aggregateCriticalVulns(summaries: ApplicationSummary[]): number {
  return summaries.reduce((sum, s) => sum + s.criticalVulnsOutsideSLA, 0)
}

export function aggregateP1Incidents(summaries: ApplicationSummary[]): number {
  return summaries.reduce((sum, s) => sum + s.p1Incidents, 0)
}

export function aggregateEolExpired(summaries: ApplicationSummary[]): number {
  return summaries.reduce((sum, s) => sum + s.eolExpired, 0)
}

export function averageJourneyScore(summaries: ApplicationSummary[]): number {
  if (summaries.length === 0) return 0
  return Math.round(
    summaries.reduce((sum, s) => sum + s.journeyScore, 0) / summaries.length,
  )
}

// ─── Trend aggregation ────────────────────────────────────────────────────────

/** Majority-wins aggregation of trend directions across multiple apps. */
export function aggregateTrend(trends: Trend[]): Trend {
  const ups   = trends.filter(t => t === 'up').length
  const downs = trends.filter(t => t === 'down').length
  if (ups > downs) return 'up'
  if (downs > ups) return 'down'
  return 'stable'
}

// ─── Time range helpers ───────────────────────────────────────────────────────

export function timeRangeToDays(range: TimeRange): number {
  switch (range) {
    case '7d':  return 7
    case '30d': return 30
    case '90d': return 90
    case '6m':  return 180
    case '1y':  return 365
  }
}

export function timeRangeToLabel(range: TimeRange): string {
  switch (range) {
    case '7d':  return 'Last 7 days'
    case '30d': return 'Last 30 days'
    case '90d': return 'Last 90 days'
    case '6m':  return 'Last 6 months'
    case '1y':  return 'Last year'
  }
}

// ─── Portfolio score history ───────────────────────────────────────────────────

/** Averages journeyScores.history across all apps per date, sliced to the given time range. */
export function computePortfolioScoreHistory(
  apps: Application[],
  timeRange: TimeRange,
): TimeSeriesPoint[] {
  if (apps.length === 0) return []
  const days = timeRangeToDays(timeRange)
  const histories = apps.map(a => a.journeyScores.history.slice(-days))
  const len = histories[0].length
  return Array.from({ length: len }, (_, i) => ({
    date: histories[0][i].date,
    value: Math.round(histories.reduce((sum, h) => sum + h[i].value, 0) / apps.length),
  }))
}
