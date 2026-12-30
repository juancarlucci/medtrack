import { LANE_COLORS } from './graph.js'

export const DEMO_PATIENT = 'Rosa'

function isoDate(d) {
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

/** Calendar date N months before `now`, so the demo never looks stale. */
export function monthsAgo(months, now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth() - months, now.getDate())
  return isoDate(d)
}

export function buildDemoData(now = new Date()) {
  const medications = [
    {
      id: 1,
      name: 'Lisinopril',
      genericName: 'Lisinopril',
      dose: '10mg',
      times: 'AM',
      startDate: monthsAgo(16, now),
      endDate: '',
      reason: 'Blood pressure',
      prescribedBy: '',
      pharmacy: '',
      notes: '',
      sideEffects: ['cough', 'dizziness', 'headache'],
      cls: '',
      ind: '',
      indFull: '',
      color: LANE_COLORS[0],
    },
    {
      id: 2,
      name: 'Metformin',
      genericName: 'Metformin',
      dose: '500mg',
      times: 'AM + PM',
      startDate: monthsAgo(14, now),
      endDate: '',
      reason: 'Type 2 diabetes',
      prescribedBy: '',
      pharmacy: '',
      notes: '',
      sideEffects: ['nausea', 'diarrhea'],
      cls: '',
      ind: '',
      indFull: '',
      color: LANE_COLORS[1],
    },
    {
      id: 3,
      name: 'Atorvastatin',
      genericName: 'Atorvastatin',
      dose: '20mg',
      times: 'PM',
      startDate: monthsAgo(11, now),
      endDate: '',
      reason: 'Cholesterol',
      prescribedBy: '',
      pharmacy: '',
      notes: '',
      sideEffects: ['diarrhea', 'muscle pain'],
      cls: '',
      ind: '',
      indFull: '',
      color: LANE_COLORS[2],
    },
    {
      id: 4,
      name: 'Sertraline',
      genericName: 'Sertraline',
      dose: '50mg',
      times: 'AM',
      startDate: monthsAgo(7, now),
      endDate: '',
      reason: 'Depression',
      prescribedBy: '',
      pharmacy: '',
      notes: '',
      sideEffects: ['nausea', 'insomnia', 'fatigue'],
      cls: '',
      ind: '',
      indFull: '',
      color: LANE_COLORS[3],
    },
    {
      id: 5,
      name: 'Amlodipine',
      genericName: 'Amlodipine',
      dose: '5mg',
      times: 'AM',
      startDate: monthsAgo(3, now),
      endDate: '',
      reason: 'Blood pressure',
      prescribedBy: '',
      pharmacy: '',
      notes: '',
      sideEffects: ['swelling', 'dizziness', 'fatigue'],
      cls: '',
      ind: '',
      indFull: '',
      color: LANE_COLORS[4],
    },
  ]

  const symptoms = [
    {
      id: 101,
      description: 'Dry cough, worse at night',
      severity: 'mild',
      date: monthsAgo(15, now),
      time: '',
      medicationId: 1,
      medicationName: 'Lisinopril',
      tags: ['cough'],
      loggedBy: '',
      notes: '',
    },
    {
      id: 102,
      description: 'Upset stomach after breakfast',
      severity: 'mild',
      date: monthsAgo(13, now),
      time: '',
      medicationId: 2,
      medicationName: 'Metformin',
      tags: ['nausea'],
      loggedBy: '',
      notes: '',
    },
    {
      id: 103,
      description: 'Trouble falling asleep',
      severity: 'moderate',
      date: monthsAgo(6, now),
      time: '',
      medicationId: 4,
      medicationName: 'Sertraline',
      tags: ['insomnia'],
      loggedBy: '',
      notes: '',
    },
    {
      id: 104,
      description: 'Swollen ankles by evening',
      severity: 'moderate',
      date: monthsAgo(2, now),
      time: '',
      medicationId: 5,
      medicationName: 'Amlodipine',
      tags: ['swelling'],
      loggedBy: '',
      notes: '',
    },
    {
      id: 105,
      description: 'Tired most afternoons',
      severity: 'moderate',
      date: monthsAgo(1, now),
      time: '',
      medicationId: null,
      medicationName: '',
      tags: ['fatigue'],
      loggedBy: '',
      notes: '',
    },
  ]

  return {
    medications,
    symptoms,
    patientName: DEMO_PATIENT,
    demo: true,
  }
}
