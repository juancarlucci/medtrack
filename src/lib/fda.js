import { summarizeIndication } from './fdaText.js'

export { summarizeIndication }

/** Existing symptom quick tags, plus other common plain-language terms. */
export const SIDE_EFFECT_TERMS = [
  { term: 'fatigue', synonyms: ['fatigue', 'tiredness', 'tired', 'lethargy'] },
  { term: 'confusion', synonyms: ['confusion', 'confused'] },
  { term: 'dizziness', synonyms: ['dizziness', 'dizzy', 'lightheaded', 'lightheadedness'] },
  { term: 'nausea', synonyms: ['nausea'] },
  { term: 'headache', synonyms: ['headache', 'headaches'] },
  { term: 'brain fog', synonyms: ['brain fog'] },
  { term: 'weakness', synonyms: ['weakness'] },
  { term: 'mood change', synonyms: ['mood change', 'mood changes', 'mood altered'] },
  { term: 'insomnia', synonyms: ['insomnia', 'sleeplessness'] },
  { term: 'appetite change', synonyms: ['appetite change', 'decreased appetite', 'loss of appetite', 'increased appetite'] },
  { term: 'diarrhea', synonyms: ['diarrhea', 'diarrhoea'] },
  { term: 'constipation', synonyms: ['constipation'] },
  { term: 'cough', synonyms: ['cough'] },
  { term: 'swelling', synonyms: ['swelling', 'edema', 'oedema'] },
  { term: 'bruising', synonyms: ['bruising', 'bruise', 'bruises'] },
  { term: 'bleeding', synonyms: ['bleeding', 'hemorrhage', 'haemorrhage'] },
  { term: 'muscle pain', synonyms: ['muscle pain', 'myalgia'] },
  { term: 'dry mouth', synonyms: ['dry mouth', 'xerostomia'] },
  { term: 'sleepiness', synonyms: ['sleepiness', 'somnolence', 'drowsy', 'drowsiness', 'sedation'] },
]

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function hasWholeTerm(text, term) {
  const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(term.toLowerCase())}([^a-z0-9]|$)`, 'i')
  return pattern.test(text)
}

/** Scan adverse-reaction prose for known terms. Does not split the label on commas. */
export function mentionedSideEffects(adverseText) {
  const text = String(adverseText || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .toLowerCase()
  if (!text) return []

  const found = []
  for (const item of SIDE_EFFECT_TERMS) {
    if (item.synonyms.some(syn => hasWholeTerm(text, syn))) found.push(item.term)
  }
  return found
}

export function addSideEffects(existing, toAdd) {
  const next = [...(existing || [])]
  const seen = new Set(next.map(s => String(s).trim().toLowerCase()).filter(Boolean))
  for (const term of toAdd || []) {
    const clean = String(term).trim()
    if (!clean) continue
    const key = clean.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    next.push(clean)
  }
  return next
}
