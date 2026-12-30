/** Cool hues only — warm colors reserved for symptom severity */
export const LANE_COLORS = [
  '#7a9ec4', '#8b9ec8', '#6b8fb5', '#5a8ab0',
  '#9b8ec4', '#7b8fc9', '#6a9eaa', '#8aa4b8',
  '#8899b8', '#7a8fa8',
]

export const UNCORRELATED_LANE = '#8b919d'

export const SEVERITY_COLORS = {
  severe: '#d48484',
  moderate: '#d4b06a',
  mild: '#7aab88',
}

export function isLinkedSymptom(symptom, medications) {
  if (symptom.medicationId == null || symptom.medicationId === '') return false
  return medications.some(m => m.id == symptom.medicationId)
}

export function sortedMeds(meds) {
  return [...meds].sort((a, b) => new Date(a.startDate) - new Date(b.startDate))
}

export function getDateRange(meds, syms) {
  const dates = [
    ...meds.map(m => new Date(m.startDate)),
    ...meds.filter(m => m.endDate).map(m => new Date(m.endDate)),
    ...syms.map(s => new Date(s.date)),
    new Date(),
  ]
  const minD = new Date(Math.min(...dates.map(d => d.getTime())))
  const maxD = new Date(Math.max(...dates.map(d => d.getTime())))
  minD.setDate(minD.getDate() - 14)
  maxD.setDate(maxD.getDate() + 21)
  return { minD, maxD }
}

export function fmtDate(d) {
  try {
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return String(d)
  }
}

export const LANE_ROW_BASE = 46
export const MARKER_LAYOUT = { minGap: 26, yStep: 48, maxOffset: 48 }
/** Stem + diamond extent from marker center (severe worst case). */
export const MARKER_VERTICAL_PAD = 22

/** Vertical offsets (px) so timeline markers closer than minGap don't overlap. */
export function layoutMarkerOffsets(symptoms, getX, opts = MARKER_LAYOUT) {
  const { minGap = 26, yStep = 48, maxOffset = 48 } = opts
  const offsets = new Map()
  if (!symptoms.length) return offsets

  const sorted = [...symptoms].sort((a, b) => getX(a) - getX(b) || (a.id || 0) - (b.id || 0))

  const assignCluster = cluster => {
    const n = cluster.length
    if (n === 1) {
      offsets.set(cluster[0].id, 0)
      return
    }
    const step = Math.min(yStep, (2 * maxOffset) / (n - 1))
    cluster.forEach((s, i) => {
      const pos = i - (n - 1) / 2
      offsets.set(s.id, pos * step)
    })
  }

  let cluster = [sorted[0]]
  for (let i = 1; i < sorted.length; i++) {
    const s = sorted[i]
    const prev = cluster[cluster.length - 1]
    if (getX(s) - getX(prev) < minGap) cluster.push(s)
    else {
      assignCluster(cluster)
      cluster = [s]
    }
  }
  assignCluster(cluster)
  return offsets
}

export function maxStackOffset(symptoms, getX, opts = MARKER_LAYOUT) {
  if (!symptoms?.length) return 0
  const offsets = layoutMarkerOffsets(symptoms, getX, opts)
  let max = 0
  for (const v of offsets.values()) max = Math.max(max, Math.abs(v))
  return max
}

/** Lane height that fits stacked markers without bleeding into adjacent rows. */
export function rowHeightForSymptoms(
  symptoms,
  getX,
  { baseHeight = LANE_ROW_BASE, layoutOpts = MARKER_LAYOUT, markerPad = MARKER_VERTICAL_PAD } = {},
) {
  const spread = maxStackOffset(symptoms, getX, layoutOpts)
  if (spread === 0) return baseHeight
  return Math.max(baseHeight, spread * 2 + markerPad * 2 + 8)
}
