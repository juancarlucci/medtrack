import React, { useEffect } from 'react'

export default function Modal({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return
    const fn = e => { if (e.key==='Escape') onClose() }
    document.addEventListener('keydown', fn)
    return () => document.removeEventListener('keydown', fn)
  }, [open, onClose])

  if (!open) return null

  return (
    <div onClick={e=>{if(e.target===e.currentTarget)onClose()}} style={{
      position:'fixed',inset:0,background:'rgba(0,0,0,.8)',zIndex:1000,
      display:'flex',alignItems:'center',justifyContent:'center',padding:20,
      backdropFilter:'blur(4px)',
    }}>
      <div style={{
        background:'var(--s)',border:'1px solid var(--b)',borderRadius:14,
        width:'100%',maxWidth:580,maxHeight:'90vh',overflowY:'auto',
        boxShadow:'0 32px 80px rgba(0,0,0,.7)',
      }}>
        <div style={{
          display:'flex',alignItems:'center',justifyContent:'space-between',
          padding:'14px 18px',borderBottom:'1px solid var(--b)',
          position:'sticky',top:0,background:'var(--s)',zIndex:1,
        }}>
          <span style={{fontWeight:600,fontSize:15,color:'var(--t)'}}>{title}</span>
          <button onClick={onClose} style={{background:'none',border:'none',color:'var(--t3)',fontSize:18,cursor:'pointer',padding:'3px 8px',borderRadius:6}}>✕</button>
        </div>
        <div style={{padding:18}}>{children}</div>
      </div>
    </div>
  )
}
