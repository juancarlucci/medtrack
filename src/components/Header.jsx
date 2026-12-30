import React from 'react'

const TABS = [
  ['dashboard', 'Dashboard'],
  ['medications', 'Medications'],
  ['symptoms', 'Symptom log'],
]

export default function Header({
  tab,
  onTab,
  patient,
  patEdit,
  patDraft,
  onPatDraft,
  onPatEditStart,
  onPatConfirm,
  onPatCancel,
  saving,
  onAddMed,
  onAddSym,
  demo,
  onResetDemo,
}) {
  return (
    <header className="app-header">
      <div className="app-header__brand">
        <div className="app-header__logo" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="8" width="18" height="8" rx="4" stroke="var(--accent)" strokeWidth="1.5" />
            <line x1="12" y1="8" x2="12" y2="16" stroke="var(--accent)" strokeWidth="1.5" />
            <path d="M3 8h9v8H7a4 4 0 0 1-4-4V8z" fill="var(--accent)" fillOpacity="0.22" />
          </svg>
        </div>
        <div>
          <div className="app-header__title">MedTrack</div>
          <div className="app-header__subtitle">Family portal</div>
          {demo ? <div className="demo-label">Demo · fictional patient</div> : null}
        </div>
      </div>

      <div className="app-header__actions">
        {saving && <span className="save-indicator" aria-live="polite">Saving…</span>}

        <div className="patient-chip">
          <span className="patient-chip__label">Patient</span>
          {patEdit ? (
            <>
              <input
                className="patient-chip__input"
                value={patDraft}
                onChange={e => onPatDraft(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && onPatConfirm()}
                autoFocus
                aria-label="Patient name"
              />
              <button type="button" className="patient-chip__btn patient-chip__btn--ok" onClick={onPatConfirm} aria-label="Save name">✓</button>
              <button type="button" className="patient-chip__btn patient-chip__btn--cancel" onClick={onPatCancel} aria-label="Cancel">✕</button>
            </>
          ) : (
            <button type="button" className="patient-chip__name" onClick={onPatEditStart}>
              {patient || '—'}
            </button>
          )}
        </div>

        <button type="button" className="btn btn--primary" onClick={onAddMed} aria-label="Add medication">
          <span className="btn-label--long">+ Medication</span>
          <span className="btn-label--short">+ Med</span>
        </button>
        <button type="button" className="btn btn--ghost" onClick={onAddSym} aria-label="Log symptom">
          <span className="btn-label--long">+ Symptom</span>
          <span className="btn-label--short">+ Symptom</span>
        </button>
        <button type="button" className="btn btn--ghost" onClick={onResetDemo} aria-label="Reset demo data">
          Reset demo
        </button>
      </div>

      <nav className="app-header__nav" aria-label="Main navigation">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`app-header__tab${tab === id ? ' is-active' : ''}`}
            onClick={() => onTab(id)}
            aria-current={tab === id ? 'page' : undefined}
          >
            {tab === id && <span className="app-header__tab-dot" aria-hidden="true" />}
            {label}
          </button>
        ))}
      </nav>
    </header>
  )
}
