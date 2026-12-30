import { lookupDrugLabel } from './fdaLookup.js'

export const STORAGE_KEY = 'medtrack'

function emptyData() {
  return { medications: [], symptoms: [], patientName: '', demo: false }
}

/** True only when this browser has never saved MedTrack data. */
export function hasSavedData() {
  try {
    return localStorage.getItem(STORAGE_KEY) != null
  } catch {
    return false
  }
}

export function fetchData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw == null) return emptyData()
    const parsed = JSON.parse(raw)
    return {
      medications: Array.isArray(parsed.medications) ? parsed.medications : [],
      symptoms: Array.isArray(parsed.symptoms) ? parsed.symptoms : [],
      patientName: typeof parsed.patientName === 'string' ? parsed.patientName : '',
      demo: parsed.demo === true,
    }
  } catch {
    return emptyData()
  }
}

export function saveData(payload) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      medications: payload.medications || [],
      symptoms: payload.symptoms || [],
      patientName: payload.patientName || '',
      demo: payload.demo === true,
    }),
  )
}

export async function lookupFDA(name, genericName) {
  return lookupDrugLabel(name, genericName)
}
