import { useState } from 'react'
import {
  Alert,
  Box,
  Breadcrumbs,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Link,
  Paper,
  Tab,
  Tabs,
  Typography,
} from '@mui/material'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch'
import ReplayIcon from '@mui/icons-material/Replay'
import BugReportIcon from '@mui/icons-material/BugReport'
import SettingsIcon from '@mui/icons-material/Settings'
import { useParams, useNavigate } from 'react-router-dom'
import { useApplication } from '../hooks/useApplicationData'
import { useApplicationSummaries } from '../hooks/useApplicationData'
import { useDashboardStore } from '../store/dashboardStore'
import { VulnerabilityCard } from '../components/metrics/VulnerabilityCard'
import { IncidentCard } from '../components/metrics/IncidentCard'
import { EndOfLifeCard } from '../components/metrics/EndOfLifeCard'
import { JourneyScoreCard } from '../components/metrics/JourneyScoreCard'
import type { Application, ApplicationSummary } from '../types'
import {
  healthToChipColor,
  HEALTH_COLORS,
  scoreToHealth,
  formatHours,
  formatPercent,
  getVulnHealth,
  getIncidentHealth,
  getEolHealth,
  getJourneyHealth,
  getExceptionHealth,
  getChangeHealth,
  timeRangeToLabel,
} from '../utils/statusHelpers'

// ─── Sparkline (inline SVG, no charting library) ─────────────────────────────

function Sparkline({
  data,
  color = '#1565C0',
  width = 120,
  height = 32,
}: {
  data: number[]
  color?: string
  width?: number
  height?: number
}) {
  if (data.length < 2) return null
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * width
      const y = height - ((v - min) / range) * height
      return `${x},${y}`
    })
    .join(' ')

  return (
    <svg width={width} height={height} style={{ display: 'block' }}>
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}

// ─── Portfolio Rank Context bar ────────────────────────────────────────────────

interface RankContextBarProps {
  appId: string
  summaries: ApplicationSummary[]
}

function rankOf(
  summaries: ApplicationSummary[],
  appId: string,
  key: keyof ApplicationSummary,
  highIsWorse: boolean,
): number {
  const sorted = [...summaries].sort((a, b) => {
    const av = a[key] as number
    const bv = b[key] as number
    return highIsWorse ? bv - av : av - bv
  })
  return sorted.findIndex((s) => s.id === appId) + 1
}

function RankContextBar({ appId, summaries }: RankContextBarProps) {
  const navigate = useNavigate()
  const total = summaries.length

  const ranks = [
    { label: 'Vulns/SLA', rank: rankOf(summaries, appId, 'criticalVulnsOutsideSLA', true) },
    { label: 'Incidents', rank: rankOf(summaries, appId, 'p1Incidents', true) },
    { label: 'EOL Expired', rank: rankOf(summaries, appId, 'eolExpired', true) },
    { label: 'Journey', rank: rankOf(summaries, appId, 'journeyScore', false) },
    { label: 'Exceptions', rank: rankOf(summaries, appId, 'overdueExceptions', true) },
    { label: 'Change Fail%', rank: rankOf(summaries, appId, 'changeFailureRate', true) },
  ]

  return (
    <Paper
      elevation={0}
      sx={{
        p: 1.5,
        mb: 2,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 1,
      }}
    >
      <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', mr: 0.5 }}>
        Portfolio Rank:
      </Typography>
      {ranks.map((r) => (
        <Chip
          key={r.label}
          label={`${r.label}: #${r.rank}/${total}`}
          size="small"
          color={r.rank <= 2 ? 'error' : r.rank <= Math.ceil(total / 2) ? 'warning' : 'default'}
          sx={{ fontSize: 11 }}
        />
      ))}
      <Link
        component="button"
        variant="caption"
        onClick={() => navigate('/portfolio?tab=heatmap')}
        sx={{ ml: 'auto', cursor: 'pointer' }}
      >
        View heatmap →
      </Link>
    </Paper>
  )
}

// ─── Below-the-fold detail sections ──────────────────────────────────────────

function VulnerabilityDetail({ app }: { app: Application }) {
  const [tab, setTab] = useState(0)
  return (
    <Paper elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
        Vulnerabilities — Detail
      </Typography>
      <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 1.5, borderBottom: 1, borderColor: 'divider' }} textColor="inherit" TabIndicatorProps={{ style: { height: 2 } }}>
        <Tab label="Overview" sx={{ fontSize: 12 }} />
        <Tab label="By Severity" sx={{ fontSize: 12 }} />
        <Tab label="Trend" sx={{ fontSize: 12 }} />
      </Tabs>

      {tab === 0 && (
        <Box>
          <Typography variant="body2" color="text.secondary" mb={1}>
            Total: <strong>{app.vulnerabilities.totalCount}</strong> ·{' '}
            Critical outside SLA: <strong style={{ color: '#C62828' }}>{app.vulnerabilities.criticalOutsideSLA}</strong>
          </Typography>
          {app.vulnerabilities.bySeverity.map((b) => (
            <Box key={b.severity} display="flex" alignItems="center" gap={1} mb={0.5}>
              <Typography variant="caption" sx={{ minWidth: 64, textTransform: 'capitalize', fontWeight: 600 }}>
                {b.severity}
              </Typography>
              <Box sx={{ flexGrow: 1, bgcolor: 'grey.200', borderRadius: 1, height: 8, overflow: 'hidden' }}>
                <Box
                  sx={{
                    width: app.vulnerabilities.totalCount > 0 ? `${(b.total / app.vulnerabilities.totalCount) * 100}%` : '0%',
                    bgcolor: b.outsideSLA > 0 ? '#C62828' : '#2E7D32',
                    height: '100%',
                    borderRadius: 1,
                  }}
                />
              </Box>
              <Typography variant="caption" sx={{ minWidth: 24 }}>{b.total}</Typography>
              {b.outsideSLA > 0 && (
                <Chip label={`${b.outsideSLA} outside SLA`} color="error" size="small" sx={{ fontSize: 10, height: 18 }} />
              )}
            </Box>
          ))}
        </Box>
      )}

      {tab === 1 && (
        <Box display="flex" flexDirection="column" gap={0.75}>
          {app.vulnerabilities.bySeverity.filter((b) => b.total > 0).map((b) => (
            <Box key={b.severity} display="flex" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" sx={{ textTransform: 'capitalize', fontWeight: 600, minWidth: 72 }}>
                {b.severity}
              </Typography>
              <Box display="flex" gap={1}>
                <Chip label={`${b.withinSLA} within SLA`} color="success" variant="outlined" size="small" sx={{ fontSize: 10, height: 20 }} />
                {b.outsideSLA > 0 && (
                  <Chip label={`${b.outsideSLA} outside SLA`} color="error" size="small" sx={{ fontSize: 10, height: 20 }} />
                )}
              </Box>
            </Box>
          ))}
        </Box>
      )}

      {tab === 2 && (
        <Box>
          <Typography variant="caption" color="text.secondary" mb={1} display="block">
            30-day vulnerability count trend
          </Typography>
          <Sparkline data={app.vulnerabilities.history.map((p) => p.value)} color="#1565C0" width={240} height={48} />
        </Box>
      )}
    </Paper>
  )
}

function IncidentDetail({ app }: { app: Application }) {
  const [tab, setTab] = useState(0)
  return (
    <Paper elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
        Incidents — Detail
      </Typography>
      <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 1.5, borderBottom: 1, borderColor: 'divider' }} textColor="inherit">
        <Tab label="Overview" sx={{ fontSize: 12 }} />
        <Tab label="Trend" sx={{ fontSize: 12 }} />
      </Tabs>

      {tab === 0 && (
        <Box display="flex" flexDirection="column" gap={0.75}>
          {[
            { label: 'Open Incidents', value: app.incidents.openCount },
            { label: 'P1 (Critical)', value: app.incidents.p1Count },
            { label: 'P2 (High)', value: app.incidents.p2Count },
            { label: 'MTTR', value: formatHours(app.incidents.mttr) },
          ].map((row) => (
            <Box key={row.label} display="flex" justifyContent="space-between">
              <Typography variant="body2" color="text.secondary">{row.label}</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{row.value}</Typography>
            </Box>
          ))}
        </Box>
      )}

      {tab === 1 && (
        <Box>
          <Typography variant="caption" color="text.secondary" mb={1} display="block">
            30-day open incident count trend
          </Typography>
          <Sparkline data={app.incidents.history.map((p) => p.value)} color="#E65100" width={240} height={48} />
        </Box>
      )}
    </Paper>
  )
}

function EndOfLifeDetail({ app }: { app: Application }) {
  return (
    <Paper elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
        End of Life — Detail
      </Typography>
      <Box display="flex" flexDirection="column" gap={0.75}>
        {[
          { label: 'Total EOL Items', value: app.endOfLife.totalCount },
          { label: 'VMs', value: app.endOfLife.vmCount },
          { label: 'Software', value: app.endOfLife.softwareCount },
          { label: 'Already Expired', value: app.endOfLife.expiredCount },
          { label: 'Expiring in 90 Days', value: app.endOfLife.expiringWithin90Days },
        ].map((row) => (
          <Box key={row.label} display="flex" justifyContent="space-between">
            <Typography variant="body2" color="text.secondary">{row.label}</Typography>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>{row.value}</Typography>
          </Box>
        ))}
      </Box>
    </Paper>
  )
}

function JourneyDetail({ app }: { app: Application }) {
  const [tab, setTab] = useState(0)
  return (
    <Paper elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
        Journey Scores — Detail
      </Typography>
      <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 1.5, borderBottom: 1, borderColor: 'divider' }} textColor="inherit">
        <Tab label="Overview" sx={{ fontSize: 12 }} />
        <Tab label="Trend" sx={{ fontSize: 12 }} />
      </Tabs>

      {tab === 0 && (
        <Box display="flex" flexDirection="column" gap={0.75}>
          <Box display="flex" justifyContent="space-between" mb={0.5}>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>Overall</Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, color: HEALTH_COLORS[scoreToHealth(app.journeyScores.overallScore)] }}>
              {app.journeyScores.overallScore} / 100
            </Typography>
          </Box>
          {app.journeyScores.journeys.map((j) => (
            <Box key={j.journeyId} display="flex" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" color="text.secondary">{j.journeyName}</Typography>
              <Box
                sx={{
                  bgcolor: j.score >= 80 ? '#2E7D32' : j.score >= 60 ? '#E65100' : '#C62828',
                  color: '#fff',
                  borderRadius: 1,
                  px: 0.75,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {j.score}
              </Box>
            </Box>
          ))}
        </Box>
      )}

      {tab === 1 && (
        <Box>
          <Typography variant="caption" color="text.secondary" mb={1} display="block">
            30-day overall journey score trend
          </Typography>
          <Sparkline data={app.journeyScores.history.map((p) => p.value)} color="#2E7D32" width={240} height={48} />
        </Box>
      )}
    </Paper>
  )
}

function ExceptionsDetail({ app }: { app: Application }) {
  return (
    <Paper elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
        Archer Exceptions — Detail
      </Typography>
      <Box display="flex" flexDirection="column" gap={0.75} mb={1.5}>
        {[
          { label: 'Open Exceptions', value: app.exceptions.openCount },
          { label: 'Overdue', value: app.exceptions.overdueCount },
          { label: 'Approaching Due', value: app.exceptions.approachingDueCount },
        ].map((row) => (
          <Box key={row.label} display="flex" justifyContent="space-between">
            <Typography variant="body2" color="text.secondary">{row.label}</Typography>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>{row.value}</Typography>
          </Box>
        ))}
      </Box>
      {app.exceptions.byRiskLevel.filter((b) => b.count > 0).map((b) => (
        <Box key={b.riskLevel} display="flex" justifyContent="space-between" alignItems="center" mb={0.5}>
          <Typography variant="caption" sx={{ textTransform: 'capitalize', fontWeight: 600 }}>
            {b.riskLevel} risk
          </Typography>
          <Box display="flex" gap={0.5}>
            <Chip label={`${b.count} open`} size="small" sx={{ fontSize: 10, height: 18 }} />
            {b.overdueCount > 0 && (
              <Chip label={`${b.overdueCount} overdue`} color="error" size="small" sx={{ fontSize: 10, height: 18 }} />
            )}
          </Box>
        </Box>
      ))}
      {app.exceptions.archerUrl && (
        <Box display="flex" justifyContent="flex-end" mt={1}>
          <Link
            href={app.exceptions.archerUrl}
            target="_blank"
            rel="noopener noreferrer"
            underline="hover"
            sx={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 0.25, color: 'primary.main' }}
          >
            Open in Archer
            <OpenInNewIcon sx={{ fontSize: 11 }} />
          </Link>
        </Box>
      )}
    </Paper>
  )
}

function formatEventTime(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  return `${days}d ago`
}

function ChangeDetail({ app }: { app: Application }) {
  const [tab, setTab] = useState(0)

  const TYPE_ICONS: Record<string, React.ReactNode> = {
    deployment:      <RocketLaunchIcon sx={{ fontSize: 16 }} />,
    rollback:        <ReplayIcon sx={{ fontSize: 16 }} />,
    hotfix:          <BugReportIcon sx={{ fontSize: 16 }} />,
    'config-change': <SettingsIcon sx={{ fontSize: 16 }} />,
  }

  return (
    <Paper elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
        Change / DORA — Detail
      </Typography>
      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        sx={{ mb: 1.5, minHeight: 32 }}
        TabIndicatorProps={{ style: { height: 2 } }}
      >
        <Tab label="Overview" sx={{ minHeight: 32, py: 0, fontSize: 12, textTransform: 'none' }} />
        <Tab label="Feed" sx={{ minHeight: 32, py: 0, fontSize: 12, textTransform: 'none' }} />
      </Tabs>

      {tab === 0 && (
        <>
          <Box display="flex" flexDirection="column" gap={0.75} mb={1.5}>
            {[
              { label: 'Deploy Count (30d)', value: app.changes.deployCount },
              { label: 'Change Failure Rate', value: formatPercent(app.changes.failureRate) },
              { label: 'Mean Time to Restore', value: formatHours(app.changes.mtr) },
              { label: 'Lead Time (avg)', value: formatHours(app.changes.leadTime) },
            ].map((row) => (
              <Box key={row.label} display="flex" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">{row.label}</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{row.value}</Typography>
              </Box>
            ))}
          </Box>
          <Typography variant="caption" color="text.secondary" mb={0.5} display="block">
            Change failure rate trend (30d)
          </Typography>
          <Sparkline
            data={app.changes.history.map((p) => p.failureRate)}
            color="#E65100"
            width={240}
            height={40}
          />
        </>
      )}

      {tab === 1 && (
        <Box sx={{ maxHeight: 320, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0.75 }}>
          {app.changes.events.map((ev) => {
            const successColor = '#2E7D32'
            const failColor = '#C62828'
            const borderColor = ev.status === 'success' ? successColor : failColor
            return (
              <Box
                key={ev.id}
                display="flex"
                gap={1}
                alignItems="flex-start"
                sx={{ borderLeft: `3px solid ${borderColor}`, pl: 1, py: 0.5 }}
              >
                <Box sx={{ color: borderColor, mt: 0.25, flexShrink: 0 }}>
                  {TYPE_ICONS[ev.type]}
                </Box>
                <Box flexGrow={1} minWidth={0}>
                  <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.3 }}>
                    {ev.title}
                  </Typography>
                  <Box display="flex" alignItems="center" gap={0.5} mt={0.25} flexWrap="wrap">
                    <Chip label={ev.type} size="small" sx={{ fontSize: 10, height: 18 }} />
                    <Chip
                      label={ev.status}
                      size="small"
                      color={ev.status === 'success' ? 'success' : 'error'}
                      sx={{ fontSize: 10, height: 18 }}
                    />
                    {ev.jiraRef && (
                      <Typography variant="caption" color="text.secondary">{ev.jiraRef}</Typography>
                    )}
                  </Box>
                  <Typography variant="caption" color="text.disabled">
                    {ev.author} · {formatEventTime(ev.timestamp)}
                  </Typography>
                </Box>
              </Box>
            )
          })}
        </Box>
      )}
    </Paper>
  )
}

// ─── Defects Detail ───────────────────────────────────────────────────────────

function DefectsDetail({ app }: { app: Application }) {
  if (!app.defects.available) {
    return (
      <Paper elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>Defects</Typography>
        <Alert severity="info" sx={{ fontSize: 13 }}>
          Defect integration in progress. Data will be available once Jira connectivity is established.
        </Alert>
      </Paper>
    )
  }

  return (
    <Paper elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
        Defects — Detail
      </Typography>
      <Box display="flex" flexDirection="column" gap={0.75}>
        <Box display="flex" justifyContent="space-between">
          <Typography variant="body2" color="text.secondary">Total Defects</Typography>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{app.defects.totalCount}</Typography>
        </Box>
        {app.defects.byPriority.map((b) => (
          <Box key={b.priority} display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="body2" color="text.secondary">{b.priority}</Typography>
            <Box display="flex" gap={0.5}>
              <Chip label={`${b.total} total`} size="small" sx={{ fontSize: 10, height: 18 }} />
              {b.outsideSLA > 0 && (
                <Chip label={`${b.outsideSLA} outside SLA`} color="error" size="small" sx={{ fontSize: 10, height: 18 }} />
              )}
            </Box>
          </Box>
        ))}
      </Box>
    </Paper>
  )
}

// ─── Per-dimension health bar (for ranking summary) ───────────────────────────

function DimensionHealthBar({ app, summaries }: { app: Application; summaries: ApplicationSummary[] }) {
  const s = summaries.find((x) => x.id === app.id)
  if (!s) return null

  const dims = [
    { label: 'Vulns', health: getVulnHealth(s) },
    { label: 'Incidents', health: getIncidentHealth(s) },
    { label: 'EOL', health: getEolHealth(s) },
    { label: 'Journey', health: getJourneyHealth(s) },
    { label: 'Exceptions', health: getExceptionHealth(s) },
    { label: 'Change', health: getChangeHealth(s) },
  ]

  return (
    <Box display="flex" gap={1} flexWrap="wrap" mt={1}>
      {dims.map((d) => (
        <Chip
          key={d.label}
          label={d.label}
          size="small"
          sx={{
            fontSize: 11,
            bgcolor:
              d.health === 'critical'
                ? '#FFEBEE'
                : d.health === 'warning'
                  ? '#FFF3E0'
                  : '#E8F5E9',
            color: HEALTH_COLORS[d.health],
            fontWeight: 600,
          }}
        />
      ))}
    </Box>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function ApplicationOverview() {
  const { appId } = useParams<{ appId: string }>()
  const navigate = useNavigate()
  const persona = useDashboardStore((s) => s.persona)
  const timeRange = useDashboardStore((s) => s.filters.timeRange)
  const { data: app, isLoading } = useApplication(appId ?? '')
  const { data: summaries } = useApplicationSummaries()

  if (isLoading || !app) {
    return (
      <Box display="flex" justifyContent="center" mt={8}>
        <CircularProgress />
      </Box>
    )
  }

  const healthColor = HEALTH_COLORS[app.healthStatus]

  return (
    <Box>
      {/* Breadcrumb */}
      <Breadcrumbs sx={{ mb: 1 }}>
        <Link
          component="button"
          variant="body2"
          onClick={() => navigate('/portfolio')}
          sx={{ cursor: 'pointer' }}
          underline="hover"
          color="inherit"
        >
          Portfolio
        </Link>
        <Typography variant="body2" color="text.primary">
          {app.name}
        </Typography>
      </Breadcrumbs>

      {/* Application header */}
      <Box mb={2.5}>
        <Box display="flex" alignItems="center" gap={1.5} flexWrap="wrap">
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            {app.name}
          </Typography>
          <Chip
            label={app.healthStatus}
            color={healthToChipColor(app.healthStatus)}
            size="small"
          />
          <Typography
            variant="h5"
            sx={{ fontWeight: 700, color: healthColor, ml: 1 }}
          >
            {app.overallScore}
            <Typography component="span" variant="body2" color="text.secondary" sx={{ fontWeight: 400, ml: 0.5 }}>
              / 100
            </Typography>
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" mt={0.5}>
          Owner: {app.owner} · Updated: {new Date(app.lastUpdated).toLocaleString()}
          {' · '}
          <Box component="span" sx={{ color: 'primary.main', fontWeight: 600 }}>
            {timeRangeToLabel(timeRange)}
          </Box>
        </Typography>

        {/* Dimension health chips */}
        {summaries && <DimensionHealthBar app={app} summaries={summaries} />}
      </Box>

      {/* Portfolio Rank Context (Portfolio Owner persona only) */}
      {persona === 'portfolio-owner' && summaries && (
        <RankContextBar appId={app.id} summaries={summaries} />
      )}

      {/* ── Above the fold: 4-column KPI grid ── */}
      <Grid container spacing={2} mb={4}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <VulnerabilityCard metric={app.vulnerabilities} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <IncidentCard metric={app.incidents} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <EndOfLifeCard metric={app.endOfLife} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <JourneyScoreCard metric={app.journeyScores} />
        </Grid>
      </Grid>

      {/* ── Below the fold: detail sections ── */}
      <Divider sx={{ mb: 3 }}>
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, px: 1 }}>
          DETAIL
        </Typography>
      </Divider>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <VulnerabilityDetail app={app} />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <IncidentDetail app={app} />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <EndOfLifeDetail app={app} />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <JourneyDetail app={app} />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <ExceptionsDetail app={app} />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <ChangeDetail app={app} />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <DefectsDetail app={app} />
        </Grid>

        {/* Resiliency placeholder */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>Resiliency</Typography>
            <Alert severity="info" sx={{ fontSize: 13 }}>
              Resiliency data not yet available. Integration planned for Q3 2026.
            </Alert>
          </Paper>
        </Grid>

        {/* Observability placeholder */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>Observability</Typography>
            <Alert severity="info" sx={{ fontSize: 13 }}>
              Observability data not yet available. APM tooling onboarding in progress.
            </Alert>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  )
}
