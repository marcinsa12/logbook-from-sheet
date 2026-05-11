import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from '@/components/Layout'
import Dashboard from '@/pages/Dashboard'
import Logbook from '@/pages/Logbook'
import Reports from '@/pages/Reports'
import { FlightProvider } from '@/lib/FlightContext'

export default function App() {
  return (
    <FlightProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="logbook" element={<Logbook />} />
            <Route path="reports" element={<Reports />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </FlightProvider>
  )
}
