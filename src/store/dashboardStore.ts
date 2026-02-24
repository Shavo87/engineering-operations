import { create } from 'zustand'
import type { DashboardFilters, Persona, SortField } from '../types'

interface DashboardState {
  filters: DashboardFilters
  persona: Persona
  setTimeRange: (range: DashboardFilters['timeRange']) => void
  setSearchQuery: (query: string) => void
  setSortBy: (field: SortField) => void
  toggleSortDirection: () => void
  setPersona: (persona: Persona) => void
}

export const useDashboardStore = create<DashboardState>((set) => ({
  filters: {
    timeRange: '30d',
    searchQuery: '',
    sortBy: 'overallScore',
    sortDirection: 'asc',
  },
  persona: 'portfolio-owner',

  setTimeRange: (range) =>
    set((state) => ({ filters: { ...state.filters, timeRange: range } })),

  setSearchQuery: (query) =>
    set((state) => ({ filters: { ...state.filters, searchQuery: query } })),

  setSortBy: (field) =>
    set((state) => ({
      filters: { ...state.filters, sortBy: field, sortDirection: 'desc' },
    })),

  toggleSortDirection: () =>
    set((state) => ({
      filters: {
        ...state.filters,
        sortDirection: state.filters.sortDirection === 'asc' ? 'desc' : 'asc',
      },
    })),

  setPersona: (persona) => set({ persona }),
}))
