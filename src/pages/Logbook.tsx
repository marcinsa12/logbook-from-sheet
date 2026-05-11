import { useState, useMemo } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type ColumnFiltersState,
} from '@tanstack/react-table'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useFlights } from '@/lib/FlightContext'
import { formatTime } from '@/lib/formatTime'
import type { Flight } from '@/lib/types'

function fmt(d: Date) {
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

const columns: ColumnDef<Flight>[] = [
  {
    accessorKey: 'date',
    header: 'Date',
    cell: ({ row }) => fmt(row.original.date),
    sortingFn: 'datetime',
  },
  {
    id: 'route',
    header: 'Route',
    cell: ({ row }) => {
      const { departureAirport, arrivalAirport, isXC } = row.original
      return (
        <span className="font-mono text-sm">
          {departureAirport}
          <span className="mx-1 text-muted-foreground">{isXC ? '→' : '↺'}</span>
          {arrivalAirport}
        </span>
      )
    },
    enableSorting: false,
  },
  {
    id: 'aircraft',
    header: 'Aircraft',
    cell: ({ row }) => (
      <div>
        <div className="font-medium text-sm">{row.original.aircraftType}</div>
        <div className="text-xs text-muted-foreground">{row.original.aircraftReg}</div>
      </div>
    ),
    enableSorting: false,
  },
  {
    accessorKey: 'totalTime',
    header: 'Total',
    cell: ({ getValue }) => formatTime(getValue<number>()),
  },
  {
    id: 'function',
    header: 'Function',
    cell: ({ row }) => {
      const { picFunctionTime, dualFunctionTime, coPilotFunctionTime, instructorFunctionTime } = row.original
      if (picFunctionTime > 0) return <Badge variant="outline">PIC</Badge>
      if (dualFunctionTime > 0) return <Badge variant="secondary">Dual</Badge>
      if (coPilotFunctionTime > 0) return <Badge variant="secondary">Co-Pilot</Badge>
      if (instructorFunctionTime > 0) return <Badge>Instructor</Badge>
      return null
    },
    enableSorting: false,
  },
  {
    id: 'conditions',
    header: 'Conditions',
    cell: ({ row }) => (
      <div className="flex gap-1">
        {row.original.isNight && <Badge className="bg-indigo-600 text-white text-xs">Night</Badge>}
        {row.original.isIFR && <Badge className="bg-amber-600 text-white text-xs">IFR</Badge>}
        {row.original.isXC && <Badge className="bg-emerald-600 text-white text-xs">XC</Badge>}
      </div>
    ),
    enableSorting: false,
  },
  {
    id: 'landings',
    header: 'Ldg',
    cell: ({ row }) => {
      const { dayLandings, nightLandings } = row.original
      const total = dayLandings + nightLandings
      return total > 0 ? String(total) : '-'
    },
    enableSorting: false,
  },
  {
    accessorKey: 'picName',
    header: 'PIC',
    cell: ({ getValue }) => <span className="text-sm">{getValue<string>()}</span>,
    enableSorting: false,
  },
  {
    accessorKey: 'remarks',
    header: 'Remarks',
    cell: ({ getValue }) => (
      <span className="text-sm text-muted-foreground line-clamp-1 max-w-48">{getValue<string>()}</span>
    ),
    enableSorting: false,
  },
]

export default function Logbook() {
  const { flights, loading, error } = useFlights()
  const [sorting, setSorting] = useState<SortingState>([{ id: 'date', desc: true }])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const [aircraftFilter, setAircraftFilter] = useState('all')
  const [functionFilter, setFunctionFilter] = useState('all')

  const aircraftTypes = useMemo(
    () => [...new Set(flights.map(f => f.aircraftType).filter(Boolean))].sort(),
    [flights],
  )

  const filtered = useMemo(() => {
    let data = flights
    if (aircraftFilter !== 'all') data = data.filter(f => f.aircraftType === aircraftFilter)
    if (functionFilter === 'pic') data = data.filter(f => f.picFunctionTime > 0)
    if (functionFilter === 'dual') data = data.filter(f => f.dualFunctionTime > 0)
    if (functionFilter === 'copilot') data = data.filter(f => f.coPilotFunctionTime > 0)
    if (functionFilter === 'instructor') data = data.filter(f => f.instructorFunctionTime > 0)
    return data
  }, [flights, aircraftFilter, functionFilter])

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting, columnFilters, globalFilter },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 25 } },
    globalFilterFn: (row, _columnId, filterValue: string) => {
      const q = filterValue.toLowerCase()
      const f = row.original
      return (
        f.departureAirport.toLowerCase().includes(q) ||
        f.arrivalAirport.toLowerCase().includes(q) ||
        f.aircraftType.toLowerCase().includes(q) ||
        f.aircraftReg.toLowerCase().includes(q) ||
        f.picName.toLowerCase().includes(q) ||
        f.remarks.toLowerCase().includes(q)
      )
    },
  })

  if (loading) return <div className="flex items-center justify-center py-24 text-muted-foreground">Loading flight data…</div>
  if (error) return <div className="py-24 text-center text-destructive">Error: {error}</div>

  const totalShown = table.getFilteredRowModel().rows.length
  const totalHours = table.getFilteredRowModel().rows.reduce((s, r) => s + r.original.totalTime, 0)

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Logbook</h1>
        <p className="text-muted-foreground mt-1">
          {totalShown} flights · {formatTime(totalHours)} total
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <Input
          placeholder="Search airports, aircraft, remarks…"
          value={globalFilter}
          onChange={e => setGlobalFilter(e.target.value)}
          className="max-w-xs"
        />
        <Select value={aircraftFilter} onValueChange={(v) => setAircraftFilter(v ?? 'all')}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Aircraft type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All aircraft</SelectItem>
            {aircraftTypes.map(t => (
              <SelectItem key={t} value={t}>{t}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={functionFilter} onValueChange={(v) => setFunctionFilter(v ?? 'all')}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Pilot function" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All functions</SelectItem>
            <SelectItem value="pic">PIC</SelectItem>
            <SelectItem value="dual">Dual</SelectItem>
            <SelectItem value="copilot">Co-Pilot</SelectItem>
            <SelectItem value="instructor">Instructor</SelectItem>
          </SelectContent>
        </Select>
        {(globalFilter || aircraftFilter !== 'all' || functionFilter !== 'all') && (
          <Button variant="ghost" size="sm" onClick={() => { setGlobalFilter(''); setAircraftFilter('all'); setFunctionFilter('all') }}>
            Clear filters
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="rounded-lg border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            {table.getHeaderGroups().map(hg => (
              <tr key={hg.id}>
                {hg.headers.map(header => (
                  <th
                    key={header.id}
                    className="px-3 py-2.5 text-left font-medium text-muted-foreground whitespace-nowrap"
                    onClick={header.column.getToggleSortingHandler()}
                    style={{ cursor: header.column.getCanSort() ? 'pointer' : 'default' }}
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                    {header.column.getIsSorted() === 'asc' && ' ↑'}
                    {header.column.getIsSorted() === 'desc' && ' ↓'}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center text-muted-foreground">
                  No flights match the current filters
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row, i) => (
                <tr
                  key={row.id}
                  className={i % 2 === 0 ? 'bg-background' : 'bg-muted/20'}
                >
                  {row.getVisibleCells().map(cell => (
                    <td key={cell.id} className="px-3 py-2 whitespace-nowrap">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
            Previous
          </Button>
          <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
