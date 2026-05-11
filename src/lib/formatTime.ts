/** Convert total minutes to "H:MM" display string */
export function formatTime(totalMinutes: number): string {
  if (totalMinutes <= 0) return '0:00'
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  return `${h}:${String(m).padStart(2, '0')}`
}

/** Convert total minutes to decimal hours, rounded to 1dp */
export function toDecimalHours(totalMinutes: number): number {
  return Math.round((totalMinutes / 60) * 10) / 10
}
