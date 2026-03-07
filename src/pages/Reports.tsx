import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  Snackbar,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import SecurityIcon from '@mui/icons-material/Security'
import BugReportIcon from '@mui/icons-material/BugReport'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import RouteIcon from '@mui/icons-material/Route'
import SpeedIcon from '@mui/icons-material/Speed'
import GavelIcon from '@mui/icons-material/Gavel'
import AssessmentIcon from '@mui/icons-material/Assessment'
import DownloadIcon from '@mui/icons-material/Download'
import { useDashboardStore } from '../store/dashboardStore'
import { timeRangeToLabel } from '../utils/statusHelpers'
import { MOCK_APPLICATIONS } from '../data/mockData'
import {
  exportVulnerabilityReport,
  exportIncidentReport,
  exportEolReport,
  exportJourneyReport,
} from '../utils/csvExport'

interface ReportCard {
  icon: React.ReactNode
  title: string
  description: string
  category: string
  available: boolean
  lastGenerated?: string
  exportKey?: 'vulnerability' | 'incident' | 'eol' | 'journey'
}

const REPORTS: ReportCard[] = [
  {
    icon: <SecurityIcon />,
    title: 'Vulnerability Compliance Report',
    description:
      'SLA breach summary across all applications. Shows critical and high vulnerabilities outside remediation SLA — ordered by breach severity.',
    category: 'Security',
    available: true,
    lastGenerated: 'Feb 24, 2026',
    exportKey: 'vulnerability',
  },
  {
    icon: <BugReportIcon />,
    title: 'Incident Summary Report',
    description:
      'P1 and P2 incident counts, MTTR trends, and unresolved incident ageing across the portfolio for the selected time window.',
    category: 'Reliability',
    available: true,
    lastGenerated: 'Feb 24, 2026',
    exportKey: 'incident',
  },
  {
    icon: <WarningAmberIcon />,
    title: 'End of Life Risk Report',
    description:
      'All expired and near-expiry VM and software components. Highlights items past their EOL date that have not yet been remediated.',
    category: 'Risk',
    available: true,
    lastGenerated: 'Feb 23, 2026',
    exportKey: 'eol',
  },
  {
    icon: <RouteIcon />,
    title: 'Journey Performance Report',
    description:
      'Customer journey scores per application and per journey type. Identifies lowest-performing journeys and regression trends.',
    category: 'Experience',
    available: true,
    lastGenerated: 'Feb 22, 2026',
    exportKey: 'journey',
  },
  {
    icon: <SpeedIcon />,
    title: 'Change & DORA Metrics Report',
    description:
      'Deployment frequency, change failure rate, mean time to restore, and lead time for changes across all applications.',
    category: 'Engineering',
    available: false,
  },
  {
    icon: <GavelIcon />,
    title: 'Archer Exception Report',
    description:
      'Open and overdue risk exceptions sourced from Archer GRC. Groups by risk level and exception owner for escalation tracking.',
    category: 'Compliance',
    available: false,
  },
  {
    icon: <AssessmentIcon />,
    title: 'Executive Portfolio Dashboard',
    description:
      'Single-page PDF roll-up for steering committee — portfolio health score, top risks, trend direction, and action items.',
    category: 'Executive',
    available: false,
  },
]

const CATEGORY_COLORS: Record<string, string> = {
  Security:    '#C62828',
  Reliability: '#E65100',
  Risk:        '#F57F17',
  Experience:  '#1565C0',
  Engineering: '#2E7D32',
  Compliance:  '#6A1B9A',
  Executive:   '#37474F',
}

export default function Reports() {
  const [toastOpen, setToastOpen] = useState(false)
  const [toastMsg, setToastMsg] = useState('')
  const timeRange = useDashboardStore((s) => s.filters.timeRange)
  const persona = useDashboardStore((s) => s.persona)

  function handleGenerate(report: ReportCard) {
    const apps =
      persona === 'application-owner'
        ? MOCK_APPLICATIONS.filter((a) => a.id === 'app-001')
        : MOCK_APPLICATIONS

    switch (report.exportKey) {
      case 'vulnerability': exportVulnerabilityReport(apps); break
      case 'incident':      exportIncidentReport(apps);      break
      case 'eol':           exportEolReport(apps);           break
      case 'journey':       exportJourneyReport(apps);       break
    }

    setToastMsg(`Downloaded "${report.title}" as CSV`)
    setToastOpen(true)
  }

  return (
    <Box>
      {/* Page header */}
      <Box mb={3}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Reports
        </Typography>
        <Typography variant="body2" color="text.secondary" mt={0.5}>
          Generate and download operational reports for the selected time window:{' '}
          <strong>{timeRangeToLabel(timeRange)}</strong>. Change the time range
          in the top nav to update report scope.
        </Typography>
      </Box>

      <Grid container spacing={2}>
        {REPORTS.map((report) => (
          <Grid key={report.title} size={{ xs: 12, sm: 6, lg: 4 }}>
            <Card
              elevation={0}
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 2,
                transition: 'box-shadow 0.2s',
                '&:hover': report.available ? { boxShadow: 4 } : {},
                opacity: report.available ? 1 : 0.65,
              }}
            >
              <CardContent sx={{ flexGrow: 1, p: 2.5 }}>
                {/* Category + available badge */}
                <Box display="flex" alignItems="center" justifyContent="space-between" mb={1.5}>
                  <Chip
                    label={report.category}
                    size="small"
                    sx={{
                      fontSize: 11,
                      height: 20,
                      fontWeight: 600,
                      bgcolor: `${CATEGORY_COLORS[report.category]}18`,
                      color: CATEGORY_COLORS[report.category],
                    }}
                  />
                  {!report.available && (
                    <Chip
                      label="Coming soon"
                      size="small"
                      variant="outlined"
                      sx={{ fontSize: 10, height: 20 }}
                    />
                  )}
                </Box>

                {/* Icon + title */}
                <Box display="flex" alignItems="flex-start" gap={1.5} mb={1}>
                  <Box
                    sx={{
                      color: report.available
                        ? CATEGORY_COLORS[report.category]
                        : 'text.disabled',
                      mt: 0.25,
                      flexShrink: 0,
                    }}
                  >
                    {report.icon}
                  </Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
                    {report.title}
                  </Typography>
                </Box>

                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                  {report.description}
                </Typography>

                {report.lastGenerated && (
                  <Typography variant="caption" color="text.disabled" mt={1} display="block">
                    Last generated: {report.lastGenerated}
                  </Typography>
                )}
              </CardContent>

              {/* Action */}
              <Box px={2.5} pb={2}>
                <Button
                  variant={report.available ? 'contained' : 'outlined'}
                  size="small"
                  fullWidth
                  disabled={!report.available}
                  startIcon={<DownloadIcon />}
                  onClick={() => handleGenerate(report)}
                  disableElevation
                >
                  {report.available ? 'Generate Report' : 'Not yet available'}
                </Button>
              </Box>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Snackbar
        open={toastOpen}
        onClose={() => setToastOpen(false)}
        message={toastMsg}
        autoHideDuration={3500}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </Box>
  )
}
