import { useMemo } from 'react'
import {
  Autocomplete,
  Box,
  Chip,
  LinearProgress,
  Paper,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import CompareArrowsIcon from '@mui/icons-material/CompareArrows'
import { useSearchParams } from 'react-router-dom'
import { useApplication, useApplicationSummaries } from '../hooks/useApplicationData'
import { useDashboardStore } from '../store/dashboardStore'
import type { Application, ApplicationSummary, TimeRange } from '../types'
import {
  HEALTH_COLORS,
  healthToChipColor,
  scoreToHealth,
  formatHours,
  formatPercent,
  timeRangeToLabel,
} from '../utils/statusHelpers'

// ─── Winner/loser highlighting helpers ───────────────────────────────────────

type CellWinner = 'a' | 'b' | 'tie' | 'none'

function compareValues(a: number, b: number, lowerIsBetter: boolean): CellWinner {
  if (a === b) return 'tie'
  return lowerIsBetter ? (a < b ? 'a' : 'b') : (a > b ? 'a' : 'b')
}

function cellBg(winner: CellWinner, side: 'a' | 'b'): string | undefined {
  if (winner === 'tie' || winner === 'none') return undefined
  return winner === side ? '#E8F5E9' : '#FFEBEE'
}

function cellColor(winner: CellWinner, side: 'a' | 'b'): string {
  if (winner === 'tie' || winner === 'none') return 'inherit'
  return winner === side ? '#2E7D32' : '#C62828'
}

// ─── Table sub-components ─────────────────────────────────────────────────────

function SectionHeaderRow({ label }: { label: string }) {
  return (
    <TableRow>
      <TableCell
        colSpan={3}
        sx={{
          bgcolor: 'grey.100',
          fontWeight: 700,
          fontSize: 12,
          textTransform: 'uppercase',
          letterSpacing: 0.8,
          color: 'text.secondary',
          py: 0.75,
          borderTop: '2px solid',
          borderColor: 'divider',
        }}
      >
        {label}
      </TableCell>
    </TableRow>
  )
}

interface MetricRowProps {
  label: string
  valueA: string | number
  valueB: string | number
  rawA?: number
  rawB?: number
  lowerIsBetter?: boolean
  tooltip?: string
}

function MetricRow({ label, valueA, valueB, rawA, rawB, lowerIsBetter = true, tooltip }: MetricRowProps) {
  const numA = rawA ?? (typeof valueA === 'number' ? valueA : NaN)
  const numB = rawB ?? (typeof valueB === 'number' ? valueB : NaN)
  const winner: CellWinner = isNaN(numA) || isNaN(numB) ? 'none' : compareValues(numA, numB, lowerIsBetter)

  return (
    <TableRow hover>
      <TableCell
        sx={{
          fontSize: 13,
          color: 'text.secondary',
          borderRight: '1px solid',
          borderColor: 'divider',
          py: 0.75,
          pl: 3,
        }}
      >
        {tooltip ? (
          <Tooltip title={tooltip} placement="left" arrow>
            <span style={{ cursor: 'help', borderBottom: '1px dotted #bbb' }}>{label}</span>
          </Tooltip>
        ) : (
          label
        )}
      </TableCell>
      {(['a', 'b'] as const).map((side) => (
        <TableCell
          key={side}
          align="center"
          sx={{
            fontSize: 13,
            py: 0.75,
            bgcolor: cellBg(winner, side),
            color: cellColor(winner, side),
            fontWeight: winner !== 'none' && winner !== 'tie' && winner === side ? 700 : 400,
            borderRight: side === 'a' ? '1px solid' : undefined,
            borderColor: 'divider',
          }}
        >
          {side === 'a' ? valueA : valueB}
        </TableCell>
      ))}
    </TableRow>
  )
}

function ScoreBar({ score }: { score: number }) {
  const color = score >= 80 ? '#2E7D32' : score >= 60 ? '#E65100' : '#C62828'
  return (
    <LinearProgress
      variant="determinate"
      value={score}
      sx={{
        height: 6,
        borderRadius: 3,
        bgcolor: 'grey.200',
        '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 3 },
        mt: 0.5,
      }}
    />
  )
}

function AppHeaderCellContent({ app }: { app: Application }) {
  return (
    <Box display="flex" flexDirection="column" alignItems="center" gap={0.5}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, textAlign: 'center' }}>
        {app.name}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {app.owner}
      </Typography>
      <Chip
        label={app.healthStatus}
        color={healthToChipColor(app.healthStatus)}
        size="small"
        sx={{ fontSize: 10, height: 20 }}
      />
      <Box width="100%" maxWidth={140} mt={0.5}>
        <Box display="flex" justifyContent="space-between">
          <Typography variant="caption" color="text.secondary">Score</Typography>
          <Typography
            variant="caption"
            sx={{ fontWeight: 700, color: HEALTH_COLORS[scoreToHealth(app.overallScore)] }}
          >
            {app.overallScore}
          </Typography>
        </Box>
        <ScoreBar score={app.overallScore} />
      </Box>
    </Box>
  )
}

// ─── Comparison Table ─────────────────────────────────────────────────────────

function ComparisonTable({ appA, appB, timeRange }: { appA: Application; appB: Application; timeRange: TimeRange }) {
  const a = appA
  const b = appB

  const journeyRows = useMemo(() => {
    const allIds = Array.from(new Set([
      ...a.journeyScores.journeys.map((j) => j.journeyId),
      ...b.journeyScores.journeys.map((j) => j.journeyId),
    ])).slice(0, 4)
    return allIds.map((id) => {
      const ja = a.journeyScores.journeys.find((j) => j.journeyId === id)
      const jb = b.journeyScores.journeys.find((j) => j.journeyId === id)
      return {
        label: ja?.journeyName ?? jb?.journeyName ?? id,
        rawA: ja?.score ?? NaN,
        rawB: jb?.score ?? NaN,
        displayA: ja ? String(ja.score) : '—',
        displayB: jb ? String(jb.score) : '—',
      }
    })
  }, [a, b])

  return (
    <TableContainer
      component={Paper}
      elevation={0}
      sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}
    >
      <Table size="small" sx={{ tableLayout: 'fixed' }}>
        {/* Column headers */}
        <TableHead>
          <TableRow sx={{ bgcolor: 'grey.50' }}>
            <TableCell
              sx={{
                width: '34%',
                fontWeight: 700,
                fontSize: 12,
                color: 'text.secondary',
                borderRight: '1px solid',
                borderColor: 'divider',
              }}
            >
              {timeRangeToLabel(timeRange)}
            </TableCell>
            <TableCell
              align="center"
              sx={{
                width: '33%',
                fontWeight: 700,
                fontSize: 13,
                borderRight: '1px solid',
                borderColor: 'divider',
              }}
            >
              {a.name}
            </TableCell>
            <TableCell align="center" sx={{ width: '33%', fontWeight: 700, fontSize: 13 }}>
              {b.name}
            </TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {/* App header row */}
          <TableRow>
            <TableCell
              sx={{
                borderRight: '1px solid',
                borderColor: 'divider',
                py: 1.5,
                color: 'text.disabled',
                fontSize: 12,
              }}
            >
              Application
            </TableCell>
            <TableCell
              align="center"
              sx={{ borderRight: '1px solid', borderColor: 'divider', py: 1.5 }}
            >
              <AppHeaderCellContent app={a} />
            </TableCell>
            <TableCell align="center" sx={{ py: 1.5 }}>
              <AppHeaderCellContent app={b} />
            </TableCell>
          </TableRow>

          {/* ── OVERALL ── */}
          <SectionHeaderRow label="Overall" />
          <MetricRow label="Overall Score" valueA={a.overallScore} valueB={b.overallScore} lowerIsBetter={false} />

          {/* ── VULNERABILITIES ── */}
          <SectionHeaderRow label="Vulnerabilities" />
          <MetricRow label="Total Vulnerabilities" valueA={a.vulnerabilities.totalCount} valueB={b.vulnerabilities.totalCount} lowerIsBetter={true} />
          <MetricRow
            label="Critical Outside SLA"
            valueA={a.vulnerabilities.criticalOutsideSLA}
            valueB={b.vulnerabilities.criticalOutsideSLA}
            lowerIsBetter={true}
            tooltip="Critical severity vulnerabilities that have breached their remediation SLA"
          />
          <MetricRow
            label="High Outside SLA"
            valueA={a.vulnerabilities.bySeverity.find((s) => s.severity === 'high')?.outsideSLA ?? 0}
            valueB={b.vulnerabilities.bySeverity.find((s) => s.severity === 'high')?.outsideSLA ?? 0}
            lowerIsBetter={true}
          />
          <MetricRow
            label="Medium Outside SLA"
            valueA={a.vulnerabilities.bySeverity.find((s) => s.severity === 'medium')?.outsideSLA ?? 0}
            valueB={b.vulnerabilities.bySeverity.find((s) => s.severity === 'medium')?.outsideSLA ?? 0}
            lowerIsBetter={true}
          />

          {/* ── INCIDENTS ── */}
          <SectionHeaderRow label="Incidents" />
          <MetricRow label="Open Incidents" valueA={a.incidents.openCount} valueB={b.incidents.openCount} lowerIsBetter={true} />
          <MetricRow label="P1 (Critical)" valueA={a.incidents.p1Count} valueB={b.incidents.p1Count} lowerIsBetter={true} />
          <MetricRow label="P2 (High)" valueA={a.incidents.p2Count} valueB={b.incidents.p2Count} lowerIsBetter={true} />
          <MetricRow
            label="MTTR"
            valueA={formatHours(a.incidents.mttr)}
            valueB={formatHours(b.incidents.mttr)}
            rawA={a.incidents.mttr}
            rawB={b.incidents.mttr}
            lowerIsBetter={true}
            tooltip="Mean Time to Resolve — lower is better"
          />

          {/* ── END OF LIFE ── */}
          <SectionHeaderRow label="End of Life" />
          <MetricRow label="Total EOL Items"     valueA={a.endOfLife.totalCount}           valueB={b.endOfLife.totalCount}           lowerIsBetter={true} />
          <MetricRow label="Already Expired"     valueA={a.endOfLife.expiredCount}         valueB={b.endOfLife.expiredCount}         lowerIsBetter={true} />
          <MetricRow label="Expiring in 90 Days" valueA={a.endOfLife.expiringWithin90Days} valueB={b.endOfLife.expiringWithin90Days} lowerIsBetter={true} />
          <MetricRow label="VMs"                 valueA={a.endOfLife.vmCount}              valueB={b.endOfLife.vmCount}              lowerIsBetter={true} />
          <MetricRow label="Software"            valueA={a.endOfLife.softwareCount}        valueB={b.endOfLife.softwareCount}        lowerIsBetter={true} />

          {/* ── JOURNEY SCORES ── */}
          <SectionHeaderRow label="Journey Scores" />
          <MetricRow
            label="Overall Journey Score"
            valueA={a.journeyScores.overallScore}
            valueB={b.journeyScores.overallScore}
            lowerIsBetter={false}
            tooltip="Composite score across all customer journeys — higher is better"
          />
          {journeyRows.map((jr) => (
            <MetricRow
              key={jr.label}
              label={jr.label}
              valueA={jr.displayA}
              valueB={jr.displayB}
              rawA={jr.rawA}
              rawB={jr.rawB}
              lowerIsBetter={false}
            />
          ))}

          {/* ── EXCEPTIONS ── */}
          <SectionHeaderRow label="Archer Exceptions" />
          <MetricRow label="Open Exceptions" valueA={a.exceptions.openCount}          valueB={b.exceptions.openCount}          lowerIsBetter={true} />
          <MetricRow label="Overdue"         valueA={a.exceptions.overdueCount}       valueB={b.exceptions.overdueCount}       lowerIsBetter={true} />
          <MetricRow label="Approaching Due" valueA={a.exceptions.approachingDueCount} valueB={b.exceptions.approachingDueCount} lowerIsBetter={true} />

          {/* ── CHANGES / DORA ── */}
          <SectionHeaderRow label="Change / DORA" />
          <MetricRow
            label="Deploys (in window)"
            valueA={a.changes.deployCount}
            valueB={b.changes.deployCount}
            lowerIsBetter={false}
            tooltip="Higher deploy count indicates a faster delivery cadence"
          />
          <MetricRow
            label="Change Failure Rate"
            valueA={formatPercent(a.changes.failureRate)}
            valueB={formatPercent(b.changes.failureRate)}
            rawA={a.changes.failureRate}
            rawB={b.changes.failureRate}
            lowerIsBetter={true}
            tooltip="Percentage of deployments that caused failures — lower is better"
          />
          <MetricRow
            label="Mean Time to Restore"
            valueA={formatHours(a.changes.mtr)}
            valueB={formatHours(b.changes.mtr)}
            rawA={a.changes.mtr}
            rawB={b.changes.mtr}
            lowerIsBetter={true}
            tooltip="Average time to restore service after a change failure — lower is better"
          />
          <MetricRow
            label="Lead Time (avg)"
            valueA={formatHours(a.changes.leadTime)}
            valueB={formatHours(b.changes.leadTime)}
            rawA={a.changes.leadTime}
            rawB={b.changes.leadTime}
            lowerIsBetter={true}
            tooltip="Average time from commit to production — lower is better"
          />
        </TableBody>
      </Table>
    </TableContainer>
  )
}

// ─── App Selector Bar ─────────────────────────────────────────────────────────

function AppSelectorBar({
  summaries,
  summariesLoading,
  idA,
  idB,
  onSelectA,
  onSelectB,
}: {
  summaries: ApplicationSummary[]
  summariesLoading: boolean
  idA: string
  idB: string
  onSelectA: (s: ApplicationSummary | null) => void
  onSelectB: (s: ApplicationSummary | null) => void
}) {
  const selectedA = summaries.find((s) => s.id === idA) ?? null
  const selectedB = summaries.find((s) => s.id === idB) ?? null

  const renderOption = (props: React.HTMLAttributes<HTMLLIElement>, opt: ApplicationSummary) => (
    <Box component="li" {...props} key={opt.id}>
      <Box
        sx={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          bgcolor: HEALTH_COLORS[opt.healthStatus],
          mr: 1,
          flexShrink: 0,
        }}
      />
      <Typography variant="body2" sx={{ flexGrow: 1 }}>{opt.name}</Typography>
      <Typography variant="caption" color="text.secondary" sx={{ mr: 1 }}>{opt.owner}</Typography>
      <Typography
        variant="caption"
        sx={{ fontWeight: 700, color: HEALTH_COLORS[scoreToHealth(opt.overallScore)] }}
      >
        {opt.overallScore}
      </Typography>
    </Box>
  )

  return (
    <Paper
      elevation={0}
      sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2, mb: 3 }}
    >
      <Box display="flex" gap={2} flexWrap="wrap">
        <Autocomplete<ApplicationSummary>
          sx={{ minWidth: 280, flexGrow: 1 }}
          options={summaries}
          value={selectedA}
          onChange={(_e, val) => onSelectA(val)}
          getOptionLabel={(opt) => opt.name}
          getOptionDisabled={(opt) => opt.id === idB}
          isOptionEqualToValue={(opt, val) => opt.id === val.id}
          loading={summariesLoading}
          renderOption={renderOption}
          renderInput={(params) => (
            <TextField {...params} label="Application A" size="small" placeholder="Select an application…" />
          )}
        />
        <Autocomplete<ApplicationSummary>
          sx={{ minWidth: 280, flexGrow: 1 }}
          options={summaries}
          value={selectedB}
          onChange={(_e, val) => onSelectB(val)}
          getOptionLabel={(opt) => opt.name}
          getOptionDisabled={(opt) => opt.id === idA}
          isOptionEqualToValue={(opt, val) => opt.id === val.id}
          loading={summariesLoading}
          renderOption={renderOption}
          renderInput={(params) => (
            <TextField {...params} label="Application B" size="small" placeholder="Select an application…" />
          )}
        />
      </Box>
    </Paper>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AppComparison() {
  const [searchParams, setSearchParams] = useSearchParams()
  const idA = searchParams.get('a') ?? ''
  const idB = searchParams.get('b') ?? ''
  const timeRange = useDashboardStore((s) => s.filters.timeRange)

  const { data: summaries, isLoading: summariesLoading } = useApplicationSummaries()

  const { data: appA, isLoading: loadingA } = useApplication(idA, { enabled: !!idA })
  const { data: appB, isLoading: loadingB } = useApplication(idB, { enabled: !!idB })

  const handleSelectA = (s: ApplicationSummary | null) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      s ? next.set('a', s.id) : next.delete('a')
      return next
    })
  }
  const handleSelectB = (s: ApplicationSummary | null) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      s ? next.set('b', s.id) : next.delete('b')
      return next
    })
  }

  const bothLoading = (!!idA && loadingA) || (!!idB && loadingB)
  const bothReady = !!idA && !!idB && !!appA && !!appB

  return (
    <Box>
      <Box mb={3}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Application Comparison
        </Typography>
        <Typography variant="body2" color="text.secondary" mt={0.5}>
          Select two applications to compare side by side across all health dimensions.
        </Typography>
      </Box>

      <AppSelectorBar
        summaries={summaries ?? []}
        summariesLoading={summariesLoading}
        idA={idA}
        idB={idB}
        onSelectA={handleSelectA}
        onSelectB={handleSelectB}
      />

      {bothLoading && <Skeleton variant="rounded" height={600} />}

      {!bothLoading && !bothReady && (
        <Paper
          elevation={0}
          sx={{
            p: 6,
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            textAlign: 'center',
          }}
        >
          <CompareArrowsIcon
            sx={{ fontSize: 48, color: 'text.disabled', mb: 2, display: 'block', mx: 'auto' }}
          />
          <Typography variant="body1" color="text.secondary">
            {!idA && !idB
              ? 'Select two applications above to compare them side by side.'
              : 'Select a second application to begin the comparison.'}
          </Typography>
        </Paper>
      )}

      {bothReady && !bothLoading && (
        <ComparisonTable appA={appA} appB={appB} timeRange={timeRange} />
      )}
    </Box>
  )
}
