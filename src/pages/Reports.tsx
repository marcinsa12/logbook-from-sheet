import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useFlights } from '@/lib/FlightContext'
import { formatTime } from '@/lib/formatTime'
import type { Flight } from '@/lib/types'

function fmt(d: Date) {
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function FlightMiniTable({ flights }: { flights: Flight[] }) {
  const [page, setPage] = useState(0)
  const pageSize = 20
  const total = flights.length
  const pageCount = Math.ceil(total / pageSize)
  const slice = flights.slice(page * pageSize, (page + 1) * pageSize)

  return (
    <div className="space-y-2">
      <div className="rounded-md border overflow-x-auto text-sm">
        <table className="w-full">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">Date</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">Route</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">Aircraft</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">Total</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">Night</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">IFR</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">Remarks</th>
            </tr>
          </thead>
          <tbody>
            {slice.map((f, i) => (
              <tr key={i} className={i % 2 === 0 ? 'bg-background' : 'bg-muted/20'}>
                <td className="px-3 py-1.5 whitespace-nowrap">{fmt(f.date)}</td>
                <td className="px-3 py-1.5 font-mono whitespace-nowrap">
                  {f.departureAirport}
                  <span className="mx-1 text-muted-foreground">{f.isXC ? '→' : '↺'}</span>
                  {f.arrivalAirport}
                </td>
                <td className="px-3 py-1.5 whitespace-nowrap">
                  <span className="font-medium">{f.aircraftType}</span>
                  <span className="text-muted-foreground ml-1 text-xs">{f.aircraftReg}</span>
                </td>
                <td className="px-3 py-1.5 tabular-nums">{formatTime(f.totalTime)}</td>
                <td className="px-3 py-1.5 tabular-nums">
                  {f.nightConditionTime > 0 ? formatTime(f.nightConditionTime) : '-'}
                </td>
                <td className="px-3 py-1.5 tabular-nums">
                  {f.ifrConditionTime > 0 ? formatTime(f.ifrConditionTime) : '-'}
                </td>
                <td className="px-3 py-1.5 text-muted-foreground max-w-xs truncate">{f.remarks}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pageCount > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">Page {page + 1} of {pageCount}</p>
          <div className="flex gap-1">
            <Button variant="outline" size="sm" onClick={() => setPage(p => p - 1)} disabled={page === 0}>Previous</Button>
            <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page >= pageCount - 1}>Next</Button>
          </div>
        </div>
      )}
    </div>
  )
}

interface ReportSectionProps {
  title: string
  count: number
  totalTime: number
  extraBadge?: React.ReactNode
  flights: Flight[]
  accentClass?: string
}

function ReportSection({ title, count, totalTime, extraBadge, flights, accentClass = 'bg-primary' }: ReportSectionProps) {
  const [open, setOpen] = useState(false)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${accentClass}`} />
              <CardTitle className="text-base">{title}</CardTitle>
            </div>
            <div className="flex items-center gap-3 text-sm text-muted-foreground pl-4">
              <span><strong className="text-foreground">{count}</strong> flights</span>
              <span>·</span>
              <span><strong className="text-foreground">{formatTime(totalTime)}</strong> total</span>
              {extraBadge}
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setOpen(o => !o)}>
            {open ? 'Hide' : 'Show flights'}
          </Button>
        </div>
      </CardHeader>
      {open && (
        <CardContent>
          {count === 0 ? (
            <p className="text-sm text-muted-foreground">No matching flights.</p>
          ) : (
            <FlightMiniTable flights={flights} />
          )}
        </CardContent>
      )}
    </Card>
  )
}

export default function Reports() {
  const { flights, loading, error } = useFlights()

  if (loading) return <div className="flex items-center justify-center py-24 text-muted-foreground">Loading flight data…</div>
  if (error) return <div className="py-24 text-center text-destructive">Error: {error}</div>

  const xcFlights = flights.filter(f => f.isXC)
  const nightFlights = flights.filter(f => f.isNight)
  const ifrFlights = flights.filter(f => f.isIFR)
  const simFlights = flights.filter(f => f.simTime > 0)

  const xcTime = xcFlights.reduce((s, f) => s + f.totalTime, 0)
  const nightTime = nightFlights.reduce((s, f) => s + f.nightConditionTime, 0)
  const ifrTime = ifrFlights.reduce((s, f) => s + f.ifrConditionTime, 0)
  const simTime = simFlights.reduce((s, f) => s + f.simTime, 0)

  // Breakdown per aircraft: total time and PIC time
  const timeByType: Record<string, number> = {}
  const picByType: Record<string, number> = {}
  for (const f of flights) {
    if (!f.aircraftType) continue
    timeByType[f.aircraftType] = (timeByType[f.aircraftType] ?? 0) + f.totalTime
    if (f.picFunctionTime > 0) {
      picByType[f.aircraftType] = (picByType[f.aircraftType] ?? 0) + f.picFunctionTime
    }
  }
  const topTotal = Object.entries(timeByType).sort(([, a], [, b]) => b - a)[0]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
        <p className="text-muted-foreground mt-1">Filtered views and summaries of your {flights.length} flights</p>
      </div>

      <div className="space-y-4">
        <ReportSection
          title="Cross-Country Flights"
          count={xcFlights.length}
          totalTime={xcTime}
          flights={xcFlights}
          accentClass="bg-emerald-500"
          extraBadge={
            <Badge variant="outline" className="text-emerald-700 border-emerald-300">XC</Badge>
          }
        />

        <ReportSection
          title="Night Flights"
          count={nightFlights.length}
          totalTime={nightTime}
          flights={nightFlights}
          accentClass="bg-indigo-500"
          extraBadge={
            <Badge variant="outline" className="text-indigo-700 border-indigo-300">Night</Badge>
          }
        />

        <ReportSection
          title="IFR Flights"
          count={ifrFlights.length}
          totalTime={ifrTime}
          flights={ifrFlights}
          accentClass="bg-amber-500"
          extraBadge={
            <Badge variant="outline" className="text-amber-700 border-amber-300">IFR</Badge>
          }
        />

        {simFlights.length > 0 && (
          <ReportSection
            title="Simulator Sessions"
            count={simFlights.length}
            totalTime={simTime}
            flights={simFlights}
            accentClass="bg-slate-500"
            extraBadge={
              <Badge variant="outline" className="text-slate-700 border-slate-300">SIM</Badge>
            }
          />
        )}

        {/* Aircraft Summary Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Time by Aircraft</CardTitle>
          </CardHeader>
          <CardContent>
            {/* header */}
            <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-4 pb-1 mb-1 border-b text-xs text-muted-foreground">
              <span>Aircraft</span>
              <span className="w-32" />
              <span className="w-14 text-right">Total</span>
              <span className="w-16 text-right">PIC</span>
            </div>
            <div className="divide-y">
              {Object.entries(timeByType)
                .sort(([, a], [, b]) => b - a)
                .map(([type, mins]) => {
                  const picMins = picByType[type] ?? 0
                  return (
                    <div key={type} className="grid grid-cols-[1fr_auto_auto_auto] gap-x-4 items-center py-2">
                      <span className="text-sm font-medium">{type}</span>
                      <div className="w-32 bg-muted rounded-full h-1.5">
                        <div
                          className="bg-primary rounded-full h-1.5"
                          style={{ width: `${Math.round((mins / (topTotal?.[1] ?? 1)) * 100)}%` }}
                        />
                      </div>
                      <span className="text-sm tabular-nums w-14 text-right">{formatTime(mins)}</span>
                      <span className="text-sm tabular-nums w-16 text-right text-muted-foreground">
                        {picMins > 0 ? formatTime(picMins) : '—'}
                      </span>
                    </div>
                  )
                })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
