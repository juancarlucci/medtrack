import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { buildDemoData, monthsAgo } from '../src/lib/demoData.js'

describe('demo data', () => {
  it('uses Rosa and the fictional medication list', () => {
    const data = buildDemoData(new Date('2026-12-30'))
    assert.equal(data.patientName, 'Rosa')
    assert.equal(data.demo, true)
    assert.deepEqual(
      data.medications.map(m => m.name),
      ['Lisinopril', 'Metformin', 'Atorvastatin', 'Sertraline', 'Amlodipine'],
    )
    assert.equal(data.symptoms.length, 5)
    assert.equal(data.symptoms[4].medicationId, null)
  })

  it('calculates start dates relative to today', () => {
    const now = new Date('2026-12-30')
    assert.equal(monthsAgo(16, now), '2025-08-30')
    const data = buildDemoData(now)
    assert.equal(data.medications[0].startDate, '2025-08-30')
    assert.equal(data.symptoms[0].date, '2025-09-30')
  })
})
