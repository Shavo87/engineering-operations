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
          px: 1.5,
          py: 0.5,
          fontSize: 12,
          fontWeight: 600,
          color: 'rgba(255,255,255,0.7)',
          borderColor: 'rgba(255,255,255,0.3)',
          '&.Mui-selected': {
            bgcolor: 'rgba(255,255,255,0.15)',
            color: '#fff',
          },
          '&:hover': {
            bgcolor: 'rgba(255,255,255,0.1)',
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
