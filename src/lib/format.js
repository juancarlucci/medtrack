import { format, isToday, isYesterday, parseISO } from 'date-fns'

export function parseSymptomDateTime(dateStr, timeStr) {
  if (!dateStr) return new Date()
  const t = timeStr && /^\d{1,2}:\d{2}/.test(timeStr) ? timeStr : '12:00'
  const d = parseISO(`${dateStr}T${t.length === 5 ? t : '12:00'}:00`)
  return Number.isNaN(d.getTime()) ? new Date(dateStr) : d
}

export function formatSymptomWhen(dateStr, timeStr) {
  const d = parseSymptomDateTime(dateStr, timeStr)
  const timePart = timeStr ? format(d, 'h:mm a').toLowerCase() : ''
  let dayPart
  if (isToday(d)) dayPart = 'Today'
  else if (isYesterday(d)) dayPart = 'Yesterday'
  else dayPart = format(d, 'MMM d, yyyy')
  return timePart ? `${dayPart} · ${timePart}` : dayPart
}

export const SEVERITY_LEVEL = { mild: '1', moderate: '2', severe: '3' }
export const SEVERITY_LETTER = SEVERITY_LEVEL

export function formatSeverity(severity) {
  const name = { mild: 'Mild', moderate: 'Moderate', severe: 'Severe' }[severity]
  const level = SEVERITY_LEVEL[severity]
  if (!name || !level) return severity || ''
  return `${name} (${level})`
}
