import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { fetchFlights } from './parseFlights'
import type { Flight } from './types'

interface FlightContextValue {
  flights: Flight[]
  loading: boolean
  error: string | null
}

const FlightContext = createContext<FlightContextValue>({
  flights: [],
  loading: true,
  error: null,
})

export function FlightProvider({ children }: { children: ReactNode }) {
  const [flights, setFlights] = useState<Flight[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchFlights()
      .then(setFlights)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Unknown error'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <FlightContext.Provider value={{ flights, loading, error }}>
      {children}
    </FlightContext.Provider>
  )
}

export function useFlights() {
  return useContext(FlightContext)
}
