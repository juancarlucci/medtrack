import { mentionedSideEffects, summarizeIndication } from './fda.js'

const FDA_LABEL = 'https://api.fda.gov/drug/label.json'
const RESULT_LIMIT = 20

export function searchNames(name, genericName) {
  const parts = String(name || '')
    .split('/')
    .map(s => s.trim())
    .filter(Boolean)
  const generic = String(genericName || '').trim()
  if (generic) parts.push(generic)
  const seen = new Set()
  const names = []
  for (const part of parts) {
    const key = part.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    names.push(part)
  }
  return names
}

export function labelSearchUrl(field, name, limit = RESULT_LIMIT) {
  const cleaned = String(name || '').replace(/"/g, '').trim()
  const search = `${field}:"${cleaned}"`
  return `${FDA_LABEL}?search=${encodeURIComponent(search)}&limit=${limit}`
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** True when every searched word appears as a whole word in the FDA name. */
export function namesMatch(searched, fdaValue) {
  const needle = String(searched || '')
    .toLowerCase()
    .trim()
  const hay = String(fdaValue || '').toLowerCase()
  if (!needle || !hay) return false
  const words = needle.split(/[^a-z0-9]+/).filter(Boolean)
  if (!words.length) return false
  return words.every(word => {
    const re = new RegExp(`(^|[^a-z0-9])${escapeRegExp(word)}([^a-z0-9]|$)`)
    return re.test(hay)
  })
}

export function resultMatchesSearch(result, searchedName) {
  const openfda = result?.openfda || {}
  const values = [...(openfda.brand_name || []), ...(openfda.generic_name || [])]
  return values.some(value => namesMatch(searchedName, value))
}

export function ingredientCount(result) {
  const substances = result?.openfda?.substance_name || []
  return substances.length || 99
}

export function rankResults(results) {
  return [...results].sort((a, b) => {
    const byCount = ingredientCount(a) - ingredientCount(b)
    if (byCount) return byCount
    const aBrand = (a.openfda?.brand_name || [])[0] || ''
    const bBrand = (b.openfda?.brand_name || [])[0] || ''
    return aBrand.localeCompare(bBrand)
  })
}

export function drugKey(result) {
  const substances = (result?.openfda?.substance_name || [])
    .map(s => String(s).toLowerCase().trim())
    .filter(Boolean)
    .sort()
  if (substances.length) return substances.join('|')
  return String((result?.openfda?.generic_name || [])[0] || '')
    .toLowerCase()
    .trim()
}

export function classFromLabel(result) {
  const epc = result?.openfda?.pharm_class_epc
  if (Array.isArray(epc) && epc[0]) return String(epc[0]).trim()
  return ''
}

/** Use this label's EPC, or another single-ingredient label for the same drug. Never guess. */
export function resolveDrugClass(result, pool = []) {
  const own = classFromLabel(result)
  if (own) return own
  const key = drugKey(result)
  const single = ingredientCount(result) === 1
  for (const other of pool) {
    if (drugKey(other) !== key) continue
    if (single && ingredientCount(other) !== 1) continue
    const epc = classFromLabel(other)
    if (epc) return epc
  }
  return ''
}

export function summarizeMatch(result, pool = []) {
  const openfda = result.openfda || {}
  const indFull = result.indications_and_usage?.[0] || result.purpose?.[0] || ''
  return {
    brandName: (openfda.brand_name || [])[0] || '',
    genericName: (openfda.generic_name || [])[0] || '',
    cls: resolveDrugClass(result, pool),
    ind: summarizeIndication(indFull),
    indFull: summarizeIndication(indFull, 600),
    sideEffectSuggestions: mentionedSideEffects(result.adverse_reactions?.[0] || ''),
    substanceNames: openfda.substance_name || [],
    drugKey: drugKey(result),
  }
}

async function fetchField(field, name, fetchFn) {
  const url = labelSearchUrl(field, name)
  let res
  try {
    res = await fetchFn(url)
  } catch {
    return { status: 'unavailable', results: [] }
  }
  if (res.status === 404) return { status: 'none', results: [] }
  if (res.status === 429 || res.status >= 500) return { status: 'unavailable', results: [] }
  if (!res.ok) return { status: 'unavailable', results: [] }
  try {
    const data = await res.json()
    return { status: 'ok', results: data?.results || [] }
  } catch {
    return { status: 'unavailable', results: [] }
  }
}

/**
 * Look up US drug labels by brand/generic name only.
 * 404 means "no matches" for that query and the next query still runs.
 */
export async function lookupDrugLabel(name, genericName, fetchFn = fetch) {
  const names = searchNames(name, genericName)
  if (!names.length) return { status: 'none', matches: [] }

  const perName = []
  const allMatched = []
  let sawUnavailable = false

  for (const searched of names) {
    const collected = []
    for (const field of ['openfda.brand_name', 'openfda.generic_name']) {
      const outcome = await fetchField(field, searched, fetchFn)
      if (outcome.status === 'unavailable') {
        sawUnavailable = true
        continue
      }
      for (const result of outcome.results) {
        if (resultMatchesSearch(result, searched)) collected.push(result)
      }
    }
    const ranked = rankResults(dedupeResults(collected))
    allMatched.push(...ranked)
    if (ranked.length) perName.push({ searched, result: ranked[0], ranked })
  }

  if (!perName.length) {
    return { status: sawUnavailable ? 'unavailable' : 'none', matches: [] }
  }

  const keys = [...new Set(perName.map(item => drugKey(item.result)))]
  if (keys.length > 1) {
    return {
      status: 'ambiguous',
      matches: perName.map(item => summarizeMatch(item.result, item.ranked)),
    }
  }

  const best = rankResults(perName.map(item => item.result))[0]
  const match = summarizeMatch(best, allMatched)
  return { status: 'match', match, matches: [match] }
}

function dedupeResults(results) {
  const seen = new Set()
  const out = []
  for (const result of results) {
    const key = [
      drugKey(result),
      (result.openfda?.brand_name || [])[0] || '',
      (result.openfda?.generic_name || [])[0] || '',
    ].join('::')
    if (seen.has(key)) continue
    seen.add(key)
    out.push(result)
  }
  return out
}

/** Lookup never edits the form. Fields change only after the user confirms. */
export function formAfterLookupAttempt(form) {
  return form
}
