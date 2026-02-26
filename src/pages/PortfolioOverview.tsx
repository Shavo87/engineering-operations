import { useEffect, useMemo, useState } from 'react'
import {
  Box,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  InputAdornment,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward'
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward'
import { usePortfolio } from '../hooks/useApplicationData'
import { useApplicationSummaries } from '../hooks/useApplicationData'
import { useDashboardStore } from '../store/dashboardStore'
import { AppCard } from '../components/portfolio/AppCard'
import type { ApplicationSummary, SortField } from '../types'
import {
  healthToChipColor,
  HEALTH_COLORS,
  getVulnHealth,
  getIncidentHealth,
  getEolHealth,
  getJourneyHealth,
  getExceptionHealth,
  getChangeHealth,
  aggregateCriticalVulns,
  aggregateP1Incidents,
  aggregateEolExpired,
  averageJourneyScore,
  scoreToHealth,
  timeRangeToLabel,
} from '../utils/statusHelpers'

// ─── Aggregate KPI strip ──────────────────────────────────────────────────────

function AggregateKpiStrip({ summaries }: { summaries: ApplicationSummary[] }) {
  const critVulns = aggregateCriticalVulns(summaries)
  const p1Inc = aggregateP1Incidents(summaries)
  const eolExp = aggregateEolExpired(summaries)
  const avgJourney = averageJourneyScore(summaries)

  const kpis = [
    {
      label: 'Critical Vulns Outside SLA',
      value: critVulns,
      isAlert: critVulns > 0,
      color: critVulns > 0 ? '#C62828' : '#2E7D32',
    },
    {
      label: 'Open P1 Incidents',
      value: p1Inc,
      isAlert: p1Inc > 0,
      color: p1Inc > 0 ? '#C62828' : '#2E7D32',
    },
    {
      label: 'EOL Already Expired',
      value: eolExp,
      isAlert: eolExp > 0,
      color: eolExp > 0 ? '#C62828' : '#2E7D32',
    },
    {
      label: 'Avg Journey Score',
      value: avgJourney,
      isAlert: false,
      color: HEALTH_COLORS[scoreToHealth(avgJourney)],
    },
  ]

  return (
    <Grid container spacing={2} mb={3}>
      {kpis.map((kpi) => (
        <Grid key={kpi.label} size={{ xs: 6, md: 3 }}>
          <Paper
            elevation={0}
            sx={{
              p: 2,
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              textAlign: 'center',
            }}
          >
            <Typography
              variant="h4"
              sx={{ fontWeight: 700, color: kpi.color }}
            >
              {kpi.value}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {kpi.label}
            </Typography>
          </Paper>
        </Grid>
      ))}
    </Grid>
  )
}

// ─── Risk Heatmap ─────────────────────────────────────────────────────────────

const DIMENSIONS = [
  { key: 'vuln', label: 'Vulns', fn: getVulnHealth },
  { key: 'inc', label: 'Incidents', fn: getIncidentHealth },
  { key: 'eol', label: 'EOL', fn: getEolHealth },
  { key: 'journey', label: 'Journey', fn: getJourneyHealth },
  { key: 'exc', label: 'Exceptions', fn: getExceptionHealth },
  { key: 'change', label: 'Change', fn: getChangeHealth },
] as const

function HeatCell({ status }: { status: string }) {
  const bg =
    status === 'critical'
      ? '#FFEBEE'
      : status === 'warning'
        ? '#FFF3E0'
        : '#E8F5E9'
  const color =
    status === 'critical'
      ? '#C62828'
      : status === 'warning'
        ? '#E65100'
        : '#2E7D32'

  return (
    <Box
      sx={{
        bgcolor: bg,
        color,
        borderRadius: 1,
        px: 1,
        py: 0.5,
        fontSize: 11,
        fontWeight: 700,
        textAlign: 'center',
        textTransform: 'capitalize',
      }}
    >
      {status}
    </Box>
  )
}

function RiskHeatmap({ summaries }: { summaries: ApplicationSummary[] }) {
  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Box sx={{ minWidth: 720 }}>
        {/* Header */}
        <Box
          display="grid"
          gridTemplateColumns={`180px repeat(${DIMENSIONS.length}, 1fr)`}
          gap={0.5}
          mb={0.5}
        >
          <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
            Application
          </Typography>
          {DIMENSIONS.map((d) => (
            <Typography
              key={d.key}
              variant="caption"
              sx={{ fontWeight: 700, color: 'text.secondary', textAlign: 'center' }}
            >
              {d.label}
            </Typography>
          ))}
        </Box>

        {summaries.map((s) => (
          <Box
            key={s.id}
            display="grid"
            gridTemplateColumns={`180px repeat(${DIMENSIONS.length}, 1fr)`}
            gap={0.5}
            mb={0.5}
            alignItems="center"
          >
            <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
              {s.name}
            </Typography>
            {DIMENSIONS.map((d) => (
              <HeatCell key={d.key} status={d.fn(s)} />
            ))}
          </Box>
        ))}
      </Box>
    </Box>
  )
}

// ─── Worst Performers ─────────────────────────────────────────────────────────

function WorstPerformers({ summaries }: { summaries: ApplicationSummary[] }) {
  const panels = [
    {
      title: 'Critical Vulns Outside SLA',
      sorted: [...summaries].sort((a, b) => b.criticalVulnsOutsideSLA - a.criticalVulnsOutsideSLA),
      value: (s: ApplicationSummary) => s.criticalVulnsOutsideSLA,
      unit: 'critical',
    },
    {
      title: 'P1 Incidents',
      sorted: [...summaries].sort((a, b) => b.p1Incidents - a.p1Incidents),
      value: (s: ApplicationSummary) => s.p1Incidents,
      unit: 'P1',
    },
    {
      title: 'EOL Expired',
      sorted: [...summaries].sort((a, b) => b.eolExpired - a.eolExpired),
      value: (s: ApplicationSummary) => s.eolExpired,
      unit: 'expired',
    },
    {
      title: 'Overdue Exceptions',
      sorted: [...summaries].sort((a, b) => b.overdueExceptions - a.overdueExceptions),
      value: (s: ApplicationSummary) => s.overdueExceptions,
      unit: 'overdue',
    },
    {
      title: 'Change Failure Rate',
      sorted: [...summaries].sort((a, b) => b.changeFailureRate - a.changeFailureRate),
      value: (s: ApplicationSummary) => `${s.changeFailureRate}%`,
      unit: '',
    },
    {
      title: 'Lowest Journey Score',
      sorted: [...summaries].sort((a, b) => a.journeyScore - b.journeyScore),
      value: (s: ApplicationSummary) => s.journeyScore,
      unit: '/ 100',
    },
  ]

  return (
    <Grid container spacing={2}>
      {panels.map((panel) => (
        <Grid key={panel.title} size={{ xs: 12, sm: 6, lg: 4 }}>
          <Paper elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>
              {panel.title}
            </Typography>
            {panel.sorted.slice(0, 5).map((s, i) => (
              <Box
                key={s.id}
                display="flex"
                alignItems="center"
                gap={1}
                mb={0.75}
              >
                <Typography
                  variant="caption"
                  sx={{ color: 'text.secondary', minWidth: 16, fontWeight: 600 }}
                >
                  #{i + 1}
                </Typography>
                <Typography variant="body2" sx={{ flexGrow: 1 }} noWrap>
                  {s.name}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: 700,
                    color: HEALTH_COLORS[s.healthStatus],
                  }}
                >
                  {panel.value(s)} {panel.unit}
                </Typography>
              </Box>
            ))}
          </Paper>
        </Grid>
      ))}
    </Grid>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

const SORT_OPTIONS: { label: string; value: SortField }[] = [
  { label: 'Overall Score', value: 'overallScore' },
  { label: 'Name', value: 'name' },
  { label: 'Critical Vulns', value: 'criticalVulnsOutsideSLA' },
  { label: 'P1 Incidents', value: 'p1Incidents' },
  { label: 'EOL Expired', value: 'eolExpired' },
  { label: 'Journey Score', value: 'journeyScore' },
  { label: 'Overdue Exceptions', value: 'overdueExceptions' },
  { label: 'Change Failure Rate', value: 'changeFailureRate' },
]

type HealthFilter = 'all' | 'critical' | 'warning' | 'healthy'

// Maps persona → the owner name used in mock data
const PERSONA_OWNER: Partial<Record<string, string>> = {
  'application-owner': 'Leslie Parish',
}

export default function PortfolioOverview() {
  const { data: portfolio, isLoading: portfolioLoading } = usePortfolio('portfolio-001')
  const { data: summaries, isLoading: summariesLoading } = useApplicationSummaries()
  const { filters, setSearchQuery, setSortBy, toggleSortDirection } = useDashboardStore()
  const timeRange = useDashboardStore((s) => s.filters.timeRange)
  const persona = useDashboardStore((s) => s.persona)
  const [tab, setTab] = useState(0)
  const [healthFilter, setHealthFilter] = useState<HealthFilter>('all')

  const isAppOwner = persona === 'application-owner'
  const ownerName = PERSONA_OWNER[persona]

  // Reset tab when switching to app-owner (no Worst Performers tab available)
  useEffect(() => {
    if (isAppOwner && tab === 2) setTab(0)
  }, [isAppOwner, tab])

  // Filter summaries to only the persona's own apps when in app-owner mode
  const visibleSummaries = useMemo(() => {
    if (!summaries) return []
    if (!ownerName) return summaries
    return summaries.filter((s) => s.owner === ownerName)
  }, [summaries, ownerName])

  // Count apps per health status for chip badges (within visible scope)
  const healthCounts = useMemo(() => {
    return {
      critical: visibleSummaries.filter((s) => s.healthStatus === 'critical').length,
      warning:  visibleSummaries.filter((s) => s.healthStatus === 'warning').length,
      healthy:  visibleSummaries.filter((s) => s.healthStatus === 'healthy').length,
    }
  }, [visibleSummaries])

  const filtered = useMemo(() => {
    let result = visibleSummaries.filter((s) =>
      s.name.toLowerCase().includes(filters.searchQuery.toLowerCase()) ||
      s.owner.toLowerCase().includes(filters.searchQuery.toLowerCase()),
    )
    if (healthFilter !== 'all') {
      result = result.filter((s) => s.healthStatus === healthFilter)
    }
    result = [...result].sort((a, b) => {
      const field = filters.sortBy
      const av = a[field as keyof ApplicationSummary] as number | string
      const bv = b[field as keyof ApplicationSummary] as number | string
      let cmp = av < bv ? -1 : av > bv ? 1 : 0
      if (filters.sortDirection === 'desc') cmp = -cmp
      return cmp
    })
    return result
  }, [visibleSummaries, filters, healthFilter])

  if (portfolioLoading) {
    return (
      <Box display="flex" justifyContent="center" mt={8}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box>
      {/* Portfolio header */}
      <Box mb={3}>
        <Box display="flex" alignItems="center" gap={1.5} flexWrap="wrap">
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            {isAppOwner ? 'My Applications' : (portfolio?.name ?? 'Portfolio Overview')}
          </Typography>
          {!isAppOwner && portfolio && (
            <Chip
              label={portfolio.aggregateHealthStatus}
              color={healthToChipColor(portfolio.aggregateHealthStatus)}
              size="small"
            />
          )}
        </Box>
        <Typography variant="body2" color="text.secondary" mt={0.5}>
          {isAppOwner ? ownerName : portfolio?.owner}
          {' · '}
          {visibleSummaries.length} application{visibleSummaries.length !== 1 ? 's' : ''}
          {!isAppOwner && (
            <> · <strong>Score: {portfolio?.aggregateScore}/100</strong></>
          )}
          {' · '}
          <Box component="span" sx={{ color: 'primary.main', fontWeight: 600 }}>
            {timeRangeToLabel(timeRange)}
          </Box>
        </Typography>
      </Box>

      {/* KPI strip — scoped to visible apps */}
      {visibleSummaries.length > 0 ? (
        <AggregateKpiStrip summaries={visibleSummaries} />
      ) : summariesLoading ? (
        <Grid container spacing={2} mb={3}>
          {[0, 1, 2, 3].map((i) => (
            <Grid key={i} size={{ xs: 6, md: 3 }}>
              <Skeleton variant="rounded" height={80} />
            </Grid>
          ))}
        </Grid>
      ) : null}

      {/* Tabs */}
      <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Tab label="Applications" />
        <Tab label="Risk Heatmap" />
        {!isAppOwner && <Tab label="Worst Performers" />}
      </Tabs>

      {/* Tab: Applications */}
      {tab === 0 && (
        <>
          {/* Search + sort controls */}
          <Box display="flex" gap={1.5} mb={2} flexWrap="wrap" alignItems="center">
            <TextField
              size="small"
              placeholder="Search applications…"
              value={filters.searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              }}
              sx={{ minWidth: 220 }}
            />
            <Select
              size="small"
              value={filters.sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              sx={{ minWidth: 180 }}
            >
              {SORT_OPTIONS.map((o) => (
                <MenuItem key={o.value} value={o.value}>
                  {o.label}
                </MenuItem>
              ))}
            </Select>
            <Box
              onClick={toggleSortDirection}
              sx={{
                display: 'flex',
                alignItems: 'center',
                cursor: 'pointer',
                color: 'primary.main',
                userSelect: 'none',
                gap: 0.5,
              }}
            >
              {filters.sortDirection === 'asc' ? (
                <ArrowUpwardIcon fontSize="small" />
              ) : (
                <ArrowDownwardIcon fontSize="small" />
              )}
              <Typography variant="caption" sx={{ fontWeight: 600 }}>
                {filters.sortDirection === 'asc' ? 'Asc' : 'Desc'}
              </Typography>
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>
              Showing {filtered.length} of {visibleSummaries.length}
            </Typography>
          </Box>

          {/* Health filter chips */}
          <Box display="flex" gap={1} mb={2} flexWrap="wrap">
            {(
              [
                { key: 'all',      label: 'All',      count: summaries?.length ?? 0, color: undefined },
                { key: 'critical', label: 'Critical', count: healthCounts.critical,   color: 'error'   },
                { key: 'warning',  label: 'Warning',  count: healthCounts.warning,    color: 'warning' },
                { key: 'healthy',  label: 'Healthy',  count: healthCounts.healthy,    color: 'success' },
              ] as const
            ).map(({ key, label, count, color }) => (
              <Chip
                key={key}
                label={key === 'all' ? `All  ${visibleSummaries.length}` : `${label}  ${count}`}
                size="small"
                color={healthFilter === key ? color : 'default'}
                variant={healthFilter === key ? 'filled' : 'outlined'}
                onClick={() => setHealthFilter(key)}
                sx={{
                  fontWeight: healthFilter === key ? 700 : 400,
                  cursor: 'pointer',
                  '& .MuiChip-label': { gap: 1 },
                }}
              />
            ))}
          </Box>

          {summariesLoading ? (
            <Grid container spacing={2}>
              {Array.from({ length: 6 }).map((_, i) => (
                <Grid key={i} size={{ xs: 12, sm: 6, lg: 4 }}>
                  <Skeleton variant="rounded" height={200} />
                </Grid>
              ))}
            </Grid>
          ) : (
            <Grid container spacing={2}>
              {filtered.map((s) => (
                <Grid key={s.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                  <AppCard summary={s} />
                </Grid>
              ))}
            </Grid>
          )}
        </>
      )}

      {/* Tab: Risk Heatmap */}
      {tab === 1 && (
        <Paper elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
            Risk Heatmap — {isAppOwner ? 'My Applications' : 'All Applications'}
          </Typography>
          {summariesLoading ? (
            <CircularProgress />
          ) : visibleSummaries.length > 0 ? (
            <RiskHeatmap summaries={visibleSummaries} />
          ) : null}
        </Paper>
      )}

      {/* Tab: Worst Performers (portfolio-owner only) */}
      {tab === 2 && !isAppOwner && (
        <>
          <Divider sx={{ mb: 2 }} />
          {summariesLoading ? (
            <CircularProgress />
          ) : visibleSummaries.length > 0 ? (
            <WorstPerformers summaries={visibleSummaries} />
          ) : null}
        </>
      )}
    </Box>
  )
}
