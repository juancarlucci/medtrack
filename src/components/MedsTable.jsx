import React, { useState } from 'react'
import { sortedMeds } from '../lib/graph.js'

const FAT = ['fatigue', 'tired', 'drowsy', 'sleep', 'sedation', 'lethargy', 'weakness']
const CON = ['confusion', 'cognitive', 'memory', 'dizzy', 'dizziness', 'fog']
const WARN_KEY = 'medtrack_overlap_dismissed'

export default function MedsTable({ medications, onEdit }) {
  const sorted = sortedMeds(medications)
  const [warnDismissed, setWarnDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(WARN_KEY) === '1'
    } catch {
      return false
    }
  })

  if (!sorted.length) {
    return <div style={{ textAlign: 'center', padding: 48, color: 'var(--t3)' }}>No medications on record.</div>
  }

  const hasOverlap = sorted.some(m =>
    (m.sideEffects || []).some(s => {
      const sl = s.toLowerCase()
      return FAT.some(t => sl.includes(t)) || CON.some(t => sl.includes(t))
    }),
  )

  function dismissWarn() {
    setWarnDismissed(true)
    try {
      sessionStorage.setItem(WARN_KEY, '1')
    } catch { /* ignore */ }
  }

  return (
    <div>
      {hasOverlap && !warnDismissed && (
        <div
          style={{
            display: 'flex',
            gap: 8,
            margin: '12px 14px 0',
            padding: '10px 13px',
            background: 'rgba(196,154,106,.08)',
            border: '1px solid rgba(196,154,106,.25)',
            borderRadius: 8,
            fontSize: 11,
            color: 'var(--orange)',
            alignItems: 'flex-start',
          }}
        >
          <span style={{ flexShrink: 0 }}>⚠</span>
          <span style={{ flex: 1 }}>
            <strong>Side-effect overlap detected.</strong> One or more medications list fatigue and/or
            confusion. Compare with the timeline to see whether symptoms started after a medication
            change or around the same time. This compares listed side effects only. It does not check
            for drug interactions. A pharmacist can do that for you.
          </span>
          <button
            type="button"
            onClick={dismissWarn}
            aria-label="Dismiss warning"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--t3)',
              cursor: 'pointer',
              fontSize: 14,
              padding: '0 4px',
              lineHeight: 1,
            }}
          >
            ✕
          </button>
        </div>
      )}
      <div style={{ overflowX: 'auto', marginTop: 8 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--b)' }}>
              {['Medication', 'Dose', 'Time', 'Reason', 'Listed side effects', 'Notes'].map(h => (
                <th
                  key={h}
                  style={{
                    textAlign: 'left',
                    padding: '8px 12px',
                    fontSize: 9,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '.8px',
                    color: 'var(--t3)',
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map(m => (
              <tr
                key={m.id}
                onClick={() => onEdit(m)}
                style={{ borderBottom: '1px solid var(--b2)', cursor: 'pointer', transition: 'background .15s' }}
                onMouseOver={e => {
                  e.currentTarget.style.background = 'var(--s2)'
                }}
                onMouseOut={e => {
                  e.currentTarget.style.background = 'transparent'
                }}
              >
                <td style={{ padding: '9px 12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 2,
                        background: m.color,
                        flexShrink: 0,
                      }}
                      aria-hidden="true"
                    />
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--t)' }}>{m.name}</div>
                      <div style={{ fontSize: 9, color: 'var(--t3)', marginTop: 1 }}>{m.genericName || ''}</div>
                    </div>
                  </div>
                </td>
                <td style={{ padding: '9px 12px', color: 'var(--t2)', fontFamily: 'var(--mono)', fontSize: 10 }}>
                  {m.dose}
                </td>
                <td style={{ padding: '9px 12px', color: 'var(--t2)', fontSize: 10, whiteSpace: 'nowrap' }}>
                  {m.times}
                </td>
                <td style={{ padding: '9px 12px', color: 'var(--t2)', fontSize: 10 }}>{m.reason || '—'}</td>
                <td style={{ padding: '9px 12px', color: 'var(--t2)', fontSize: 10, lineHeight: 1.5, maxWidth: 220 }}>
                  {(m.sideEffects || []).length > 0 ? (m.sideEffects || []).join(', ') : '—'}
                </td>
                <td style={{ padding: '9px 12px', color: 'var(--t3)', fontSize: 10, maxWidth: 150, lineHeight: 1.4 }}>
                  {m.notes || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
