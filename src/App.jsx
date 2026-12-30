import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import Header from './components/Header.jsx'
import CommitGraph from './components/CommitGraph.jsx'
import MedModal from './components/MedModal.jsx'
import SymptomModal from './components/SymptomModal.jsx'
import MedsTable from './components/MedsTable.jsx'
import SymptomList from './components/SymptomList.jsx'
import Toast from './components/Toast.jsx'
import { fetchData, hasSavedData, saveData } from './lib/api.js'
import { buildDemoData } from './lib/demoData.js'
import { SEVERITY_COLORS, UNCORRELATED_LANE } from './lib/graph.js'
import { formatSeverity, formatSymptomWhen } from './lib/format.js'

export default function App() {
  const [tab, setTab] = useState('dashboard')
  const [meds, setMeds] = useState([])
  const [syms, setSyms] = useState([])
  const [patient, setPat] = useState('')
  const [loading, setLoad] = useState(true)
  const [saving, setSave] = useState(false)
  const [patEdit, setPatEdit] = useState(false)
  const [patDraft, setPatDraft] = useState('')
  const [demo, setDemo] = useState(false)

  const [medModal, setMedModal] = useState({ open: false, data: null })
  const [symModal, setSymModal] = useState({ open: false, data: null })
  const [toast, setToast] = useState(null)
  const [highlightSymId, setHighlightSymId] = useState(null)
  const highlightSource = useRef(null)

  const highlightSymptom = useCallback((id, source) => {
    setHighlightSymId(id)
    highlightSource.current = id != null ? source : null
  }, [])

  const clearSymptomHighlight = useCallback(source => {
    if (highlightSource.current === source) {
      setHighlightSymId(null)
      highlightSource.current = null
    }
  }, [])

  useEffect(() => {
    try {
      if (!hasSavedData()) {
        const demoData = buildDemoData()
        setMeds(demoData.medications)
        setSyms(demoData.symptoms)
        setPat(demoData.patientName)
        setDemo(true)
        saveData(demoData)
      } else {
        const d = fetchData()
        setMeds(d.medications)
        setSyms(d.symptoms)
        setPat(d.patientName)
        setDemo(d.demo)
      }
    } catch {
      setMeds([])
      setSyms([])
      setPat('')
    } finally {
      setLoad(false)
    }
  }, [])

  const persist = useCallback((m, s, p, isDemo = demo) => {
    setSave(true)
    const payload = { medications: m, symptoms: s, patientName: p, demo: isDemo }
    try {
      saveData(payload)
    } catch { /* ignore quota / private mode */ }
    setSave(false)
  }, [demo])

  function resetDemo() {
    if (!confirm('Replace everything saved in this browser with the fictional Rosa demo data?')) return
    const demoData = buildDemoData()
    setMeds(demoData.medications)
    setSyms(demoData.symptoms)
    setPat(demoData.patientName)
    setDemo(true)
    persist(demoData.medications, demoData.symptoms, demoData.patientName, true)
  }

  function saveMed(form) {
    const next =
      form.id && meds.find(m => m.id === form.id)
        ? meds.map(m => (m.id === form.id ? form : m))
        : [...meds, form]
    setMeds(next)
    persist(next, syms, patient)
    setMedModal({ open: false, data: null })
  }

  function delMed(id) {
    const next = meds.filter(m => m.id !== id)
    setMeds(next)
    persist(next, syms, patient)
    setMedModal({ open: false, data: null })
  }

  function saveSym(form) {
    const isEdit = form.id && syms.find(s => s.id === form.id)
    const prev = syms
    const next = isEdit ? syms.map(s => (s.id === form.id ? form : s)) : [...syms, form]
    setSyms(next)
    persist(meds, next, patient)
    setSymModal({ open: false, data: null })
    if (!isEdit) {
      setToast({
        msg: 'Logged ✓',
        undo: () => {
          setSyms(prev)
          persist(meds, prev, patient)
        },
      })
    } else {
      setToast({ msg: 'Saved ✓' })
    }
  }

  function delSym(id) {
    const next = syms.filter(s => s.id !== id)
    setSyms(next)
    persist(meds, next, patient)
    setSymModal({ open: false, data: null })
  }

  function confirmPat() {
    setPat(patDraft || patient)
    setPatEdit(false)
    persist(meds, syms, patDraft || patient)
  }

  const printTimeline = useCallback(() => {
    document.body.classList.add('print-report')
    const done = () => {
      document.body.classList.remove('print-report')
      window.removeEventListener('afterprint', done)
      window.dispatchEvent(new Event('resize'))
      window.dispatchEvent(new Event('medtrack-print'))
    }
    window.addEventListener('afterprint', done)
    requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'))
      window.dispatchEvent(new Event('medtrack-print'))
      setTimeout(() => window.print(), 200)
    })
  }, [])

  const printObservations = useMemo(
    () => [...syms].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 12),
    [syms],
  )

  if (loading) {
    return (
      <div className="app-loading">
        <div className="app-loading__spinner" role="status" aria-label="Loading" />
        <div style={{ color: 'var(--t3)', fontSize: 13 }}>Loading…</div>
      </div>
    )
  }

  const activeMeds = meds.filter(m => !m.endDate)
  const severeSyms = syms.filter(s => s.severity === 'severe')

  const stats = [
    { label: 'Active medications', val: activeMeds.length, color: 'var(--accent)', accent: 'var(--accent)' },
    { label: 'Symptoms logged', val: syms.length, color: 'var(--orange)', accent: 'var(--orange)' },
    { label: 'Severe events', val: severeSyms.length, color: 'var(--red)', accent: 'var(--red)' },
  ]

  return (
    <div className="app">
      <Header
        tab={tab}
        onTab={setTab}
        patient={patient}
        patEdit={patEdit}
        patDraft={patDraft}
        onPatDraft={setPatDraft}
        onPatEditStart={() => {
          setPatDraft(patient)
          setPatEdit(true)
        }}
        onPatConfirm={confirmPat}
        onPatCancel={() => setPatEdit(false)}
        saving={saving}
        onAddMed={() => setMedModal({ open: true, data: null })}
        onAddSym={() => setSymModal({ open: true, data: null })}
        demo={demo}
        onResetDemo={resetDemo}
      />

      <main className="app-main">
        <p className="privacy-note">
          Entries are saved only in this browser. Medication names you look up are sent to openFDA.
        </p>
        {tab === 'dashboard' && (
          <p className="safety-note">
            MedTrack helps you record what you notice. Timing alone doesn&apos;t prove that a medication
            caused a symptom. Don&apos;t stop or change a medication without talking to a doctor or
            pharmacist. In an emergency, call your local emergency number.
          </p>
        )}
        {tab === 'dashboard' && (
          <>
            <div className="stats-grid stats-grid--3">
              {stats.map(s => (
                <div
                  key={s.label}
                  className="stat-card"
                  style={{ '--stat-color': s.color, '--stat-accent': s.accent }}
                >
                  <div className="stat-card__val">{s.val}</div>
                  <div className="stat-card__label">{s.label}</div>
                </div>
              ))}
            </div>

            <div className="card card--timeline" id="timeline-print">
              <div className="print-only print-timeline-banner" aria-hidden="true">
                <div className="print-timeline-banner__title">MedTrack — Medication timeline</div>
                <div className="print-timeline-banner__meta">
                  Patient: {patient || '—'}
                  {demo ? ' · Demo · fictional patient' : ''}
                  {' · '}Printed{' '}
                  {new Date().toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </div>
                <p className="print-safety-note">
                  MedTrack helps you record what you notice. Timing alone doesn&apos;t prove that a medication
                  caused a symptom. Don&apos;t stop or change a medication without talking to a doctor or
                  pharmacist. In an emergency, call your local emergency number.
                </p>
              </div>
              <div className="card-hd">
                <div>
                  <div className="card-hd__title">Medication timeline</div>
                  <div className="card-hd__hint">Tap any row or marker to edit ›</div>
                </div>
                <div className="card-hd__tools">
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={printTimeline}
                    aria-label="Print medication timeline. In the dialog, choose Save as PDF to export."
                  >
                    <span className="btn-label--long">Print / PDF</span>
                    <span className="btn-label--short">PDF</span>
                  </button>
                  <div className="legend" aria-label="Symptom severity legend">
                    <span className="legend__item">
                      <span className="legend__dot" style={{ background: SEVERITY_COLORS.mild }} />
                      Mild (1)
                    </span>
                    <span className="legend__item">
                      <span className="legend__dot" style={{ background: SEVERITY_COLORS.moderate }} />
                      Moderate (2)
                    </span>
                    <span className="legend__item">
                      <span className="legend__dot" style={{ background: SEVERITY_COLORS.severe }} />
                      Severe (3)
                    </span>
                    <span className="legend__item">
                      <span className="legend__diamond" style={{ borderColor: UNCORRELATED_LANE }} />
                      unlinked
                    </span>
                  </div>
                </div>
              </div>
              <CommitGraph
                medications={meds}
                symptoms={syms}
                highlightedSymptomId={highlightSymId}
                onSymptomHover={id =>
                  id != null ? highlightSymptom(id, 'chart') : clearSymptomHighlight('chart')
                }
                onClickMed={m => setMedModal({ open: true, data: m })}
                onClickSymptom={s => setSymModal({ open: true, data: s })}
              />
              {printObservations.length > 0 && (
                <div className="print-only print-obs" aria-hidden="true">
                  <h3 className="print-obs__title">Recent observations</h3>
                  <p className="print-obs__note">
                    Latest {printObservations.length} entries (newest first)
                    {syms.length > printObservations.length
                      ? ` · ${syms.length - printObservations.length} more in the app`
                      : ''}
                  </p>
                  <ul className="print-obs__list">
                    {printObservations.map(s => {
                      const med = meds.find(m => m.id === s.medicationId)
                      return (
                        <li key={s.id} className="print-obs__item">
                          <div className="print-obs__head">
                            <span className="print-obs__date">{formatSymptomWhen(s.date, s.time)}</span>
                            <span className={`print-obs__sev print-obs__sev--${s.severity}`}>{formatSeverity(s.severity)}</span>
                          </div>
                          <div className="print-obs__desc">{s.description}</div>
                          <div className="print-obs__meta">
                            {s.loggedBy?.trim() ? `Logged by ${s.loggedBy}` : null}
                            {med ? ` · Linked to ${med.name}` : ' · Not linked to a medication'}
                            {(s.tags || []).length > 0 ? ` · ${s.tags.join(', ')}` : ''}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}
            </div>

            {syms.length > 0 && (
              <div className="card">
                <div className="card-hd">
                  <div>
                    <div className="card-hd__title">Recent observations</div>
                    <div className="card-hd__hint">
                      {syms.length} logged · hover to highlight on timeline
                    </div>
                  </div>
                </div>
                <div className="obs-grid" role="list" aria-label="Recent symptom observations">
                {[...syms]
                  .sort((a, b) => new Date(b.date) - new Date(a.date))
                  .map(s => {
                    const med = meds.find(m => m.id === s.medicationId)
                    const col = SEVERITY_COLORS[s.severity] || 'var(--t3)'
                    return (
                      <div
                        key={s.id}
                        className={`obs-row${highlightSymId === s.id ? ' obs-row--linked' : ''}`}
                        onClick={() => setSymModal({ open: true, data: s })}
                        onMouseEnter={() => highlightSymptom(s.id, 'card')}
                        onMouseLeave={() => clearSymptomHighlight('card')}
                        role="button"
                        tabIndex={0}
                        onKeyDown={e => e.key === 'Enter' && setSymModal({ open: true, data: s })}
                      >
                        <div className="obs-row__bar" style={{ background: col }} />
                        <div className="obs-row__body">
                          {s.description}
                          <div className="obs-row__meta">
                            {s.loggedBy?.trim() ? (
                              <span>
                                by <strong style={{ color: 'var(--t2)' }}>{s.loggedBy}</strong>
                              </span>
                            ) : null}
                            <span
                              className="sev-badge"
                              style={{
                                background: `${col}22`,
                                color: col,
                                border: `1px solid ${col}44`,
                              }}
                            >
                              {formatSeverity(s.severity)}
                            </span>
                            {med ? (
                              <span style={{ color: 'var(--t2)' }}>
                                linked to: <span style={{ color: med.color }}>{med.name}</span>
                              </span>
                            ) : (
                              <span style={{ color: UNCORRELATED_LANE }}>linked to: none</span>
                            )}
                          </div>
                          {(s.tags || []).length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 5 }}>
                              {s.tags.map(t => (
                                <span key={t} className="tag-pill">
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="obs-row__date">{formatSymptomWhen(s.date, s.time)}</div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {tab === 'medications' && (
          <div className="card">
            <div className="card-hd">
              <span className="card-hd__title">All medications · FDA data</span>
              <button type="button" className="btn btn--primary" onClick={() => setMedModal({ open: true, data: null })}>
                + Add medication
              </button>
            </div>
            <MedsTable medications={meds} onEdit={m => setMedModal({ open: true, data: m })} />
          </div>
        )}

        {tab === 'symptoms' && (
          <div className="card">
            <div className="card-hd">
              <span className="card-hd__title">Symptom log · {syms.length} entries</span>
              <button type="button" className="btn btn--primary" onClick={() => setSymModal({ open: true, data: null })}>
                + Log symptom
              </button>
            </div>
            <div style={{ padding: 12 }}>
              <SymptomList
                symptoms={syms}
                medications={meds}
                onEdit={s => setSymModal({ open: true, data: s })}
                onAdd={() => setSymModal({ open: true, data: null })}
              />
            </div>
          </div>
        )}
      </main>

      <MedModal
        open={medModal.open}
        onClose={() => setMedModal({ open: false, data: null })}
        onSave={saveMed}
        onDelete={delMed}
        initial={medModal.data}
        medCount={meds.length}
      />
      <SymptomModal
        open={symModal.open}
        onClose={() => setSymModal({ open: false, data: null })}
        onSave={saveSym}
        onDelete={delSym}
        initial={symModal.data}
        medications={meds}
      />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}
