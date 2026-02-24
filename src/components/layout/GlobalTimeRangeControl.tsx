import { ToggleButton, ToggleButtonGroup } from '@mui/material'
import type { TimeRange } from '../../types'
import { useDashboardStore } from '../../store/dashboardStore'

const OPTIONS: { label: string; value: TimeRange }[] = [
  { label: '7D', value: '7d' },
  { label: '30D', value: '30d' },
  { label: '90D', value: '90d' },
  { label: '6M', value: '6m' },
  { label: '1Y', value: '1y' },
]

export function GlobalTimeRangeControl() {
  const timeRange = useDashboardStore((s) => s.filters.timeRange)
  const setTimeRange = useDashboardStore((s) => s.setTimeRange)

  return (
    <ToggleButtonGroup
      value={timeRange}
      exclusive
      onChange={(_e, value: TimeRange | null) => {
        if (value) setTimeRange(value)
      }}
      size="small"
      sx={{
        '& .MuiToggleButton-root': {
          px: 1.25,
          py: 0.4,
          fontSize: 12,
          fontWeight: 500,
          color: 'text.secondary',
          borderColor: 'divider',
          textTransform: 'none',
          '&.Mui-selected': {
            bgcolor: 'primary.main',
            color: '#fff',
            borderColor: 'primary.main',
            fontWeight: 600,
            '&:hover': {
              bgcolor: 'primary.dark',
            },
          },
          '&:hover': {
            bgcolor: 'grey.100',
          },
        },
      }}
    >
      {OPTIONS.map((opt) => (
        <ToggleButton key={opt.value} value={opt.value}>
          {opt.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  )
}
