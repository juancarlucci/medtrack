import React, { useEffect } from 'react'

export default function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return
    const ms = toast.undo ? 6000 : 3000
    const t = setTimeout(onDismiss, ms)
    return () => clearTimeout(t)
  }, [toast, onDismiss])

  if (!toast) return null

  return (
    <div
      className="toast"
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        bottom: 20,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 16px',
        background: 'var(--s3)',
        border: '1px solid var(--b)',
        borderRadius: 10,
        boxShadow: '0 12px 32px rgba(0,0,0,.45)',
        fontSize: 13,
        color: 'var(--t)',
        maxWidth: 'min(92vw, 400px)',
      }}
    >
      <span>{toast.msg}</span>
      {toast.undo && (
        <button
          type="button"
          onClick={() => {
            toast.undo()
            onDismiss()
          }}
          style={{
            background: 'var(--accent-dim)',
            border: '1px solid var(--accent-border)',
            color: 'var(--accent)',
            padding: '4px 10px',
            borderRadius: 6,
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
            fontFamily: 'inherit',
          }}
        >
          Undo
        </button>
      )}
    </div>
  )
}
