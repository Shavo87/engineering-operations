import { useQuery } from '@tanstack/react-query'
import {
  MOCK_APPLICATIONS,
  MOCK_PORTFOLIO,
} from '../data/mockData'
import type { Application, ApplicationSummary, Portfolio, TimeRange, TimeSeriesPoint, Trend } from '../types'
import { useDashboardStore } from '../store/dashboardStore'
import { timeRangeToDays } from '../utils/statusHelpers'

// ─── Internal helpers ─────────────────────────────────────────────────────────

const delay = (ms: number) => new Promise((res) => setTimeout(res, ms))

function sliceHistory<T extends TimeSeriesPoint>(history: T[], range: TimeRange): T[] {
  const days = timeRangeToDays(range)
  return history.slice(-Math.min(days, history.length))
}

/** Compare first-half avg vs second-half avg of the window to derive trend. */
function computeTrend(history: TimeSeriesPoint[]): Trend {
  if (history.length < 4) return 'stable'
  const mid = Math.floor(history.length / 2)
  const avg1 = history.slice(0, mid).reduce((s, p) => s + p.value, 0) / mid
  const avg2 = history.slice(mid).reduce((s, p) => s + p.value, 0) / (history.length - mid)
  const ratio = (avg2 - avg1) / (avg1 || 1)
  if (ratio > 0.05) return 'up'
  if (ratio < -0.05) return 'down'
  return 'stable'
}

/** Filter all history arrays to the selected window and recompute trends. */
function applyTimeRange(app: Application, range: TimeRange): Application {
  const vulnHistory = sliceHistory(app.vulnerabilities.history, range)
  const incHistory  = sliceHistory(app.incidents.history, range)
  const eolHistory  = sliceHistory(app.endOfLife.history, range)
  const jnyHistory  = sliceHistory(app.journeyScores.history, range)
  const excHistory  = sliceHistory(app.exceptions.history, range)
  const defHistory  = sliceHistory(app.defects.history, range)
  const days        = timeRangeToDays(range)
  const chgHistory  = app.changes.history.slice(-Math.min(days, app.changes.history.length))

  return {
    ...app,
    vulnerabilities: {
      ...app.vulnerabilities,
      history: vulnHistory,
      trend: computeTrend(vulnHistory),
    },
    incidents: {
      ...app.incidents,
      history: incHistory,
      trend: computeTrend(incHistory),
    },
    endOfLife: {
      ...app.endOfLife,
      history: eolHistory,
      trend: computeTrend(eolHistory),
    },
    journeyScores: {
      ...app.journeyScores,
      history: jnyHistory,
      trend: computeTrend(jnyHistory),
      journeys: app.journeyScores.journeys.map((j) => {
        const jh = sliceHistory(j.history, range)
        return { ...j, history: jh, trend: computeTrend(jh) }
      }),
    },
    exceptions: {
      ...app.exceptions,
      history: excHistory,
      trend: computeTrend(excHistory),
    },
    defects: {
      ...app.defects,
      history: defHistory,
      trend: computeTrend(defHistory),
    },
    changes: {
      ...app.changes,
      history: chgHistory,
    },
  }
}

function appToSummary(app: Application): ApplicationSummary {
  return {
    id: app.id,
    name: app.name,
    owner: app.owner,
    healthStatus: app.healthStatus,
    overallScore: app.overallScore,
    criticalVulnsOutsideSLA: app.vulnerabilities.criticalOutsideSLA,
    totalVulns: app.vulnerabilities.totalCount,
    vulnTrend: app.vulnerabilities.trend,
    openIncidents: app.incidents.openCount,
    p1Incidents: app.incidents.p1Count,
    incidentTrend: app.incidents.trend,
    eolTotal: app.endOfLife.totalCount,
    eolExpired: app.endOfLife.expiredCount,
    eolExpiringIn90d: app.endOfLife.expiringWithin90Days,
    eolTrend: app.endOfLife.trend,
    journeyScore: app.journeyScores.overallScore,
    journeyTrend: app.journeyScores.trend,
    openExceptions: app.exceptions.openCount,
    overdueExceptions: app.exceptions.overdueCount,
    exceptionTrend: app.exceptions.trend,
    changeFailureRate: app.changes.failureRate,
    changeTrend: app.changes.trend,
  }
}

// ─── Public hooks ─────────────────────────────────────────────────────────────

export function useApplication(appId: string, options?: { enabled?: boolean }) {
  const timeRange = useDashboardStore((s) => s.filters.timeRange)

  return useQuery<Application>({
    queryKey: ['application', appId, timeRange],
    queryFn: async () => {
      await delay(300 + Math.random() * 100)
      const app = MOCK_APPLICATIONS.find((a) => a.id === appId)
      if (!app) throw new Error(`Application ${appId} not found`)
      return applyTimeRange(app, timeRange)
    },
    staleTime: 5 * 60 * 1000,
    enabled: options?.enabled ?? true,
  })
}

export function useApplicationSummaries() {
  const timeRange = useDashboardStore((s) => s.filters.timeRange)

  return useQuery<ApplicationSummary[]>({
    queryKey: ['applicationSummaries', timeRange],
    queryFn: async () => {
      await delay(350 + Math.random() * 100)
      return MOCK_APPLICATIONS.map((app) => appToSummary(applyTimeRange(app, timeRange)))
    },
    staleTime: 5 * 60 * 1000,
  })
}

export function usePortfolio(portfolioId: string) {
  const timeRange = useDashboardStore((s) => s.filters.timeRange)

  return useQuery<Portfolio>({
    queryKey: ['portfolio', portfolioId, timeRange],
    queryFn: async () => {
      await delay(300 + Math.random() * 100)
      if (MOCK_PORTFOLIO.id !== portfolioId) {
        throw new Error(`Portfolio ${portfolioId} not found`)
      }
      const filteredApps = MOCK_APPLICATIONS.map((app) => applyTimeRange(app, timeRange))
      return { ...MOCK_PORTFOLIO, applications: filteredApps }
    },
    staleTime: 5 * 60 * 1000,
  })
}
