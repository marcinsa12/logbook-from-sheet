import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useFlights } from '@/lib/FlightContext'
import { formatTime } from '@/lib/formatTime'
import type { Flight } from '@/lib/types'

const CHART_COLORS = [
  '#2563eb', '#16a34a', '#d97706', '#dc2626', '#7c3aed',
  '#0891b2', '#db2777', '#65a30d', '#ea580c', '#6366f1',
]

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      </CardContent>
    </Card>
  )
}

function computeStats(flights: Flight[]) {
  const totalMinutes = flights.reduce((s, f) => s + f.totalTime, 0)
  const nightMinutes = flights.reduce((s, f) => s + f.nightConditionTime, 0)
  const ifrMinutes = flights.reduce((s, f) => s + f.ifrConditionTime, 0)
  const totalLandings = flights.reduce((s, f) => s + f.dayLandings + f.nightLandings, 0)
  const aircraftTypes = new Set(flights.map(f => f.aircraftType).filter(Boolean))
  const xcCount = flights.filter(f => f.isXC).length

  // Hours per year
  const byYear: Record<string, number> = {}
  for (const f of flights) {
    const y = String(f.date.getFullYear())
    byYear[y] = (byYear[y] ?? 0) + f.totalTime
  }
  const yearData = Object.entries(byYear)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([year, mins]) => ({ year, hours: Math.round((mins / 60) * 10) / 10 }))

  // Hours by aircraft type
  const byType: Record<string, number> = {}
  for (const f of flights) {
    if (!f.aircraftType) continue
    byType[f.aircraftType] = (byType[f.aircraftType] ?? 0) + f.totalTime
  }
  const typeData = Object.entries(byType)
    .sort(([, a], [, b]) => b - a)
    .map(([type, mins]) => ({ type, hours: Math.round((mins / 60) * 10) / 10 }))

  // Hours by pilot function
  const functionData = [
    { fn: 'PIC', hours: Math.round((flights.reduce((s, f) => s + f.picFunctionTime, 0) / 60) * 10) / 10 },
    { fn: 'Dual', hours: Math.round((flights.reduce((s, f) => s + f.dualFunctionTime, 0) / 60) * 10) / 10 },
    { fn: 'Co-Pilot', hours: Math.round((flights.reduce((s, f) => s + f.coPilotFunctionTime, 0) / 60) * 10) / 10 },
    { fn: 'Instructor', hours: Math.round((flights.reduce((s, f) => s + f.instructorFunctionTime, 0) / 60) * 10) / 10 },
  ].filter(d => d.hours > 0)

  return { totalMinutes, nightMinutes, ifrMinutes, totalLandings, aircraftTypes, xcCount, yearData, typeData, functionData }
}

export default function Dashboard() {
  const { flights, loading, error } = useFlights()

  if (loading) return <div className="flex items-center justify-center py-24 text-muted-foreground">Loading flight data…</div>
  if (error) return <div className="py-24 text-center text-destructive">Error: {error}</div>

  const { totalMinutes, nightMinutes, ifrMinutes, totalLandings, aircraftTypes, xcCount, yearData, typeData, functionData } = computeStats(flights)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">{flights.length} flights recorded</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Total Hours" value={formatTime(totalMinutes)} />
        <StatCard label="Total Flights" value={String(flights.length)} />
        <StatCard label="Aircraft Types" value={String(aircraftTypes.size)} />
        <StatCard label="Total Landings" value={String(totalLandings)} />
        <StatCard label="Night Hours" value={formatTime(nightMinutes)} />
        <StatCard label="IFR Hours" value={formatTime(ifrMinutes)} sub={`${xcCount} XC flights`} />
      </div>

      {/* Charts — row 1: years + pilot function side by side */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Flight Hours per Year</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={yearData} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
                <XAxis dataKey="year" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} unit="h" />
                <Tooltip formatter={(v) => [`${v}h`, 'Hours']} />
                <Bar dataKey="hours" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Hours by Pilot Function</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={functionData} layout="vertical" margin={{ top: 4, right: 40, left: 8, bottom: 4 }}>
                <XAxis type="number" tick={{ fontSize: 12 }} unit="h" />
                <YAxis dataKey="fn" type="category" tick={{ fontSize: 13 }} width={80} />
                <Tooltip formatter={(v) => [`${v}h`, 'Hours']} />
                <Bar dataKey="hours" fill="#7c3aed" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Charts — row 2: aircraft type full width */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Hours by Aircraft Type</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={Math.max(200, typeData.length * 36)}>
            <BarChart data={typeData} layout="vertical" margin={{ top: 4, right: 48, left: 8, bottom: 4 }}>
              <XAxis type="number" tick={{ fontSize: 12 }} unit="h" />
              <YAxis dataKey="type" type="category" tick={{ fontSize: 12 }} width={140} />
              <Tooltip formatter={(v) => [`${v}h`, 'Hours']} />
              <Bar dataKey="hours" radius={[0, 4, 4, 0]}>
                {typeData.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}
