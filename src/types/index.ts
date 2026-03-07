// ─── Primitives ──────────────────────────────────────────────────────────────

export type Severity = 'critical' | 'high' | 'medium' | 'low'
export type HealthStatus = 'healthy' | 'warning' | 'critical' | 'unknown'
export type Trend = 'up' | 'down' | 'stable'
export type TimeRange = '7d' | '30d' | '90d' | '6m' | '1y'
export type Persona = 'portfolio-owner' | 'application-owner'

export interface TimeSeriesPoint {
  date: string // ISO date string e.g. "2026-01-15"
  value: number
}

// ─── Vulnerability ────────────────────────────────────────────────────────────

export interface VulnSLABucket {
  severity: Severity
  total: number
  outsideSLA: number
  withinSLA: number
}

export interface VulnerabilityMetric {
  totalCount: number
  bySeverity: VulnSLABucket[]
  worstSLABreachSeverity: Severity | null
  criticalOutsideSLA: number
  trend: Trend
  history: TimeSeriesPoint[]
  jiraUrl?: string
}

// ─── Incidents ────────────────────────────────────────────────────────────────

export interface IncidentMetric {
  openCount: number
  p1Count: number
  p2Count: number
  mttr: number // hours
  trend: Trend
  history: TimeSeriesPoint[]
  jiraUrl?: string
}

// ─── End of Life ──────────────────────────────────────────────────────────────

export interface EndOfLifeMetric {
  totalCount: number
  vmCount: number
  softwareCount: number
  expiredCount: number
  expiringWithin90Days: number
  trend: Trend
  history: TimeSeriesPoint[]
  jiraUrl?: string
}

// ─── Journey Scores ───────────────────────────────────────────────────────────

export interface JourneyScore {
  journeyId: string
  journeyName: string
  score: number // 0–100
  trend: Trend
  history: TimeSeriesPoint[]
}

export interface JourneyScoreMetric {
  overallScore: number // 0–100
  journeys: JourneyScore[]
  trend: Trend
  history: TimeSeriesPoint[]
}

// ─── Defects ──────────────────────────────────────────────────────────────────

export interface DefectBucket {
  priority: 'P1' | 'P2' | 'P3' | 'P4'
  total: number
  outsideSLA: number
}

export interface DefectMetric {
  available: boolean
  totalCount: number
  byPriority: DefectBucket[]
  trend: Trend
  history: TimeSeriesPoint[]
}

// ─── Archer Exceptions ────────────────────────────────────────────────────────

export interface ArcherExceptionBucket {
  riskLevel: 'high' | 'medium' | 'low'
  count: number
  overdueCount: number
}

export interface ArcherExceptionMetric {
  openCount: number
  overdueCount: number
  approachingDueCount: number
  byRiskLevel: ArcherExceptionBucket[]
  trend: Trend
  history: TimeSeriesPoint[]
  archerUrl?: string
}

// ─── Change / DORA ────────────────────────────────────────────────────────────

export interface ChangeEvent {
  id: string
  timestamp: string // ISO datetime e.g. "2026-02-25T14:32:00Z"
  type: 'deployment' | 'rollback' | 'hotfix' | 'config-change'
  title: string
  status: 'success' | 'failed'
  author: string
  jiraRef?: string
}

export interface ChangeMetric {
  deployCount: number
  mtr: number // mean time to restore (hours)
  failureRate: number // 0–100 percent
  leadTime: number // hours average
  trend: Trend
  history: Array<{
    date: string
    mtr: number
    failureRate: number
    deployCount: number
  }>
  events: ChangeEvent[]
}

// ─── Resiliency / Observability (placeholders) ────────────────────────────────

export interface ResiliencyMetric {
  available: false
}

export interface ObservabilityMetric {
  available: false
}

// ─── Application ──────────────────────────────────────────────────────────────

export interface Application {
  id: string
  name: string
  owner: string
  portfolioId: string
  healthStatus: HealthStatus
  overallScore: number // 0–100
  lastUpdated: string // ISO date string
  vulnerabilities: VulnerabilityMetric
  incidents: IncidentMetric
  endOfLife: EndOfLifeMetric
  journeyScores: JourneyScoreMetric
  defects: DefectMetric
  exceptions: ArcherExceptionMetric
  changes: ChangeMetric
  resiliency: ResiliencyMetric
  observability: ObservabilityMetric
}

// ─── Portfolio ────────────────────────────────────────────────────────────────

export interface Portfolio {
  id: string
  name: string
  owner: string
  applications: Application[]
  aggregateHealthStatus: HealthStatus
  aggregateScore: number
}

// ─── Application Summary (lightweight, for portfolio grid cards) ──────────────

export interface ApplicationSummary {
  id: string
  name: string
  owner: string
  healthStatus: HealthStatus
  overallScore: number
  // Vulnerability
  criticalVulnsOutsideSLA: number
  totalVulns: number
  vulnTrend: Trend
  // Incidents
  openIncidents: number
  p1Incidents: number
  incidentTrend: Trend
  // End of Life
  eolTotal: number
  eolExpired: number
  eolExpiringIn90d: number
  eolTrend: Trend
  // Journey Score
  journeyScore: number
  journeyTrend: Trend
  // Exceptions
  openExceptions: number
  overdueExceptions: number
  exceptionTrend: Trend
  // Change
  changeFailureRate: number
  changeTrend: Trend
}

// ─── Dashboard Filters ────────────────────────────────────────────────────────

export type SortField =
  | 'name'
  | 'overallScore'
  | 'healthStatus'
  | 'criticalVulnsOutsideSLA'
  | 'p1Incidents'
  | 'eolExpired'
  | 'journeyScore'
  | 'overdueExceptions'
  | 'changeFailureRate'

export interface DashboardFilters {
  timeRange: TimeRange
  searchQuery: string
  sortBy: SortField
  sortDirection: 'asc' | 'desc'
}
