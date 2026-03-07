import type {
  Application,
  ApplicationSummary,
  Portfolio,
  TimeSeriesPoint,
} from '../types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

type TrendDir = 'up' | 'down' | 'stable'

/**
 * Generates 365 days of history with two distinct phases:
 *   earlyTrend  — direction for days 365–30 (the historical window)
 *   recentTrend — direction for the last 30 days
 *
 * This makes 7D vs 1Y trend arrows meaningfully different.
 * The series ends near `baseValue` regardless of trend choices.
 */
function generateTimeSeries(
  baseValue: number,
  volatility: number,
  earlyTrend: TrendDir = 'stable',
  recentTrend: TrendDir = 'stable',
  days = 365,
): TimeSeriesPoint[] {
  const RECENT_CUTOFF = 30
  const earlyDays = days - RECENT_CUTOFF

  // Per-step bias for each phase
  const earlyBias   = earlyTrend   === 'up' ?  volatility * 0.12
                    : earlyTrend   === 'down' ? -volatility * 0.12 : 0
  const recentBias  = recentTrend  === 'up' ?  volatility * 0.35
                    : recentTrend  === 'down' ? -volatility * 0.35 : 0

  // Work backwards: estimate where we need to start so we end near baseValue
  const totalDrift = earlyBias * earlyDays + recentBias * RECENT_CUTOFF
  let current = Math.max(1, baseValue - totalDrift)

  const result: TimeSeriesPoint[] = []
  const now = new Date('2026-02-25')

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now)
    date.setDate(date.getDate() - i)
    const bias = i < RECENT_CUTOFF ? recentBias : earlyBias
    current = Math.max(0, current + bias + (Math.random() - 0.5) * volatility)
    result.push({
      date: date.toISOString().split('T')[0],
      value: Math.round(current),
    })
  }
  return result
}

function generateChangeHistory(
  earlyTrend: TrendDir = 'stable',
  recentTrend: TrendDir = 'stable',
  days = 365,
) {
  const RECENT_CUTOFF = 30
  const result: Array<{ date: string; mtr: number; failureRate: number; deployCount: number }> = []
  const now = new Date('2026-02-25')

  let mtr  = 5
  let fail = 15
  let deps = 3

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now)
    date.setDate(date.getDate() - i)
    const isRecent = i < RECENT_CUTOFF
    const bias = isRecent ? recentTrend : earlyTrend

    mtr  = Math.max(0.5, mtr  + (bias === 'up' ? 0.3 : bias === 'down' ? -0.15 : 0) + (Math.random() - 0.5) * 1.5)
    fail = Math.max(0,   fail + (bias === 'up' ? 1.2 : bias === 'down' ? -0.6 : 0)  + (Math.random() - 0.5) * 5)
    deps = Math.max(0,   deps + (bias === 'up' ? -0.1 : bias === 'down' ? 0.2 : 0)  + (Math.random() - 0.5) * 1)

    result.push({
      date: date.toISOString().split('T')[0],
      mtr:         Math.round(mtr * 10) / 10,
      failureRate: Math.round(fail),
      deployCount: Math.round(deps),
    })
  }
  return result
}

// ─── Mock Applications ────────────────────────────────────────────────────────

export const MOCK_APPLICATIONS: Application[] = [
  // ── 1. Customer Portal — CRITICAL (stable history, sharp recent worsening) ──
  {
    id: 'app-001',
    name: 'Customer Portal',
    owner: 'Leslie Parish',
    portfolioId: 'portfolio-001',
    healthStatus: 'critical',
    overallScore: 34,
    lastUpdated: '2026-02-24T08:30:00Z',
    vulnerabilities: {
      totalCount: 127,
      criticalOutsideSLA: 9,
      worstSLABreachSeverity: 'critical',
      bySeverity: [
        { severity: 'critical', total: 9, outsideSLA: 9, withinSLA: 0 },
        { severity: 'high', total: 31, outsideSLA: 14, withinSLA: 17 },
        { severity: 'medium', total: 52, outsideSLA: 8, withinSLA: 44 },
        { severity: 'low', total: 35, outsideSLA: 0, withinSLA: 35 },
      ],
      trend: 'up',
      // historically stable, then sharp spike in last 30 days
      history: generateTimeSeries(100, 20, 'stable', 'up'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DCP+AND+label%3Dvulnerability',
    },
    incidents: {
      openCount: 6,
      p1Count: 3,
      p2Count: 2,
      mttr: 18,
      trend: 'up',
      // was slowly improving, now escalating again
      history: generateTimeSeries(5, 3, 'down', 'up'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DCP+AND+issuetype%3DIncident',
    },
    endOfLife: {
      totalCount: 14,
      vmCount: 6,
      softwareCount: 8,
      expiredCount: 5,
      expiringWithin90Days: 4,
      trend: 'up',
      // EOL items accumulating recently
      history: generateTimeSeries(12, 3, 'stable', 'up'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DCP+AND+label%3Deol',
    },
    journeyScores: {
      overallScore: 41,
      trend: 'down',
      // consistently declining across the full year
      history: generateTimeSeries(50, 8, 'down', 'down'),
      journeys: [
        { journeyId: 'j1', journeyName: 'Login & Auth',       score: 35, trend: 'down',   history: generateTimeSeries(40, 5, 'down', 'down') },
        { journeyId: 'j2', journeyName: 'Account Management', score: 42, trend: 'down',   history: generateTimeSeries(48, 6, 'stable', 'down') },
        { journeyId: 'j3', journeyName: 'Product Browse',     score: 50, trend: 'stable', history: generateTimeSeries(50, 4, 'stable', 'stable') },
        { journeyId: 'j4', journeyName: 'Checkout',           score: 37, trend: 'down',   history: generateTimeSeries(45, 7, 'down', 'down') },
      ],
    },
    defects: {
      available: true,
      totalCount: 48,
      trend: 'up',
      // defects spiking recently
      history: generateTimeSeries(40, 10, 'stable', 'up'),
      byPriority: [
        { priority: 'P1', total: 5, outsideSLA: 5 },
        { priority: 'P2', total: 12, outsideSLA: 8 },
        { priority: 'P3', total: 18, outsideSLA: 3 },
        { priority: 'P4', total: 13, outsideSLA: 0 },
      ],
    },
    exceptions: {
      openCount: 11,
      overdueCount: 7,
      approachingDueCount: 3,
      trend: 'up',
      // exceptions accumulating in last 30 days
      history: generateTimeSeries(9, 3, 'stable', 'up'),
      byRiskLevel: [
        { riskLevel: 'high', count: 4, overdueCount: 4 },
        { riskLevel: 'medium', count: 5, overdueCount: 3 },
        { riskLevel: 'low', count: 2, overdueCount: 0 },
      ],
      archerUrl: 'https://archer.example.com/risks?app=customer-portal',
    },
    changes: {
      deployCount: 12,
      mtr: 14,
      failureRate: 28,
      leadTime: 96,
      trend: 'down',
      // change quality getting worse recently (up = worse for failure rate)
      history: generateChangeHistory('stable', 'up'),
      events: [
        { id: 'cp-1',  timestamp: '2026-02-25T09:14:00Z', type: 'deployment',    title: 'Deploy v3.2.1 — checkout-service',    status: 'failed',  author: 'Leslie Parish',  jiraRef: 'CP-4412' },
        { id: 'cp-2',  timestamp: '2026-02-25T08:52:00Z', type: 'rollback',      title: 'Rollback checkout-service to v3.2.0', status: 'success', author: 'Leslie Parish',  jiraRef: 'CP-4412' },
        { id: 'cp-3',  timestamp: '2026-02-23T14:30:00Z', type: 'hotfix',        title: 'Hotfix: null ref on guest checkout',   status: 'success', author: 'David Garcia',   jiraRef: 'CP-4398' },
        { id: 'cp-4',  timestamp: '2026-02-21T11:00:00Z', type: 'deployment',    title: 'Deploy v3.2.0 — cart-api',            status: 'failed',  author: 'Kate Simmons',   jiraRef: 'CP-4380' },
        { id: 'cp-5',  timestamp: '2026-02-21T11:45:00Z', type: 'rollback',      title: 'Rollback cart-api to v3.1.9',         status: 'success', author: 'Kate Simmons',   jiraRef: 'CP-4380' },
        { id: 'cp-6',  timestamp: '2026-02-19T16:20:00Z', type: 'deployment',    title: 'Deploy v2.8.4 — auth-service',        status: 'success', author: 'David Garcia',   jiraRef: 'CP-4361' },
        { id: 'cp-7',  timestamp: '2026-02-17T10:05:00Z', type: 'config-change', title: 'Increase session timeout to 30m',     status: 'success', author: 'Leslie Parish',  jiraRef: 'CP-4345' },
        { id: 'cp-8',  timestamp: '2026-02-13T13:40:00Z', type: 'deployment',    title: 'Deploy v3.1.9 — cart-api',            status: 'failed',  author: 'Kate Simmons',   jiraRef: 'CP-4310' },
        { id: 'cp-9',  timestamp: '2026-02-10T09:00:00Z', type: 'deployment',    title: 'Deploy v2.8.3 — auth-service',        status: 'success', author: 'David Garcia',   jiraRef: 'CP-4290' },
        { id: 'cp-10', timestamp: '2026-02-06T15:30:00Z', type: 'hotfix',        title: 'Hotfix: price rounding on checkout',  status: 'success', author: 'Leslie Parish',  jiraRef: 'CP-4271' },
      ],
    },
    resiliency: { available: false },
    observability: { available: false },
  },

  // ── 2. Payment Gateway — CRITICAL (stable, then recent spike) ───────────────
  {
    id: 'app-002',
    name: 'Payment Gateway',
    owner: 'Marcus Chen',
    portfolioId: 'portfolio-001',
    healthStatus: 'critical',
    overallScore: 42,
    lastUpdated: '2026-02-24T09:15:00Z',
    vulnerabilities: {
      totalCount: 88,
      criticalOutsideSLA: 4,
      worstSLABreachSeverity: 'critical',
      bySeverity: [
        { severity: 'critical', total: 4, outsideSLA: 4, withinSLA: 0 },
        { severity: 'high', total: 22, outsideSLA: 11, withinSLA: 11 },
        { severity: 'medium', total: 38, outsideSLA: 5, withinSLA: 33 },
        { severity: 'low', total: 24, outsideSLA: 0, withinSLA: 24 },
      ],
      trend: 'stable',
      // was stable all year, recent uptick
      history: generateTimeSeries(85, 12, 'stable', 'up'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DPGW+AND+label%3Dvulnerability',
    },
    incidents: {
      openCount: 4,
      p1Count: 1,
      p2Count: 3,
      mttr: 22,
      trend: 'stable',
      // recent escalation after stable year
      history: generateTimeSeries(4, 2, 'stable', 'up'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DPGW+AND+issuetype%3DIncident',
    },
    endOfLife: {
      totalCount: 9,
      vmCount: 4,
      softwareCount: 5,
      expiredCount: 3,
      expiringWithin90Days: 2,
      trend: 'stable',
      history: generateTimeSeries(9, 2, 'stable', 'stable'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DPGW+AND+label%3Deol',
    },
    journeyScores: {
      overallScore: 55,
      trend: 'stable',
      // stable historically but slight recent dip
      history: generateTimeSeries(55, 6, 'stable', 'down'),
      journeys: [
        { journeyId: 'j1', journeyName: 'Payment Init',  score: 60, trend: 'stable', history: generateTimeSeries(60, 4, 'stable', 'stable') },
        { journeyId: 'j2', journeyName: 'Auth & Verify', score: 52, trend: 'down',   history: generateTimeSeries(58, 5, 'stable', 'down') },
        { journeyId: 'j3', journeyName: 'Settlement',    score: 58, trend: 'stable', history: generateTimeSeries(58, 3, 'stable', 'stable') },
        { journeyId: 'j4', journeyName: 'Refunds',       score: 49, trend: 'down',   history: generateTimeSeries(55, 6, 'stable', 'down') },
      ],
    },
    defects: {
      available: true,
      totalCount: 31,
      trend: 'stable',
      history: generateTimeSeries(30, 7, 'stable', 'up'),
      byPriority: [
        { priority: 'P1', total: 3, outsideSLA: 2 },
        { priority: 'P2', total: 8, outsideSLA: 4 },
        { priority: 'P3', total: 13, outsideSLA: 1 },
        { priority: 'P4', total: 7, outsideSLA: 0 },
      ],
    },
    exceptions: {
      openCount: 8,
      overdueCount: 4,
      approachingDueCount: 2,
      trend: 'stable',
      history: generateTimeSeries(7, 2, 'stable', 'stable'),
      byRiskLevel: [
        { riskLevel: 'high', count: 3, overdueCount: 3 },
        { riskLevel: 'medium', count: 4, overdueCount: 1 },
        { riskLevel: 'low', count: 1, overdueCount: 0 },
      ],
      archerUrl: 'https://archer.example.com/risks?app=payment-gateway',
    },
    changes: {
      deployCount: 8,
      mtr: 20,
      failureRate: 22,
      leadTime: 72,
      trend: 'stable',
      history: generateChangeHistory('stable', 'up'),
      events: [
        { id: 'pgw-1',  timestamp: '2026-02-24T16:45:00Z', type: 'deployment',    title: 'Deploy v4.1.2 — payment-processor',   status: 'failed',  author: 'Marcus Chen',  jiraRef: 'PGW-2201' },
        { id: 'pgw-2',  timestamp: '2026-02-24T17:30:00Z', type: 'rollback',      title: 'Rollback payment-processor to v4.1.1', status: 'success', author: 'Marcus Chen',  jiraRef: 'PGW-2201' },
        { id: 'pgw-3',  timestamp: '2026-02-22T11:10:00Z', type: 'hotfix',        title: 'Hotfix: duplicate charge on retry',    status: 'success', author: 'Riya Patel',   jiraRef: 'PGW-2188' },
        { id: 'pgw-4',  timestamp: '2026-02-20T09:55:00Z', type: 'deployment',    title: 'Deploy v2.9.0 — fraud-detector',      status: 'success', author: 'John Wu',      jiraRef: 'PGW-2170' },
        { id: 'pgw-5',  timestamp: '2026-02-17T14:20:00Z', type: 'deployment',    title: 'Deploy v4.1.1 — payment-processor',   status: 'failed',  author: 'Riya Patel',   jiraRef: 'PGW-2155' },
        { id: 'pgw-6',  timestamp: '2026-02-15T10:30:00Z', type: 'config-change', title: 'Increase gateway timeout to 45s',     status: 'success', author: 'Marcus Chen',  jiraRef: 'PGW-2140' },
        { id: 'pgw-7',  timestamp: '2026-02-12T13:00:00Z', type: 'deployment',    title: 'Deploy v1.5.3 — gateway-api',         status: 'success', author: 'John Wu',      jiraRef: 'PGW-2118' },
        { id: 'pgw-8',  timestamp: '2026-02-08T09:15:00Z', type: 'hotfix',        title: 'Hotfix: 3DS redirect loop fix',       status: 'success', author: 'Riya Patel',   jiraRef: 'PGW-2095' },
        { id: 'pgw-9',  timestamp: '2026-02-04T16:00:00Z', type: 'deployment',    title: 'Deploy v2.8.9 — fraud-detector',      status: 'failed',  author: 'John Wu',      jiraRef: 'PGW-2070' },
        { id: 'pgw-10', timestamp: '2026-01-31T11:45:00Z', type: 'deployment',    title: 'Deploy v4.1.0 — payment-processor',   status: 'success', author: 'Marcus Chen',  jiraRef: 'PGW-2050' },
      ],
    },
    resiliency: { available: false },
    observability: { available: false },
  },

  // ── 3. Inventory Manager — WARNING (was worsening, now improving) ────────────
  {
    id: 'app-003',
    name: 'Inventory Manager',
    owner: 'Priya Sharma',
    portfolioId: 'portfolio-001',
    healthStatus: 'warning',
    overallScore: 63,
    lastUpdated: '2026-02-23T16:45:00Z',
    vulnerabilities: {
      totalCount: 54,
      criticalOutsideSLA: 0,
      worstSLABreachSeverity: 'high',
      bySeverity: [
        { severity: 'critical', total: 0, outsideSLA: 0, withinSLA: 0 },
        { severity: 'high', total: 12, outsideSLA: 5, withinSLA: 7 },
        { severity: 'medium', total: 28, outsideSLA: 3, withinSLA: 25 },
        { severity: 'low', total: 14, outsideSLA: 0, withinSLA: 14 },
      ],
      trend: 'down',
      // was climbing all year, now actively being remediated (recent drop)
      history: generateTimeSeries(60, 10, 'up', 'down'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DINV+AND+label%3Dvulnerability',
    },
    incidents: {
      openCount: 3,
      p1Count: 0,
      p2Count: 2,
      mttr: 6,
      trend: 'down',
      // was getting worse, now improving
      history: generateTimeSeries(4, 2, 'up', 'down'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DINV+AND+issuetype%3DIncident',
    },
    endOfLife: {
      totalCount: 7,
      vmCount: 3,
      softwareCount: 4,
      expiredCount: 0,
      expiringWithin90Days: 4,
      trend: 'stable',
      history: generateTimeSeries(7, 1, 'stable', 'stable'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DINV+AND+label%3Deol',
    },
    journeyScores: {
      overallScore: 68,
      trend: 'up',
      // was declining earlier, now recovering
      history: generateTimeSeries(65, 5, 'down', 'up'),
      journeys: [
        { journeyId: 'j1', journeyName: 'Stock Lookup',  score: 75, trend: 'up',     history: generateTimeSeries(70, 4, 'stable', 'up') },
        { journeyId: 'j2', journeyName: 'Receive Goods', score: 70, trend: 'stable', history: generateTimeSeries(70, 3, 'down', 'stable') },
        { journeyId: 'j3', journeyName: 'Dispatch',      score: 65, trend: 'up',     history: generateTimeSeries(62, 5, 'down', 'up') },
        { journeyId: 'j4', journeyName: 'Reporting',     score: 62, trend: 'stable', history: generateTimeSeries(62, 4, 'stable', 'stable') },
      ],
    },
    defects: {
      available: true,
      totalCount: 19,
      trend: 'down',
      history: generateTimeSeries(22, 5, 'up', 'down'),
      byPriority: [
        { priority: 'P1', total: 0, outsideSLA: 0 },
        { priority: 'P2', total: 4, outsideSLA: 2 },
        { priority: 'P3', total: 9, outsideSLA: 1 },
        { priority: 'P4', total: 6, outsideSLA: 0 },
      ],
    },
    exceptions: {
      openCount: 5,
      overdueCount: 2,
      approachingDueCount: 1,
      trend: 'down',
      history: generateTimeSeries(6, 2, 'up', 'down'),
      byRiskLevel: [
        { riskLevel: 'high', count: 1, overdueCount: 1 },
        { riskLevel: 'medium', count: 3, overdueCount: 1 },
        { riskLevel: 'low', count: 1, overdueCount: 0 },
      ],
      archerUrl: 'https://archer.example.com/risks?app=inventory-manager',
    },
    changes: {
      deployCount: 18,
      mtr: 5,
      failureRate: 11,
      leadTime: 36,
      trend: 'up',
      // was getting worse (higher failures), now improving
      history: generateChangeHistory('up', 'down'),
      events: [
        { id: 'inv-1', timestamp: '2026-02-25T10:00:00Z', type: 'deployment',    title: 'Deploy v5.3.1 — inventory-api',       status: 'success', author: 'Priya Sharma',  jiraRef: 'INV-1102' },
        { id: 'inv-2', timestamp: '2026-02-23T13:20:00Z', type: 'deployment',    title: 'Deploy v2.1.4 — warehouse-sync',      status: 'success', author: 'Miguel Torres', jiraRef: 'INV-1089' },
        { id: 'inv-3', timestamp: '2026-02-21T09:45:00Z', type: 'hotfix',        title: 'Hotfix: stock count desync fix',      status: 'success', author: 'Anna Lee',      jiraRef: 'INV-1075' },
        { id: 'inv-4', timestamp: '2026-02-18T15:30:00Z', type: 'deployment',    title: 'Deploy v5.3.0 — inventory-api',       status: 'failed',  author: 'Priya Sharma',  jiraRef: 'INV-1060' },
        { id: 'inv-5', timestamp: '2026-02-16T11:00:00Z', type: 'deployment',    title: 'Deploy v1.8.2 — reporting-service',   status: 'success', author: 'Miguel Torres', jiraRef: 'INV-1045' },
        { id: 'inv-6', timestamp: '2026-02-14T14:15:00Z', type: 'config-change', title: 'Update cache TTL to 5 minutes',       status: 'success', author: 'Anna Lee',      jiraRef: 'INV-1033' },
        { id: 'inv-7', timestamp: '2026-02-11T10:30:00Z', type: 'deployment',    title: 'Deploy v2.1.3 — warehouse-sync',      status: 'success', author: 'Priya Sharma',  jiraRef: 'INV-1018' },
        { id: 'inv-8', timestamp: '2026-02-07T09:00:00Z', type: 'deployment',    title: 'Deploy v1.8.1 — reporting-service',   status: 'failed',  author: 'Anna Lee',      jiraRef: 'INV-995'  },
        { id: 'inv-9', timestamp: '2026-02-03T13:45:00Z', type: 'deployment',    title: 'Deploy v5.2.9 — inventory-api',       status: 'success', author: 'Miguel Torres', jiraRef: 'INV-978'  },
      ],
    },
    resiliency: { available: false },
    observability: { available: false },
  },

  // ── 4. HR Platform — WARNING (slowly improving over time) ───────────────────
  {
    id: 'app-004',
    name: 'HR Platform',
    owner: 'James Okafor',
    portfolioId: 'portfolio-001',
    healthStatus: 'warning',
    overallScore: 67,
    lastUpdated: '2026-02-23T11:00:00Z',
    vulnerabilities: {
      totalCount: 41,
      criticalOutsideSLA: 0,
      worstSLABreachSeverity: 'high',
      bySeverity: [
        { severity: 'critical', total: 0, outsideSLA: 0, withinSLA: 0 },
        { severity: 'high', total: 8, outsideSLA: 3, withinSLA: 5 },
        { severity: 'medium', total: 22, outsideSLA: 2, withinSLA: 20 },
        { severity: 'low', total: 11, outsideSLA: 0, withinSLA: 11 },
      ],
      trend: 'down',
      // was higher all year, gradually coming down
      history: generateTimeSeries(45, 8, 'up', 'down'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DHR+AND+label%3Dvulnerability',
    },
    incidents: {
      openCount: 2,
      p1Count: 0,
      p2Count: 1,
      mttr: 4,
      trend: 'down',
      history: generateTimeSeries(3, 2, 'stable', 'down'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DHR+AND+issuetype%3DIncident',
    },
    endOfLife: {
      totalCount: 5,
      vmCount: 2,
      softwareCount: 3,
      expiredCount: 0,
      expiringWithin90Days: 3,
      trend: 'stable',
      history: generateTimeSeries(5, 1, 'stable', 'stable'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DHR+AND+label%3Deol',
    },
    journeyScores: {
      overallScore: 72,
      trend: 'up',
      // steady improvement over the full year
      history: generateTimeSeries(68, 5, 'stable', 'up'),
      journeys: [
        { journeyId: 'j1', journeyName: 'Onboarding',   score: 78, trend: 'up',     history: generateTimeSeries(74, 4, 'stable', 'up') },
        { journeyId: 'j2', journeyName: 'Payroll',       score: 74, trend: 'stable', history: generateTimeSeries(74, 3, 'stable', 'stable') },
        { journeyId: 'j3', journeyName: 'Leave Mgmt',   score: 70, trend: 'up',     history: generateTimeSeries(66, 5, 'stable', 'up') },
        { journeyId: 'j4', journeyName: 'Performance',  score: 66, trend: 'stable', history: generateTimeSeries(66, 4, 'down', 'stable') },
      ],
    },
    defects: {
      available: true,
      totalCount: 14,
      trend: 'down',
      history: generateTimeSeries(17, 4, 'up', 'down'),
      byPriority: [
        { priority: 'P1', total: 0, outsideSLA: 0 },
        { priority: 'P2', total: 2, outsideSLA: 1 },
        { priority: 'P3', total: 7, outsideSLA: 0 },
        { priority: 'P4', total: 5, outsideSLA: 0 },
      ],
    },
    exceptions: {
      openCount: 3,
      overdueCount: 1,
      approachingDueCount: 1,
      trend: 'stable',
      history: generateTimeSeries(3, 1, 'stable', 'stable'),
      byRiskLevel: [
        { riskLevel: 'high', count: 0, overdueCount: 0 },
        { riskLevel: 'medium', count: 2, overdueCount: 1 },
        { riskLevel: 'low', count: 1, overdueCount: 0 },
      ],
      archerUrl: 'https://archer.example.com/risks?app=hr-platform',
    },
    changes: {
      deployCount: 22,
      mtr: 3,
      failureRate: 8,
      leadTime: 24,
      trend: 'up',
      // gradually improving change quality
      history: generateChangeHistory('stable', 'down'),
      events: [
        { id: 'hr-1', timestamp: '2026-02-25T08:30:00Z', type: 'deployment',    title: 'Deploy v6.1.0 — hr-api',              status: 'success', author: 'James Okafor', jiraRef: 'HR-3301' },
        { id: 'hr-2', timestamp: '2026-02-23T11:45:00Z', type: 'deployment',    title: 'Deploy v3.4.2 — payroll-service',     status: 'success', author: 'Sara Kim',     jiraRef: 'HR-3285' },
        { id: 'hr-3', timestamp: '2026-02-21T14:00:00Z', type: 'config-change', title: 'Enable SAML SSO for EU region',       status: 'success', author: 'Tom Bradley',  jiraRef: 'HR-3270' },
        { id: 'hr-4', timestamp: '2026-02-18T10:15:00Z', type: 'deployment',    title: 'Deploy v1.9.5 — employee-portal',     status: 'failed',  author: 'Sara Kim',     jiraRef: 'HR-3251' },
        { id: 'hr-5', timestamp: '2026-02-15T15:30:00Z', type: 'hotfix',        title: 'Hotfix: payslip PDF blank page fix',  status: 'success', author: 'James Okafor', jiraRef: 'HR-3235' },
        { id: 'hr-6', timestamp: '2026-02-13T09:00:00Z', type: 'deployment',    title: 'Deploy v3.4.1 — payroll-service',     status: 'success', author: 'Tom Bradley',  jiraRef: 'HR-3218' },
        { id: 'hr-7', timestamp: '2026-02-10T13:20:00Z', type: 'deployment',    title: 'Deploy v6.0.9 — hr-api',              status: 'success', author: 'James Okafor', jiraRef: 'HR-3200' },
        { id: 'hr-8', timestamp: '2026-02-06T10:45:00Z', type: 'deployment',    title: 'Deploy v1.9.4 — employee-portal',     status: 'failed',  author: 'Sara Kim',     jiraRef: 'HR-3179' },
        { id: 'hr-9', timestamp: '2026-02-02T14:30:00Z', type: 'deployment',    title: 'Deploy v3.4.0 — payroll-service',     status: 'success', author: 'Tom Bradley',  jiraRef: 'HR-3158' },
      ],
    },
    resiliency: { available: false },
    observability: { available: false },
  },

  // ── 5. Analytics Dashboard — HEALTHY (consistently good, improving) ──────────
  {
    id: 'app-005',
    name: 'Analytics Dashboard',
    owner: 'Sarah Kim',
    portfolioId: 'portfolio-001',
    healthStatus: 'healthy',
    overallScore: 84,
    lastUpdated: '2026-02-24T07:00:00Z',
    vulnerabilities: {
      totalCount: 18,
      criticalOutsideSLA: 0,
      worstSLABreachSeverity: null,
      bySeverity: [
        { severity: 'critical', total: 0, outsideSLA: 0, withinSLA: 0 },
        { severity: 'high', total: 2, outsideSLA: 0, withinSLA: 2 },
        { severity: 'medium', total: 9, outsideSLA: 0, withinSLA: 9 },
        { severity: 'low', total: 7, outsideSLA: 0, withinSLA: 7 },
      ],
      trend: 'down',
      // was higher earlier in year, proactively reduced
      history: generateTimeSeries(22, 4, 'up', 'down'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DAD+AND+label%3Dvulnerability',
    },
    incidents: {
      openCount: 1,
      p1Count: 0,
      p2Count: 0,
      mttr: 2,
      trend: 'down',
      history: generateTimeSeries(2, 1, 'stable', 'down'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DAD+AND+issuetype%3DIncident',
    },
    endOfLife: {
      totalCount: 2,
      vmCount: 1,
      softwareCount: 1,
      expiredCount: 0,
      expiringWithin90Days: 1,
      trend: 'stable',
      history: generateTimeSeries(2, 0.5, 'stable', 'stable'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DAD+AND+label%3Deol',
    },
    journeyScores: {
      overallScore: 87,
      trend: 'up',
      // was already good, now even better
      history: generateTimeSeries(83, 4, 'stable', 'up'),
      journeys: [
        { journeyId: 'j1', journeyName: 'Data Ingestion', score: 90, trend: 'stable', history: generateTimeSeries(89, 3, 'stable', 'stable') },
        { journeyId: 'j2', journeyName: 'Report Gen',     score: 88, trend: 'up',     history: generateTimeSeries(85, 3, 'stable', 'up') },
        { journeyId: 'j3', journeyName: 'Export',         score: 85, trend: 'up',     history: generateTimeSeries(82, 3, 'stable', 'up') },
        { journeyId: 'j4', journeyName: 'Alerts',         score: 85, trend: 'stable', history: generateTimeSeries(85, 2, 'stable', 'stable') },
      ],
    },
    defects: {
      available: true,
      totalCount: 6,
      trend: 'down',
      history: generateTimeSeries(8, 2, 'up', 'down'),
      byPriority: [
        { priority: 'P1', total: 0, outsideSLA: 0 },
        { priority: 'P2', total: 1, outsideSLA: 0 },
        { priority: 'P3', total: 3, outsideSLA: 0 },
        { priority: 'P4', total: 2, outsideSLA: 0 },
      ],
    },
    exceptions: {
      openCount: 1,
      overdueCount: 0,
      approachingDueCount: 0,
      trend: 'down',
      history: generateTimeSeries(2, 1, 'stable', 'down'),
      byRiskLevel: [
        { riskLevel: 'high', count: 0, overdueCount: 0 },
        { riskLevel: 'medium', count: 1, overdueCount: 0 },
        { riskLevel: 'low', count: 0, overdueCount: 0 },
      ],
      archerUrl: 'https://archer.example.com/risks?app=analytics-dashboard',
    },
    changes: {
      deployCount: 35,
      mtr: 1.5,
      failureRate: 3,
      leadTime: 12,
      trend: 'up',
      // elite change quality, getting even better
      history: generateChangeHistory('stable', 'down'),
      events: [
        { id: 'ad-1',  timestamp: '2026-02-25T11:00:00Z', type: 'deployment',    title: 'Deploy v8.2.0 — analytics-engine',    status: 'success', author: 'Sarah Kim',   jiraRef: 'AD-5501' },
        { id: 'ad-2',  timestamp: '2026-02-24T14:30:00Z', type: 'deployment',    title: 'Deploy v4.7.1 — dashboard-ui',        status: 'success', author: 'Alex Ramos',  jiraRef: 'AD-5488' },
        { id: 'ad-3',  timestamp: '2026-02-22T09:15:00Z', type: 'deployment',    title: 'Deploy v2.3.5 — data-pipeline',       status: 'success', author: 'Zara Ahmed',  jiraRef: 'AD-5474' },
        { id: 'ad-4',  timestamp: '2026-02-20T13:45:00Z', type: 'config-change', title: 'Increase query cache to 256MB',       status: 'success', author: 'Sarah Kim',   jiraRef: 'AD-5461' },
        { id: 'ad-5',  timestamp: '2026-02-18T10:00:00Z', type: 'deployment',    title: 'Deploy v8.1.9 — analytics-engine',    status: 'success', author: 'Alex Ramos',  jiraRef: 'AD-5447' },
        { id: 'ad-6',  timestamp: '2026-02-16T15:20:00Z', type: 'deployment',    title: 'Deploy v4.7.0 — dashboard-ui',        status: 'failed',  author: 'Zara Ahmed',  jiraRef: 'AD-5430' },
        { id: 'ad-7',  timestamp: '2026-02-14T11:30:00Z', type: 'hotfix',        title: 'Hotfix: chart tooltip position fix',  status: 'success', author: 'Sarah Kim',   jiraRef: 'AD-5420' },
        { id: 'ad-8',  timestamp: '2026-02-11T09:45:00Z', type: 'deployment',    title: 'Deploy v2.3.4 — data-pipeline',       status: 'success', author: 'Alex Ramos',  jiraRef: 'AD-5405' },
        { id: 'ad-9',  timestamp: '2026-02-08T14:00:00Z', type: 'deployment',    title: 'Deploy v8.1.8 — analytics-engine',    status: 'success', author: 'Zara Ahmed',  jiraRef: 'AD-5388' },
        { id: 'ad-10', timestamp: '2026-02-05T10:15:00Z', type: 'deployment',    title: 'Deploy v4.6.9 — dashboard-ui',        status: 'success', author: 'Sarah Kim',   jiraRef: 'AD-5370' },
      ],
    },
    resiliency: { available: false },
    observability: { available: false },
  },

  // ── 6. Supply Chain API — HEALTHY (stable and well-run) ─────────────────────
  {
    id: 'app-006',
    name: 'Supply Chain API',
    owner: 'David Torres',
    portfolioId: 'portfolio-001',
    healthStatus: 'healthy',
    overallScore: 81,
    lastUpdated: '2026-02-23T14:30:00Z',
    vulnerabilities: {
      totalCount: 24,
      criticalOutsideSLA: 0,
      worstSLABreachSeverity: null,
      bySeverity: [
        { severity: 'critical', total: 0, outsideSLA: 0, withinSLA: 0 },
        { severity: 'high', total: 4, outsideSLA: 0, withinSLA: 4 },
        { severity: 'medium', total: 12, outsideSLA: 0, withinSLA: 12 },
        { severity: 'low', total: 8, outsideSLA: 0, withinSLA: 8 },
      ],
      trend: 'down',
      // gradually reduced over the year
      history: generateTimeSeries(28, 5, 'up', 'down'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DSCA+AND+label%3Dvulnerability',
    },
    incidents: {
      openCount: 0,
      p1Count: 0,
      p2Count: 0,
      mttr: 1,
      trend: 'down',
      history: generateTimeSeries(1, 1, 'stable', 'down'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DSCA+AND+issuetype%3DIncident',
    },
    endOfLife: {
      totalCount: 3,
      vmCount: 1,
      softwareCount: 2,
      expiredCount: 0,
      expiringWithin90Days: 0,
      trend: 'stable',
      history: generateTimeSeries(3, 0.5, 'stable', 'stable'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DSCA+AND+label%3Deol',
    },
    journeyScores: {
      overallScore: 83,
      trend: 'stable',
      history: generateTimeSeries(82, 3, 'stable', 'stable'),
      journeys: [
        { journeyId: 'j1', journeyName: 'Order Intake',   score: 88, trend: 'stable', history: generateTimeSeries(88, 2, 'stable', 'stable') },
        { journeyId: 'j2', journeyName: 'Supplier Sync',  score: 82, trend: 'up',     history: generateTimeSeries(79, 3, 'stable', 'up') },
        { journeyId: 'j3', journeyName: 'Logistics',      score: 80, trend: 'stable', history: generateTimeSeries(80, 3, 'stable', 'stable') },
        { journeyId: 'j4', journeyName: 'Reconcile',      score: 82, trend: 'stable', history: generateTimeSeries(82, 2, 'stable', 'stable') },
      ],
    },
    defects: {
      available: true,
      totalCount: 8,
      trend: 'stable',
      history: generateTimeSeries(8, 2, 'stable', 'stable'),
      byPriority: [
        { priority: 'P1', total: 0, outsideSLA: 0 },
        { priority: 'P2', total: 0, outsideSLA: 0 },
        { priority: 'P3', total: 5, outsideSLA: 0 },
        { priority: 'P4', total: 3, outsideSLA: 0 },
      ],
    },
    exceptions: {
      openCount: 2,
      overdueCount: 0,
      approachingDueCount: 1,
      trend: 'stable',
      history: generateTimeSeries(2, 1, 'stable', 'stable'),
      byRiskLevel: [
        { riskLevel: 'high', count: 0, overdueCount: 0 },
        { riskLevel: 'medium', count: 1, overdueCount: 0 },
        { riskLevel: 'low', count: 1, overdueCount: 0 },
      ],
      archerUrl: 'https://archer.example.com/risks?app=supply-chain-api',
    },
    changes: {
      deployCount: 28,
      mtr: 2,
      failureRate: 5,
      leadTime: 18,
      trend: 'up',
      history: generateChangeHistory('stable', 'down'),
      events: [
        { id: 'sca-1', timestamp: '2026-02-25T09:30:00Z', type: 'deployment',    title: 'Deploy v3.8.2 — supply-chain-api',    status: 'success', author: 'David Torres', jiraRef: 'SCA-4401' },
        { id: 'sca-2', timestamp: '2026-02-23T12:00:00Z', type: 'deployment',    title: 'Deploy v2.2.1 — logistics-service',   status: 'success', author: 'Mei Chen',     jiraRef: 'SCA-4385' },
        { id: 'sca-3', timestamp: '2026-02-21T10:45:00Z', type: 'config-change', title: 'Update carrier rate limits',          status: 'success', author: 'Ryan Park',    jiraRef: 'SCA-4372' },
        { id: 'sca-4', timestamp: '2026-02-19T14:15:00Z', type: 'deployment',    title: 'Deploy v1.6.4 — order-tracker',       status: 'success', author: 'David Torres', jiraRef: 'SCA-4358' },
        { id: 'sca-5', timestamp: '2026-02-17T09:00:00Z', type: 'deployment',    title: 'Deploy v3.8.1 — supply-chain-api',    status: 'failed',  author: 'Mei Chen',     jiraRef: 'SCA-4341' },
        { id: 'sca-6', timestamp: '2026-02-14T13:30:00Z', type: 'hotfix',        title: 'Hotfix: order status lag fix',        status: 'success', author: 'Ryan Park',    jiraRef: 'SCA-4329' },
        { id: 'sca-7', timestamp: '2026-02-11T11:15:00Z', type: 'deployment',    title: 'Deploy v2.2.0 — logistics-service',   status: 'success', author: 'David Torres', jiraRef: 'SCA-4312' },
        { id: 'sca-8', timestamp: '2026-02-07T15:00:00Z', type: 'deployment',    title: 'Deploy v1.6.3 — order-tracker',       status: 'success', author: 'Mei Chen',     jiraRef: 'SCA-4295' },
        { id: 'sca-9', timestamp: '2026-02-03T10:30:00Z', type: 'deployment',    title: 'Deploy v3.8.0 — supply-chain-api',    status: 'success', author: 'Ryan Park',    jiraRef: 'SCA-4278' },
      ],
    },
    resiliency: { available: false },
    observability: { available: false },
  },

  // ── 7. Identity Service — HEALTHY (best performer, sustained excellence) ─────
  {
    id: 'app-007',
    name: 'Identity Service',
    owner: 'Amy Rodriguez',
    portfolioId: 'portfolio-001',
    healthStatus: 'healthy',
    overallScore: 88,
    lastUpdated: '2026-02-24T06:00:00Z',
    vulnerabilities: {
      totalCount: 11,
      criticalOutsideSLA: 0,
      worstSLABreachSeverity: null,
      bySeverity: [
        { severity: 'critical', total: 0, outsideSLA: 0, withinSLA: 0 },
        { severity: 'high', total: 1, outsideSLA: 0, withinSLA: 1 },
        { severity: 'medium', total: 6, outsideSLA: 0, withinSLA: 6 },
        { severity: 'low', total: 4, outsideSLA: 0, withinSLA: 4 },
      ],
      trend: 'down',
      // proactively reduced over the year, now at a low baseline
      history: generateTimeSeries(14, 3, 'up', 'down'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DIDS+AND+label%3Dvulnerability',
    },
    incidents: {
      openCount: 0,
      p1Count: 0,
      p2Count: 0,
      mttr: 0.5,
      trend: 'stable',
      history: generateTimeSeries(0, 1, 'stable', 'stable'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DIDS+AND+issuetype%3DIncident',
    },
    endOfLife: {
      totalCount: 1,
      vmCount: 0,
      softwareCount: 1,
      expiredCount: 0,
      expiringWithin90Days: 0,
      trend: 'stable',
      history: generateTimeSeries(1, 0, 'stable', 'stable'),
      jiraUrl: 'https://jira.example.com/issues/?jql=project%3DIDS+AND+label%3Deol',
    },
    journeyScores: {
      overallScore: 91,
      trend: 'stable',
      history: generateTimeSeries(90, 2, 'stable', 'stable'),
      journeys: [
        { journeyId: 'j1', journeyName: 'SSO Login',     score: 94, trend: 'stable', history: generateTimeSeries(93, 2, 'stable', 'stable') },
        { journeyId: 'j2', journeyName: 'MFA',            score: 92, trend: 'up',     history: generateTimeSeries(90, 2, 'stable', 'up') },
        { journeyId: 'j3', journeyName: 'Token Refresh',  score: 90, trend: 'stable', history: generateTimeSeries(90, 1, 'stable', 'stable') },
        { journeyId: 'j4', journeyName: 'Provisioning',   score: 88, trend: 'stable', history: generateTimeSeries(88, 2, 'stable', 'stable') },
      ],
    },
    defects: {
      available: true,
      totalCount: 3,
      trend: 'down',
      history: generateTimeSeries(4, 1, 'stable', 'down'),
      byPriority: [
        { priority: 'P1', total: 0, outsideSLA: 0 },
        { priority: 'P2', total: 0, outsideSLA: 0 },
        { priority: 'P3', total: 2, outsideSLA: 0 },
        { priority: 'P4', total: 1, outsideSLA: 0 },
      ],
    },
    exceptions: {
      openCount: 0,
      overdueCount: 0,
      approachingDueCount: 0,
      trend: 'stable',
      history: generateTimeSeries(0, 0, 'stable', 'stable'),
      byRiskLevel: [
        { riskLevel: 'high', count: 0, overdueCount: 0 },
        { riskLevel: 'medium', count: 0, overdueCount: 0 },
        { riskLevel: 'low', count: 0, overdueCount: 0 },
      ],
      archerUrl: 'https://archer.example.com/risks?app=identity-service',
    },
    changes: {
      deployCount: 41,
      mtr: 1,
      failureRate: 2,
      leadTime: 8,
      trend: 'up',
      history: generateChangeHistory('stable', 'down'),
      events: [
        { id: 'ids-1',  timestamp: '2026-02-25T07:45:00Z', type: 'deployment',    title: 'Deploy v9.4.0 — identity-service',    status: 'success', author: 'Amy Rodriguez', jiraRef: 'IDS-6601' },
        { id: 'ids-2',  timestamp: '2026-02-24T13:00:00Z', type: 'deployment',    title: 'Deploy v5.2.3 — auth-provider',       status: 'success', author: 'Chris Lee',     jiraRef: 'IDS-6588' },
        { id: 'ids-3',  timestamp: '2026-02-22T10:30:00Z', type: 'deployment',    title: 'Deploy v2.7.1 — sso-service',         status: 'success', author: 'Nina Patel',    jiraRef: 'IDS-6572' },
        { id: 'ids-4',  timestamp: '2026-02-20T08:00:00Z', type: 'config-change', title: 'Enable PKCE for all OAuth flows',     status: 'success', author: 'Amy Rodriguez', jiraRef: 'IDS-6558' },
        { id: 'ids-5',  timestamp: '2026-02-18T14:45:00Z', type: 'deployment',    title: 'Deploy v9.3.9 — identity-service',    status: 'success', author: 'Chris Lee',     jiraRef: 'IDS-6541' },
        { id: 'ids-6',  timestamp: '2026-02-16T11:00:00Z', type: 'deployment',    title: 'Deploy v5.2.2 — auth-provider',       status: 'success', author: 'Nina Patel',    jiraRef: 'IDS-6525' },
        { id: 'ids-7',  timestamp: '2026-02-14T09:30:00Z', type: 'deployment',    title: 'Deploy v2.7.0 — sso-service',         status: 'success', author: 'Amy Rodriguez', jiraRef: 'IDS-6510' },
        { id: 'ids-8',  timestamp: '2026-02-12T13:15:00Z', type: 'deployment',    title: 'Deploy v9.3.8 — identity-service',    status: 'success', author: 'Chris Lee',     jiraRef: 'IDS-6495' },
        { id: 'ids-9',  timestamp: '2026-02-09T10:00:00Z', type: 'deployment',    title: 'Deploy v5.2.1 — auth-provider',       status: 'success', author: 'Nina Patel',    jiraRef: 'IDS-6478' },
        { id: 'ids-10', timestamp: '2026-02-05T15:30:00Z', type: 'deployment',    title: 'Deploy v9.3.7 — identity-service',    status: 'success', author: 'Amy Rodriguez', jiraRef: 'IDS-6460' },
      ],
    },
    resiliency: { available: false },
    observability: { available: false },
  },
]

// ─── Application Summaries (lightweight projections) ─────────────────────────

export const MOCK_APPLICATION_SUMMARIES: ApplicationSummary[] = MOCK_APPLICATIONS.map(
  (app): ApplicationSummary => ({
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
  }),
)

// ─── Portfolio ────────────────────────────────────────────────────────────────

function computeAggregateScore(apps: Application[]): number {
  if (apps.length === 0) return 0
  return Math.round(apps.reduce((sum, a) => sum + a.overallScore, 0) / apps.length)
}

function computeAggregateHealth(apps: Application[]): Application['healthStatus'] {
  if (apps.some((a) => a.healthStatus === 'critical')) return 'critical'
  if (apps.some((a) => a.healthStatus === 'warning')) return 'warning'
  return 'healthy'
}

export const MOCK_PORTFOLIO: Portfolio = {
  id: 'portfolio-001',
  name: 'Digital Platform Portfolio',
  owner: 'Jason Baklavas',
  applications: MOCK_APPLICATIONS,
  aggregateHealthStatus: computeAggregateHealth(MOCK_APPLICATIONS),
  aggregateScore: computeAggregateScore(MOCK_APPLICATIONS),
}
