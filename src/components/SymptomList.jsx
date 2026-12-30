import React, { useState, useMemo } from 'react'
import { SEVERITY_COLORS, UNCORRELATED_LANE } from '../lib/graph.js'
import { formatSymptomWhen } from '../lib/format.js'

export default function SymptomList({ symptoms, medications, onEdit, onAdd }) {
  const [q, setQ] = useState('')
  const [sev, setSev] = useState('all')
  const [medId, setMedId] = useState('all')

  const sorted = useMemo(() => {
    let list = [...symptoms]
    if (sev !== 'all') list = list.filter(s => s.severity === sev)
    if (medId === 'none') list = list.filter(s => !s.medicationId)
    else if (medId !== 'all') list = list.filter(s => s.medicationId == medId)
    if (q.trim()) {
      const qq = q.toLowerCase()
      list = list.filter(
        s =>
          s.description?.toLowerCase().includes(qq) ||
          s.notes?.toLowerCase().includes(qq) ||
          (s.tags || []).some(t => t.toLowerCase().includes(qq)) ||
          s.loggedBy?.toLowerCase().includes(qq),
      )
    }
    return list.sort((a, b) => {
      const da = new Date(`${a.date}T${a.time || '12:00'}`)
      const db = new Date(`${b.date}T${b.time || '12:00'}`)
      return db - da
    })
  }, [symptoms, sev, medId, q])

  if (!symptoms.length) {
    return (
      <div style={{ textAlign: 'center', padding: 48, color: 'var(--t3)' }}>
        <div style={{ fontSize: 28, marginBottom: 10 }}>📋</div>
        No symptoms logged yet.
        <br />
        <button type="button" onClick={onAdd} className="btn btn--primary" style={{ marginTop: 14 }}>
          Log first symptom
        </button>
      </div>
    )
  }

  const fi = {
    padding: '6px 10px',
    background: 'var(--s2)',
    border: '1px solid var(--b)',
    borderRadius: 8,
    color: 'var(--t)',
    fontSize: 11,
    fontFamily: 'inherit',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <input
          style={{ ...fi, flex: '1 1 140px', minWidth: 120 }}
          placeholder="Search symptoms…"
          value={q}
          onChange={e => setQ(e.target.value)}
          aria-label="Search symptoms"
        />
        <select style={fi} value={sev} onChange={e => setSev(e.target.value)} aria-label="Filter by severity">
          <option value="all">All severities</option>
          <option value="mild">Mild</option>
          <option value="moderate">Moderate</option>
          <option value="severe">Severe</option>
        </select>
        <select style={fi} value={medId} onChange={e => setMedId(e.target.value)} aria-label="Filter by medication">
          <option value="all">All medications</option>
          <option value="none">Unlinked only</option>
          {medications.map(m => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      {sorted.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 24, color: 'var(--t3)', fontSize: 12 }}>
          No entries match your filters.
        </div>
      ) : (
        sorted.map(s => {
          const med = medications.find(m => m.id == s.medicationId)
          const col = SEVERITY_COLORS[s.severity] || 'var(--t3)'
          const letter = { mild: 'L', moderate: 'M', severe: 'S' }[s.severity] || '?'
          return (
            <div
              key={s.id}
              role="button"
              tabIndex={0}
              onClick={() => onEdit(s)}
              onKeyDown={e => e.key === 'Enter' && onEdit(s)}
              style={{
                display: 'flex',
                gap: 12,
                alignItems: 'flex-start',
                padding: '10px 12px',
                borderRadius: 10,
                background: 'var(--s2)',
                borderLeft: `3px solid ${col}`,
                cursor: 'pointer',
                transition: 'background .15s',
              }}
            >
              <div
                style={{
                  minWidth: 88,
                  paddingTop: 2,
                  flexShrink: 0,
                  fontSize: 10,
                  color: 'var(--t2)',
                  lineHeight: 1.4,
                }}
              >
                {formatSymptomWhen(s.date, s.time)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, marginBottom: 4, lineHeight: 1.5, color: 'var(--t)' }}>
                  {s.description}
                </div>
                <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span
                    style={{
                      fontSize: 9,
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 6,
                      background: `${col}22`,
                      color: col,
                      border: `1px solid ${col}44`,
                      textTransform: 'uppercase',
                    }}
                    title={s.severity}
                  >
                    {letter} · {s.severity}
                  </span>
                  {s.loggedBy?.trim() ? (
                    <span style={{ fontSize: 10, color: 'var(--t3)' }}>
                      by <strong style={{ color: 'var(--t2)' }}>{s.loggedBy}</strong>
                    </span>
                  ) : null}
                  {med ? (
                    <span style={{ fontSize: 10, color: 'var(--t2)' }}>
                      linked to: <span style={{ color: med.color }}>{med.name}</span>
                    </span>
                  ) : (
                    <span style={{ fontSize: 10, color: UNCORRELATED_LANE }}>linked to: none</span>
                  )}
                </div>
                {(s.tags || []).length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                    {s.tags.map(t => (
                      <span key={t} className="tag-pill">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <span style={{ fontSize: 11, color: 'var(--t3)', flexShrink: 0 }} aria-hidden="true">
                ›
              </span>
            </div>
          )
        })
      )}
      <p style={{ fontSize: 10, color: 'var(--t3)', textAlign: 'center' }}>Tap a row to edit or delete</p>
    </div>
  )
}
