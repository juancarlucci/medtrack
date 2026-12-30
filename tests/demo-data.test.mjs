import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { buildDemoData, daysAfter, monthsAgo } from '../src/lib/demoData.js'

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
    assert.equal(data.symptoms[0].date, daysAfter(data.medications[0].startDate, 21))
    assert.equal(data.symptoms[1].date, daysAfter(data.medications[1].startDate, 4))
    assert.equal(data.symptoms[2].date, daysAfter(data.medications[3].startDate, 9))
    assert.equal(data.symptoms[3].date, daysAfter(data.medications[4].startDate, 35))
    assert.equal(data.symptoms[0].date, '2025-09-20')
  })
})
