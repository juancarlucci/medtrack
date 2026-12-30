import React, { useState, useEffect, useMemo } from 'react'
import Modal from './Modal.jsx'

const QTAG = [
  'fatigue',
  'confusion',
  'dizziness',
  'nausea',
  'headache',
  'brain fog',
  'weakness',
  'mood change',
  'insomnia',
  'appetite change',
]
const SEV_COLOR = { severe: 'var(--red)', moderate: 'var(--yellow)', mild: 'var(--green)' }
const SEV_ORDER = ['mild', 'moderate', 'severe']
const LOGGED_KEY = 'medtrack_logged_by'
const RECENT_KEY = 'medtrack_recent_names'
const FAT = ['fatigue', 'tired', 'drowsy', 'sleep', 'sedation', 'lethargy', 'weakness']
const CON = ['confusion', 'cognitive', 'memory', 'dizzy', 'dizziness', 'fog']

const fi = {
  padding: '8px 11px',
  background: 'var(--s2)',
  border: '1px solid var(--b)',
  borderRadius: 8,
  color: 'var(--t)',
  fontSize: 12,
  outline: 'none',
  width: '100%',
  fontFamily: 'var(--sans)',
}

const lbl = {
  fontSize: 10,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '.7px',
  color: 'var(--t3)',
}

const RISK_TAG = {
  border: 'var(--orange)',
  bg: 'rgba(196,154,106,.12)',
  text: 'var(--orange)',
}

function tagStyle(active, isRisk) {
  if (active && isRisk) {
    return {
      borderColor: 'var(--accent)',
      background: RISK_TAG.bg,
      color: RISK_TAG.text,
    }
  }
  if (active) {
    return {
      borderColor: 'var(--accent)',
      background: 'var(--accent-dim)',
      color: 'var(--accent)',
    }
  }
  if (isRisk) {
    return {
      borderColor: RISK_TAG.border,
      background: RISK_TAG.bg,
      color: RISK_TAG.text,
    }
  }
  return { borderColor: 'var(--b)', background: 'var(--s2)', color: 'var(--t3)' }
}

function tagIsRisk(tag, medications) {
  return medications.some(m => {
    if (m.endDate) return false
    return (m.sideEffects || []).some(se => {
      const sl = se.toLowerCase()
      const tl = tag.toLowerCase()
      if (['fatigue', 'weakness', 'insomnia'].includes(tl)) return FAT.some(f => sl.includes(f))
      if (['confusion', 'dizziness', 'brain fog'].includes(tl)) return CON.some(c => sl.includes(c))
      return sl.includes(tl)
    })
  })
}

export default function SymptomModal({ open, onClose, onSave, onDelete, initial, medications }) {
  const isEdit = !!initial
  const blank = () => ({
    description: '',
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().slice(0, 5),
    severity: 'moderate',
    loggedBy: '',
    medicationId: '',
    tags: [],
    notes: '',
  })
  const [form, setForm] = useState(blank())
  const [errors, setErr] = useState({})
  const [recentNames, setRecentNames] = useState([])

  useEffect(() => {
    if (!open) return
    if (initial) {
      setForm({ ...blank(), ...initial, time: initial.time || '' })
    } else {
      const b = blank()
      b.loggedBy = localStorage.getItem(LOGGED_KEY) || ''
      setForm(b)
    }
    setErr({})
    try {
      setRecentNames(JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'))
    } catch {
      setRecentNames([])
    }
  }, [open, initial])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const toggleTag = t =>
    set(
      'tags',
      (form.tags || []).includes(t) ? form.tags.filter(x => x !== t) : [...(form.tags || []), t],
    )

  const hasRiskTags = useMemo(() => QTAG.some(t => tagIsRisk(t, medications)), [medications])

  function rememberName(name) {
    if (!name?.trim()) return
    const n = name.trim()
    localStorage.setItem(LOGGED_KEY, n)
    const next = [n, ...recentNames.filter(x => x !== n)].slice(0, 5)
    localStorage.setItem(RECENT_KEY, JSON.stringify(next))
    setRecentNames(next)
  }

  function save() {
    const e = {}
    if (!form.description.trim()) e.desc = 'Description is required'
    if (!form.date) e.date = 'Date is required'
    setErr(e)
    if (Object.keys(e).length) return
    rememberName(form.loggedBy)
    const medName = medications.find(m => m.id == form.medicationId)?.name || ''
    onSave({
      ...form,
      id: isEdit ? initial.id : Date.now(),
      medicationName: medName,
      medicationId: form.medicationId || null,
      time: form.time || '',
    })
  }

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit symptom log' : 'Log symptom'}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={lbl}>Date <span style={{ color: 'var(--red)' }}> *</span></label>
            <input
              style={{ ...fi, borderColor: errors.date ? 'var(--red)' : 'var(--b)' }}
              type="date"
              value={form.date}
              onChange={e => set('date', e.target.value)}
            />
            {errors.date && <div style={{ fontSize: 10, color: 'var(--red)' }}>{errors.date}</div>}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={lbl}>Time of day</label>
            <input style={fi} type="time" value={form.time || ''} onChange={e => set('time', e.target.value)} />
            <span style={{ fontSize: 9, color: 'var(--t3)' }}>Optional — helps match AM/PM doses</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={lbl}>Logged by</label>
            <input
              style={fi}
              value={form.loggedBy}
              onChange={e => set('loggedBy', e.target.value)}
              placeholder="Your first name"
            />
            {recentNames.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 2 }}>
                {recentNames.map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => set('loggedBy', n)}
                    style={{
                      padding: '2px 8px',
                      fontSize: 10,
                      borderRadius: 10,
                      border: '1px solid var(--b)',
                      background: form.loggedBy === n ? 'var(--accent-dim)' : 'var(--s2)',
                      color: 'var(--t2)',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    {n}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label style={lbl}>Severity</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {SEV_ORDER.map(s => {
              const col = SEV_COLOR[s]
              const active = form.severity === s
              const letter = { mild: 'L', moderate: 'M', severe: 'S' }[s]
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => set('severity', s)}
                  style={{
                    flex: 1,
                    padding: 10,
                    borderRadius: 8,
                    fontFamily: 'inherit',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: `2px solid ${active ? col : 'var(--b)'}`,
                    background: active ? `${col}20` : 'var(--s2)',
                    color: active ? col : 'var(--t3)',
                  }}
                >
                  <span style={{ fontWeight: 700, marginRight: 4 }}>{letter}</span>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              )
            })}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={lbl}>What was observed <span style={{ color: 'var(--red)' }}> *</span></label>
          <span style={{ fontSize: 10, color: 'var(--t3)', lineHeight: 1.45, marginTop: -2 }}>
            When did it start? How long did it last? Anything that made it better or worse?
          </span>
          <textarea
            style={{ ...fi, resize: 'vertical', minHeight: 80, borderColor: errors.desc ? 'var(--red)' : 'var(--b)' }}
            value={form.description}
            onChange={e => {
              set('description', e.target.value)
              if (e.target.value.trim()) setErr(er => ({ ...er, desc: undefined }))
            }}
            placeholder="Describe in detail…"
          />
          {errors.desc && <div style={{ fontSize: 10, color: 'var(--red)' }}>{errors.desc}</div>}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label style={lbl}>Quick tags</label>
          <p style={{ fontSize: 10, color: 'var(--t3)', lineHeight: 1.45, margin: 0 }}>
            Tap to add tags — selected tags are{' '}
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 2,
                padding: '1px 8px',
                borderRadius: 20,
                fontSize: 10,
                fontWeight: 500,
                border: '1.5px solid var(--accent)',
                background: 'var(--accent-dim)',
                color: 'var(--accent)',
                verticalAlign: 'middle',
              }}
              aria-hidden
            >
              ✓ checked
            </span>
            .
          </p>
          {hasRiskTags && (
            <span style={{ fontSize: 10, color: 'var(--t3)', lineHeight: 1.4 }}>
              Tags with an{' '}
              <span
                style={{
                  color: RISK_TAG.text,
                  border: `1px solid ${RISK_TAG.border}`,
                  borderRadius: 4,
                  padding: '0 4px',
                  background: RISK_TAG.bg,
                }}
              >
                orange
              </span>{' '}
              color match a side effect on one of your active medications.
            </span>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {QTAG.map(t => {
              const active = (form.tags || []).includes(t)
              const risk = tagIsRisk(t, medications)
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleTag(t)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: 20,
                    fontSize: 11,
                    fontWeight: 500,
                    cursor: 'pointer',
                    border: '1.5px solid var(--b)',
                    ...tagStyle(active, risk),
                    fontFamily: 'inherit',
                  }}
                >
                  {active ? '✓ ' : ''}
                  {t}
                </button>
              )
            })}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={lbl}>Related medication</label>
          <span style={{ fontSize: 10, color: 'var(--t3)' }}>
            If this started after a new med or dose change, link it here — it appears on that medication&apos;s timeline row.
          </span>
          <select
            style={fi}
            value={form.medicationId || ''}
            onChange={e => set('medicationId', e.target.value ? +e.target.value : '')}
          >
            <option value="">Unknown / not sure</option>
            {medications.map(m => (
              <option key={m.id} value={m.id}>
                {m.name} — {m.dose} — {m.times}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={lbl}>Notes</label>
          <textarea
            style={{ ...fi, resize: 'vertical', minHeight: 60 }}
            value={form.notes}
            onChange={e => set('notes', e.target.value)}
            placeholder="Additional context…"
          />
        </div>

        <p style={{ fontSize: 10, color: 'var(--t3)', margin: 0 }}>
          Entries are saved only in this browser. Medication names you look up are sent to openFDA.
        </p>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, borderTop: '1px solid var(--b)' }}>
          <div>
            {isEdit && (
              <button
                type="button"
                onClick={() => {
                  if (confirm('Delete this symptom entry?')) onDelete(initial.id)
                }}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(201,123,123,.4)',
                  color: 'var(--red)',
                  padding: '7px 14px',
                  borderRadius: 8,
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                Delete entry
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={onClose} className="btn btn--ghost" style={{ padding: '7px 14px' }}>
              Cancel
            </button>
            <button type="button" onClick={save} className="btn btn--primary" style={{ padding: '7px 18px' }}>
              {isEdit ? 'Save changes' : 'Log symptom'}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}