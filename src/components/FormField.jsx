import React from 'react'

const fieldStyle = {
  display: 'flex', flexDirection: 'column', gap: 5,
}
const labelStyle = {
  fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
  letterSpacing: '0.5px', color: 'var(--muted)',
}
const inputStyle = {
  padding: '8px 10px',
  background: 'var(--bg3)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius)',
  color: 'var(--text)',
  fontSize: 13,
  outline: 'none',
  transition: 'border-color .15s',
  width: '100%',
}

export function Field({ label, children }) {
  return (
    <div style={fieldStyle}>
      <label style={labelStyle}>{label}</label>
      {children}
    </div>
  )
}

export function Input({ ...props }) {
  return (
    <input
      style={inputStyle}
      onFocus={e => e.target.style.borderColor = 'var(--accent)'}
      onBlur={e => e.target.style.borderColor = 'var(--border)'}
      {...props}
    />
  )
}

export function Select({ children, ...props }) {
  return (
    <select
      style={{ ...inputStyle, cursor: 'pointer' }}
      onFocus={e => e.target.style.borderColor = 'var(--accent)'}
      onBlur={e => e.target.style.borderColor = 'var(--border)'}
      {...props}
    >
      {children}
    </select>
  )
}

export function Textarea({ ...props }) {
  return (
    <textarea
      style={{ ...inputStyle, resize: 'vertical', minHeight: 80 }}
      onFocus={e => e.target.style.borderColor = 'var(--accent)'}
      onBlur={e => e.target.style.borderColor = 'var(--border)'}
      {...props}
    />
  )
}

export function Btn({ variant = 'primary', style: s, ...props }) {
  const base = {
    padding: '8px 16px', borderRadius: 'var(--radius)',
    fontFamily: 'inherit', fontSize: 13, fontWeight: 500,
    border: '1px solid transparent', transition: 'all .15s',
    display: 'inline-flex', alignItems: 'center', gap: 6,
    cursor: 'pointer',
  }
  const variants = {
    primary: { background: 'var(--accent)', color: '#0d1117', border: '1px solid var(--accent)' },
    ghost:   { background: 'transparent', color: 'var(--muted)', border: '1px solid var(--border)' },
    danger:  { background: 'transparent', color: 'var(--red)', border: '1px solid var(--red)' },
    green:   { background: 'var(--green)', color: '#0d1117', border: '1px solid var(--green)' },
  }
  return <button style={{ ...base, ...variants[variant], ...s }} {...props} />
}
