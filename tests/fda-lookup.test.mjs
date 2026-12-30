import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  lookupDrugLabel,
  namesMatch,
  rankResults,
  resultMatchesSearch,
  searchNames,
  formAfterLookupAttempt,
} from '../src/lib/fdaLookup.js'
import { addSideEffects, mentionedSideEffects } from '../src/lib/fda.js'
import { cleanIndicationText, summarizeIndication } from '../src/lib/fdaText.js'
import { resolveDrugClass } from '../src/lib/fdaLookup.js'

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), 'fixtures')

function loadFixture(name) {
  return JSON.parse(readFileSync(join(fixturesDir, name), 'utf8'))
}

function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }
}

function mockFetch(handler) {
  return async url => handler(String(url))
}

const benicar = loadFixture('benicar.json')
const olmesartan = loadFixture('olmesartan.json')
const mentionOnly = loadFixture('mention-only.json')
const colesevelam = loadFixture('colesevelam.json')

describe('FDA lookup matching', () => {
  it('splits Benicar / Olmesartan into separate search names', () => {
    assert.deepEqual(searchNames('Benicar / Olmesartan'), ['Benicar', 'Olmesartan'])
  })

  it('matches Olmesartan to OLMESARTAN MEDOXOMIL as whole words', () => {
    assert.equal(namesMatch('Olmesartan', 'OLMESARTAN MEDOXOMIL'), true)
    assert.equal(namesMatch('Olmesartan', 'COLESEVELAM HYDROCHLORIDE'), false)
  })

  it('never returns colesevelam for Benicar / Olmesartan', async () => {
    const fetchFn = mockFetch(url => {
      if (url.includes('colesevelam') || url.includes(encodeURIComponent('Benicar / Olmesartan'))) {
        return jsonResponse(200, colesevelam)
      }
      if (url.includes(encodeURIComponent('openfda.brand_name:"Benicar"')) || url.includes(encodeURIComponent('openfda.generic_name:"Benicar"'))) {
        return jsonResponse(200, benicar)
      }
      if (url.includes(encodeURIComponent('openfda.brand_name:"Olmesartan"')) || url.includes(encodeURIComponent('openfda.generic_name:"Olmesartan"'))) {
        return jsonResponse(200, olmesartan)
      }
      return jsonResponse(404, { error: { code: 'NOT_FOUND', message: 'No matches found!' } })
    })

    const outcome = await lookupDrugLabel('Benicar / Olmesartan', '', fetchFn)
    assert.equal(outcome.status, 'match')
    const generic = (outcome.match.genericName || '').toLowerCase()
    const brand = (outcome.match.brandName || '').toLowerCase()
    assert.equal(generic.includes('colesevelam'), false)
    assert.equal(brand.includes('colesevelam'), false)
    assert.equal(generic.includes('olmesartan'), true)
    assert.equal((outcome.match.ind || '').toLowerCase().includes('indications and usage'), false)
    assert.equal(/\(\s*\d+(?:\.\d+)*\s*\)/.test(outcome.match.ind || ''), false)
  })

  it('borrows class only from the same single-ingredient drug, otherwise hides it', () => {
    const single = {
      openfda: {
        brand_name: ['Benicar'],
        generic_name: ['OLMESARTAN MEDOXOMIL'],
        substance_name: ['OLMESARTAN MEDOXOMIL'],
        pharm_class_epc: null,
      },
    }
    const sibling = {
      openfda: {
        brand_name: ['Olmesartan Medoxomil'],
        generic_name: ['OLMESARTAN MEDOXOMIL'],
        substance_name: ['OLMESARTAN MEDOXOMIL'],
        pharm_class_epc: ['Angiotensin 2 Receptor Blocker [EPC]'],
      },
    }
    const combo = benicar.results.find(r => (r.openfda.substance_name || []).length > 1)
    assert.equal(resolveDrugClass(single, [single, combo]), '')
    assert.equal(resolveDrugClass(single, [single, sibling]), 'Angiotensin 2 Receptor Blocker [EPC]')
  })

  it('cleans indication headings and section references without rewording', () => {
    const raw =
      '1 INDICATIONS AND USAGE Benicar is indicated for the treatment of hypertension ( 1.1 ). See more ( 1 ).'
    assert.equal(
      cleanIndicationText(raw),
      'Benicar is indicated for the treatment of hypertension . See more .',
    )
    assert.match(summarizeIndication(benicar.results[0].indications_and_usage[0]), /^Benicar is indicated/)
  })

  it('rejects a label that only mentions the drug in its text', async () => {
    assert.equal(resultMatchesSearch(mentionOnly.results[0], 'Olmesartan'), false)

    const fetchFn = mockFetch(() => jsonResponse(200, mentionOnly))
    const outcome = await lookupDrugLabel('Olmesartan', '', fetchFn)
    assert.equal(outcome.status, 'none')
    assert.equal(outcome.matches.length, 0)
  })

  it('ranks a single-ingredient product above a combination', () => {
    const ranked = rankResults(olmesartan.results)
    assert.equal((ranked[0].openfda.substance_name || []).length, 1)
    assert.match((ranked[0].openfda.generic_name || [])[0], /OLMESARTAN MEDOXOMIL$/i)

    const benicarRanked = rankResults(benicar.results)
    assert.equal((benicarRanked[0].openfda.brand_name || [])[0], 'Benicar')
  })

  it('keeps existing side effects when adding lookup suggestions', () => {
    const existing = ['cough', 'headache']
    const mentioned = mentionedSideEffects(
      'The most common adverse reaction was dizziness. Contact Cosette Pharmaceuticals.',
    )
    assert.equal(mentioned.includes('dizziness'), true)
    assert.equal(mentioned.includes('contact cosette pharmaceuticals'), false)
    const next = addSideEffects(existing, mentioned)
    assert.deepEqual(next.slice(0, 2), existing)
    assert.equal(next.includes('cough'), true)
    assert.equal(next.includes('dizziness'), true)
  })

  it('leaves the form unchanged after no match, 404, or network failure', async () => {
    const form = {
      name: 'Benicar / Olmesartan',
      genericName: '',
      cls: 'keep-me',
      sideEffects: ['cough'],
    }

    const none = await lookupDrugLabel(
      form.name,
      form.genericName,
      mockFetch(() => jsonResponse(404, { error: { code: 'NOT_FOUND' } })),
    )
    assert.equal(none.status, 'none')
    assert.deepEqual(formAfterLookupAttempt(form), form)

    const network = await lookupDrugLabel(form.name, form.genericName, async () => {
      throw new Error('network down')
    })
    assert.equal(network.status, 'unavailable')
    assert.deepEqual(formAfterLookupAttempt(form), form)

    const limited = await lookupDrugLabel(
      form.name,
      form.genericName,
      mockFetch(() => jsonResponse(429, { error: { code: 'OVER_RATE_LIMIT' } })),
    )
    assert.equal(limited.status, 'unavailable')
    assert.deepEqual(formAfterLookupAttempt(form), form)
    assert.deepEqual(form.sideEffects, ['cough'])
    assert.equal(form.cls, 'keep-me')
  })
})
