import React, { useState, useEffect } from 'react'
import Modal from './Modal.jsx'
import { lookupFDA } from '../lib/api.js'
import { addSideEffects } from '../lib/fda.js'
import { LANE_COLORS } from '../lib/graph.js'

const TOPTS = [
  ['morning', 'Morning (AM)'],
  ['am+pm', 'AM + PM'],
  ['evening', 'Evening (PM)'],
  ['bedtime', 'Bedtime'],
  ['pm+bedtime', 'PM + Bedtime'],
  ['am+bedtime', 'AM + Bedtime'],
  ['2x_am', '2× Morning'],
  ['2x_pm', '2× Evening / bedtime'],
  ['as_needed', 'As needed'],
  ['other', 'Other (see notes)'],
]
const FAT = ['fatigue', 'tired', 'drowsy', 'sleep', 'sedation', 'lethargy', 'weakness']
const CON = ['confusion', 'cognitive', 'memory', 'dizzy', 'dizziness', 'fog', 'disorientation']
const pillCls = s => {
  const sl = s.toLowerCase()
  return FAT.some(t => sl.includes(t)) ? 'pf' : CON.some(t => sl.includes(t)) ? 'pc' : 'po'
}

function F({ label, required, error, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label
        style={{
          fontSize: 10,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '.7px',
          color: 'var(--t3)',
        }}
      >
        {label}
        {required && <span style={{ color: 'var(--red)' }}> *</span>}
      </label>
      {children}
      {error && <div style={{ fontSize: 10, color: 'var(--red)', marginTop: 1 }}>{error}</div>}
    </div>
  )
}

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
  transition: 'border-color .2s',
}

export default function MedModal({ open, onClose, onSave, onDelete, initial, medCount }) {
  const isEdit = !!initial
  const blank = () => ({
    name: '',
    genericName: '',
    dose: '',
    times: 'morning',
    startDate: '',
    endDate: '',
    reason: '',
    prescribedBy: '',
    pharmacy: '',
    notes: '',
    sideEffects: [],
    cls: '',
    ind: '',
    indFull: '',
  })
  const [form, setForm] = useState(blank())
  const [errors, setErrors] = useState({})
  const [fdaState, setFDA] = useState('idle')
  const [fdaExpanded, setFdaExpanded] = useState(false)
  const [pendingMatch, setPendingMatch] = useState(null)
  const [candidateMatches, setCandidateMatches] = useState([])
  const [seSuggestions, setSeSuggestions] = useState([])

  useEffect(() => {
    if (open) {
      setForm(initial ? { ...blank(), ...initial } : blank())
      setErrors({})
      setFDA('idle')
      setFdaExpanded(false)
      setPendingMatch(null)
      setCandidateMatches([])
      setSeSuggestions([])
    }
  }, [open, initial])

  const set = (k, v) => {
    setForm(f => ({ ...f, [k]: v }))
    const valid =
      (k === 'name' && String(v).trim()) ||
      (k === 'dose' && String(v).trim()) ||
      (k === 'reason' && String(v).trim()) ||
      (k === 'startDate' && v)
    if (valid) setErrors(e => ({ ...e, [k]: undefined }))
  }

  async function doFDA() {
    if (!form.name.trim()) {
      setErrors(e => ({ ...e, name: 'Enter a name first' }))
      return
    }
    setFDA('loading')
    setPendingMatch(null)
    setCandidateMatches([])
    const result = await lookupFDA(form.name, form.genericName)
    if (result.status === 'unavailable') {
      setFDA('unavailable')
      return
    }
    if (result.status === 'none') {
      setFDA('none')
      return
    }
    if (result.status === 'ambiguous') {
      setCandidateMatches(result.matches || [])
      setFDA('choose')
      return
    }
    setPendingMatch(result.match)
    setFDA('confirm')
  }

  function confirmMatch(match) {
    setForm(f => ({
      ...f,
      genericName: f.genericName.trim() ? f.genericName : match.genericName || f.genericName,
      cls: match.cls,
      ind: match.ind,
      indFull: match.indFull || match.ind,
    }))
    const already = new Set((form.sideEffects || []).map(s => s.toLowerCase()))
    setSeSuggestions((match.sideEffectSuggestions || []).filter(term => !already.has(term.toLowerCase())))
    setPendingMatch(null)
    setCandidateMatches([])
    setFDA('ok')
  }

  function rejectMatch() {
    setPendingMatch(null)
    setCandidateMatches([])
    setFDA('idle')
  }

  function validate() {
    const e = {}
    if (!form.name.trim()) e.name = 'Medication name is required'
    if (!form.startDate) e.startDate = 'Start date is required'
    if (!form.dose.trim()) e.dose = 'Dose is required (e.g. 5mg)'
    if (!form.reason.trim()) e.reason = 'Reason is required (e.g. blood pressure)'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function save() {
    if (!validate()) return
    const color = isEdit ? initial.color : LANE_COLORS[medCount % LANE_COLORS.length]
    onSave({ ...form, id: isEdit ? initial.id : Date.now(), color })
  }

  const fdaLabel = {
    idle: 'FDA lookup',
    loading: 'Looking up…',
    confirm: 'FDA lookup',
    choose: 'FDA lookup',
    ok: 'FDA lookup',
    none: 'FDA lookup',
    unavailable: 'FDA lookup',
  }[fdaState]
  const fdaColor = {
    idle: 'var(--t2)',
    loading: 'var(--yellow)',
    confirm: 'var(--t2)',
    choose: 'var(--t2)',
    ok: 'var(--green)',
    none: 'var(--t2)',
    unavailable: 'var(--orange)',
  }[fdaState]

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? `Edit · ${initial.name}` : 'Add medication'}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}>
            <F label="Medication name" required error={errors.name}>
              <input
                style={{ ...fi, borderColor: errors.name ? 'var(--red)' : 'var(--b)' }}
                value={form.name}
                onChange={e => set('name', e.target.value)}
                placeholder="e.g. Lisinopril, Metformin"
              />
            </F>
          </div>
          <button
            type="button"
            onClick={doFDA}
            disabled={fdaState === 'loading'}
            style={{
              padding: '8px 13px',
              background: 'var(--s2)',
              border: '1px solid var(--b)',
              borderRadius: 8,
              color: fdaColor,
              fontSize: 11,
              fontWeight: 600,
              height: 37,
              whiteSpace: 'nowrap',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            {fdaLabel}
          </button>
        </div>

        <p style={{ fontSize: 10, color: 'var(--t3)', marginTop: -8 }}>
          Tip: use FDA lookup to pre-fill side effects and drug class. Medication names you look up are sent to openFDA.
        </p>
        <p style={{ fontSize: 10, color: 'var(--t3)' }}>
          Entries are saved only in this browser. Medication names you look up are sent to openFDA.
        </p>

        {fdaState === 'none' && (
          <p style={{ fontSize: 11, color: 'var(--t2)', margin: 0 }}>
            No clear FDA match. You can enter the details yourself.
          </p>
        )}
        {fdaState === 'unavailable' && (
          <p style={{ fontSize: 11, color: 'var(--orange)', margin: 0 }}>
            FDA lookup isn't available right now.
          </p>
        )}

        {(fdaState === 'confirm' && pendingMatch) || fdaState === 'choose' ? (
          <div
            style={{
              background: 'var(--s2)',
              border: '1px solid var(--b)',
              borderRadius: 8,
              padding: '10px 13px',
              fontSize: 11,
            }}
          >
            {(fdaState === 'choose' ? candidateMatches : [pendingMatch]).map((match, idx) => (
              <div key={`${match.brandName}-${match.genericName}-${idx}`} style={{ marginBottom: idx < (fdaState === 'choose' ? candidateMatches.length - 1 : 0) ? 12 : 0 }}>
                <div style={{ color: 'var(--t)', fontWeight: 600 }}>{match.brandName || 'Unknown brand'}</div>
                <div style={{ color: 'var(--t2)', marginTop: 3 }}>Generic: {match.genericName || '—'}</div>
                {match.cls ? (
                  <div style={{ color: 'var(--t3)', marginTop: 3 }}>Class: {match.cls}</div>
                ) : null}
                <div style={{ color: 'var(--t2)', marginTop: 6, lineHeight: 1.5 }}>{match.ind || '—'}</div>
                {fdaState === 'choose' && (
                  <button
                    type="button"
                    className="btn btn--ghost"
                    style={{ marginTop: 8, padding: '6px 10px' }}
                    onClick={() => {
                      setPendingMatch(match)
                      setFDA('confirm')
                    }}
                  >
                    Review this match
                  </button>
                )}
              </div>
            ))}
            {fdaState === 'confirm' && pendingMatch && (
              <>
                <p style={{ fontSize: 11, color: 'var(--t)', margin: '10px 0 8px' }}>Is this the right medication?</p>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn--primary" style={{ padding: '6px 12px' }} onClick={() => confirmMatch(pendingMatch)}>
                    Use this
                  </button>
                  <button type="button" className="btn btn--ghost" style={{ padding: '6px 12px' }} onClick={rejectMatch}>
                    Not this one
                  </button>
                </div>
              </>
            )}
          </div>
        ) : null}

        {(fdaState === 'ok' || form.cls) && (
          <div
            style={{
              background: 'rgba(107,158,122,.08)',
              border: '1px solid rgba(107,158,122,.25)',
              borderRadius: 8,
              padding: '10px 13px',
              fontSize: 11,
            }}
          >
            <div style={{ color: 'var(--green)', fontWeight: 700, fontSize: 10, marginBottom: 4 }}>
              FDA database match
            </div>
            {form.cls ? (
              <div style={{ color: 'var(--t3)', fontSize: 10 }}>
                Class: <span style={{ color: 'var(--t2)' }}>{form.cls}</span>
              </div>
            ) : null}
            <div style={{ color: 'var(--t2)', fontSize: 10, marginTop: 6, lineHeight: 1.5 }}>
              {form.ind || '—'}
            </div>
            {(form.indFull || '').length > (form.ind || '').length + 10 && (
              <button
                type="button"
                onClick={() => setFdaExpanded(x => !x)}
                style={{
                  marginTop: 6,
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent)',
                  fontSize: 10,
                  cursor: 'pointer',
                  padding: 0,
                  fontFamily: 'inherit',
                }}
              >
                {fdaExpanded ? 'Show less' : 'Show full indication'}
              </button>
            )}
            {fdaExpanded && (
              <div style={{ color: 'var(--t2)', fontSize: 10, marginTop: 6, lineHeight: 1.55 }}>
                {form.indFull}
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <F label="Generic name">
            <input
              style={fi}
              value={form.genericName}
              onChange={e => set('genericName', e.target.value)}
              placeholder="e.g. Apixaban"
            />
          </F>
          <F label="Reason / condition" required error={errors.reason}>
            <input
              style={{ ...fi, borderColor: errors.reason ? 'var(--red)' : 'var(--b)' }}
              value={form.reason}
              onChange={e => set('reason', e.target.value)}
              placeholder="e.g. Blood pressure"
            />
          </F>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          <F label="Dose" required error={errors.dose}>
            <input
              style={{ ...fi, borderColor: errors.dose ? 'var(--red)' : 'var(--b)' }}
              value={form.dose}
              onChange={e => set('dose', e.target.value)}
              placeholder="e.g. 5mg"
            />
          </F>
          <F label="Time of day">
            <select style={fi} value={form.times} onChange={e => set('times', e.target.value)}>
              {TOPTS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </F>
          <F label="Start date" required error={errors.startDate}>
            <input
              style={{ ...fi, borderColor: errors.startDate ? 'var(--red)' : 'var(--b)' }}
              type="date"
              value={form.startDate}
              onChange={e => set('startDate', e.target.value)}
            />
          </F>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          <F label="End date (if stopped)">
            <input style={fi} type="date" value={form.endDate} onChange={e => set('endDate', e.target.value)} />
          </F>
          <F label="Prescribed by">
            <input
              style={fi}
              value={form.prescribedBy}
              onChange={e => set('prescribedBy', e.target.value)}
              placeholder="Doctor name"
            />
          </F>
          <F label="Pharmacy">
            <input
              style={fi}
              value={form.pharmacy}
              onChange={e => set('pharmacy', e.target.value)}
              placeholder="Pharmacy"
            />
          </F>
        </div>

        <F label="Side effects — editable (comma-separated)">
          <input
            style={fi}
            value={(form.sideEffects || []).join(', ')}
            onChange={e =>
              set(
                'sideEffects',
                e.target.value
                  .split(',')
                  .map(s => s.trim())
                  .filter(Boolean),
              )
            }
            placeholder="e.g. fatigue, dizziness, nausea"
          />
        </F>

        {(form.sideEffects || []).length > 0 && (
          <div style={{ fontSize: 10, color: 'var(--t2)', lineHeight: 1.5 }}>
            {(form.sideEffects || []).join(', ')}
          </div>
        )}

        {seSuggestions.length > 0 && (
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.7px', color: 'var(--t3)', marginBottom: 6 }}>
              Mentioned in the FDA label
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {seSuggestions.map(term => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setForm(f => ({ ...f, sideEffects: addSideEffects(f.sideEffects, [term]) }))
                    setSeSuggestions(list => list.filter(item => item !== term))
                  }}
                  style={{
                    padding: '5px 12px',
                    borderRadius: 20,
                    fontSize: 11,
                    border: '1.5px solid var(--b)',
                    background: 'var(--s2)',
                    color: 'var(--t2)',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  + {term}
                </button>
              ))}
            </div>
          </div>
        )}

        <F label="Notes">
          <textarea
            style={{ ...fi, resize: 'vertical', minHeight: 68 }}
            value={form.notes}
            onChange={e => set('notes', e.target.value)}
            placeholder="Special instructions, food interactions, reminders…"
          />
        </F>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: 8,
            borderTop: '1px solid var(--b)',
          }}
        >
          <div>
            {isEdit && (
              <button
                type="button"
                onClick={() => {
                  if (confirm(`Remove ${initial.name}?`)) onDelete(initial.id)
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
                Delete
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={onClose} className="btn btn--ghost" style={{ padding: '7px 14px' }}>
              Cancel
            </button>
            <button type="button" onClick={save} className="btn btn--primary" style={{ padding: '7px 18px' }}>
              {isEdit ? 'Save changes' : 'Add medication'}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
