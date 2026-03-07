import type { Application } from '../types'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function escapeCsvValue(v: string | number | undefined | null): string {
  if (v === undefined || v === null) return ''
  const s = String(v)
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

function toCsv(rows: (string | number | undefined | null)[][]): string {
  return rows.map((row) => row.map(escapeCsvValue).join(',')).join('\n')
}

function downloadCsv(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

// ─── Report Generators ───────────────────────────────────────────────────────

export function exportVulnerabilityReport(apps: Application[]): void {
  const header = [
    'App Name', 'App ID', 'Owner',
    'Total Vulns', 'Critical', 'High', 'Medium', 'Low',
    'Critical Outside SLA', 'High Outside SLA', 'Medium Outside SLA',
    'Worst SLA Breach', 'Jira URL',
  ]

  const rows = apps.map((app) => {
    const v = app.vulnerabilities
    const bySev = (sev: string) => v.bySeverity.find((b) => b.severity === sev)
    return [
      app.name, app.id, app.owner,
      v.totalCount,
      bySev('critical')?.total ?? 0,
      bySev('high')?.total ?? 0,
      bySev('medium')?.total ?? 0,
      bySev('low')?.total ?? 0,
      bySev('critical')?.outsideSLA ?? 0,
      bySev('high')?.outsideSLA ?? 0,
      bySev('medium')?.outsideSLA ?? 0,
      v.worstSLABreachSeverity ?? 'none',
      v.jiraUrl ?? '',
    ]
  })

  downloadCsv(`vulnerability-compliance-${today()}.csv`, toCsv([header, ...rows]))
}

export function exportIncidentReport(apps: Application[]): void {
  const header = [
    'App Name', 'App ID', 'Owner',
    'Open Incidents', 'P1 (Critical)', 'P2 (High)',
    'MTTR (hrs)', 'Trend', 'Jira URL',
  ]

  const rows = apps.map((app) => {
    const i = app.incidents
    return [
      app.name, app.id, app.owner,
      i.openCount, i.p1Count, i.p2Count,
      i.mttr, i.trend, i.jiraUrl ?? '',
    ]
  })

  downloadCsv(`incident-summary-${today()}.csv`, toCsv([header, ...rows]))
}

export function exportEolReport(apps: Application[]): void {
  const header = [
    'App Name', 'App ID', 'Owner',
    'Total EOL', 'VMs', 'Software',
    'Already Expired', 'Expiring in 90d', 'Trend', 'Jira URL',
  ]

  const rows = apps.map((app) => {
    const e = app.endOfLife
    return [
      app.name, app.id, app.owner,
      e.totalCount, e.vmCount, e.softwareCount,
      e.expiredCount, e.expiringWithin90Days, e.trend, e.jiraUrl ?? '',
    ]
  })

  downloadCsv(`eol-risk-${today()}.csv`, toCsv([header, ...rows]))
}

export function exportJourneyReport(apps: Application[]): void {
  const header = [
    'App Name', 'App ID', 'Owner',
    'Overall Score', 'Journey Name', 'Journey Score', 'Journey Trend',
  ]

  const rows = apps.flatMap((app) =>
    app.journeyScores.journeys.map((j) => [
      app.name, app.id, app.owner,
      app.journeyScores.overallScore,
      j.journeyName, j.score, j.trend,
    ]),
  )

  downloadCsv(`journey-performance-${today()}.csv`, toCsv([header, ...rows]))
}
