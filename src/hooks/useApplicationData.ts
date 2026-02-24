import { useQuery } from '@tanstack/react-query'
import {
  MOCK_APPLICATIONS,
  MOCK_APPLICATION_SUMMARIES,
  MOCK_PORTFOLIO,
} from '../data/mockData'
import type { Application, ApplicationSummary, Portfolio } from '../types'

// Simulated network delay to exercise loading/skeleton states
const delay = (ms: number) => new Promise((res) => setTimeout(res, ms))

export function useApplication(appId: string) {
  return useQuery<Application>({
    queryKey: ['application', appId],
    queryFn: async () => {
      await delay(300 + Math.random() * 100)
      const app = MOCK_APPLICATIONS.find((a) => a.id === appId)
      if (!app) throw new Error(`Application ${appId} not found`)
      return app
    },
    staleTime: 5 * 60 * 1000,
  })
}

export function useApplicationSummaries() {
  return useQuery<ApplicationSummary[]>({
    queryKey: ['applicationSummaries'],
    queryFn: async () => {
      await delay(350 + Math.random() * 100)
      return MOCK_APPLICATION_SUMMARIES
    },
    staleTime: 5 * 60 * 1000,
  })
}

export function usePortfolio(portfolioId: string) {
  return useQuery<Portfolio>({
    queryKey: ['portfolio', portfolioId],
    queryFn: async () => {
      await delay(300 + Math.random() * 100)
      if (MOCK_PORTFOLIO.id !== portfolioId) {
        throw new Error(`Portfolio ${portfolioId} not found`)
      }
      return MOCK_PORTFOLIO
    },
    staleTime: 5 * 60 * 1000,
  })
}
