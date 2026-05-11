import type { Flight } from './types'

const SHEET_ID = import.meta.env.VITE_SHEET_ID
const SHEET_NAMES = import.meta.env.VITE_SHEET_NAMES.split(',')

function gvizUrl(sheet: string) {
  return `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(sheet)}`
}

/** Parse time string like "1:26:00", "0:38:00", "12:08:00" → total minutes */
function parseTimeToMinutes(val: string | null | undefined): number {
  if (!val) return 0
  const parts = String(val).trim().split(':')
  if (parts.length < 2) return 0
  const h = parseInt(parts[0], 10) || 0
  const m = parseInt(parts[1], 10) || 0
  return h * 60 + m
}

/** Parse date from "YYYY-MM-DD" or "DD/MM/YYYY" → Date */
function parseDate(val: string | null | undefined): Date | null {
  if (!val) return null
  const s = String(val).trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const d = new Date(s)
    return isNaN(d.getTime()) ? null : d
  }
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) {
    const [day, month, year] = s.split('/').map(Number)
    const d = new Date(year, month - 1, day)
    return isNaN(d.getTime()) ? null : d
  }
  return null
}

function parseIntSafe(val: string | null | undefined): number {
  if (!val) return 0
  const n = parseInt(String(val).trim(), 10)
  return isNaN(n) ? 0 : n
}

function getString(val: unknown): string {
  if (val === null || val === undefined) return ''
  return String(val).trim()
}

/** Extract cell value from gviz row cell */
function cellValue(cell: { v?: unknown; f?: string } | null | undefined): string {
  if (!cell) return ''
  const v = cell.f ?? cell.v
  if (v === null || v === undefined) return ''
  return String(v).trim()
}

type GvizRow = { c: Array<{ v?: unknown; f?: string } | null> }

async function fetchSheet(sheetName: string): Promise<GvizRow[]> {
  const res = await fetch(gvizUrl(sheetName))
  if (!res.ok) throw new Error(`Failed to fetch sheet "${sheetName}": ${res.status}`)
  const text = await res.text()
  const jsonMatch = text.match(/google\.visualization\.Query\.setResponse\((\{[\s\S]*\})\)/)
  if (!jsonMatch) throw new Error(`Unexpected response format for sheet "${sheetName}"`)
  const data = JSON.parse(jsonMatch[1]) as { table: { rows: GvizRow[] } }
  return data.table.rows ?? []
}

function parseRows(rows: GvizRow[]): Flight[] {
  const flights: Flight[] = []
  for (const row of rows) {
    const cells = row.c ?? []
    const rawDate = cellValue(cells[0])

    if (!rawDate || rawDate === 'Date') continue
    const dateObj = parseDate(rawDate)
    if (!dateObj) continue

    const depAirport = getString(cellValue(cells[1]))
    const arrAirport = getString(cellValue(cells[3]))
    const totalTime = parseTimeToMinutes(cellValue(cells[10]))
    const nightCond = parseTimeToMinutes(cellValue(cells[16]))
    const ifrCond = parseTimeToMinutes(cellValue(cells[17]))
    const simType = getString(cellValue(cells[23]))
    const rawAircraftType = getString(cellValue(cells[5]))
    // Simulator equipment types (e.g. "FNPT II") share the same value in both
    // the aircraft type column and the sim type column — exclude them from aircraftType.
    const aircraftType = rawAircraftType && rawAircraftType !== simType ? rawAircraftType : ''

    flights.push({
      date: dateObj,
      dateRaw: rawDate,
      departureAirport: depAirport,
      departureTime: getString(cellValue(cells[2])),
      arrivalAirport: arrAirport,
      arrivalTime: getString(cellValue(cells[4])),
      aircraftType,
      aircraftReg: getString(cellValue(cells[6])),
      seTime: parseTimeToMinutes(cellValue(cells[7])),
      meTime: parseTimeToMinutes(cellValue(cells[8])),
      multiPilotTime: parseTimeToMinutes(cellValue(cells[9])),
      totalTime,
      picName: getString(cellValue(cells[11])),
      dayTakeoffs: parseIntSafe(cellValue(cells[12])),
      nightTakeoffs: parseIntSafe(cellValue(cells[13])),
      dayLandings: parseIntSafe(cellValue(cells[14])),
      nightLandings: parseIntSafe(cellValue(cells[15])),
      nightConditionTime: nightCond,
      ifrConditionTime: ifrCond,
      picFunctionTime: parseTimeToMinutes(cellValue(cells[18])),
      coPilotFunctionTime: parseTimeToMinutes(cellValue(cells[19])),
      dualFunctionTime: parseTimeToMinutes(cellValue(cells[20])),
      instructorFunctionTime: parseTimeToMinutes(cellValue(cells[21])),
      simDate: getString(cellValue(cells[22])),
      simType,
      simTime: parseTimeToMinutes(cellValue(cells[24])),
      remarks: getString(cellValue(cells[25])),
      isXC: depAirport !== '' && arrAirport !== '' && depAirport !== arrAirport,
      isNight: nightCond > 0,
      isIFR: ifrCond > 0,
    })
  }
  return flights
}

export async function fetchFlights(): Promise<Flight[]> {
  const allRows = await Promise.all(SHEET_NAMES.map(fetchSheet))
  const flights = allRows.flatMap(parseRows)
  return flights.sort((a, b) => a.date.getTime() - b.date.getTime())
}
