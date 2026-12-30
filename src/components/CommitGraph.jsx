import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react'
import {
  sortedMeds,
  getDateRange,
  fmtDate,
  isLinkedSymptom,
  layoutMarkerOffsets,
  rowHeightForSymptoms,
  SEVERITY_COLORS,
  UNCORRELATED_LANE,
} from '../lib/graph.js'
import { formatSeverity, SEVERITY_LETTER } from '../lib/format.js'

const TP = 36
const NR = 7

function computeRowLayout(sorted, linked, unlinked, hasUnlinkedRow, medications, symptoms, width, LW) {
  const rowCount = sorted.length + (hasUnlinkedRow ? 1 : 0)
  if (rowCount === 0) return null

  const { minD, maxD } = getDateRange(medications, symptoms)
  const span = maxD - minD
  const TW = width - LW - 14
  const xD = d => LW + ((new Date(d) - minD) / span) * TW

  const linkedByRow = new Map()
  linked.forEach(s => {
    const i = sorted.findIndex(x => x.id === s.medicationId)
    if (i < 0) return
    if (!linkedByRow.has(i)) linkedByRow.set(i, [])
    linkedByRow.get(i).push(s)
  })

  const rowHeights = sorted.map((_, i) =>
    rowHeightForSymptoms(linkedByRow.get(i) || [], s => xD(s.date)),
  )
  if (hasUnlinkedRow) {
    rowHeights.push(rowHeightForSymptoms(unlinked, s => xD(s.date)))
  }

  let y = TP
  const rowTops = rowHeights.map(h => {
    const top = y
    y += h
    return top
  })
  const midYs = rowHeights.map((h, i) => rowTops[i] + h / 2)

  return {
    rowHeights,
    rowTops,
    midYs,
    gridBottom: y + 4,
    linkedByRow,
    xD,
    n: sorted.length,
  }
}

function rowIndexAtY(my, rowTops, rowHeights) {
  for (let i = 0; i < rowHeights.length; i++) {
    if (my >= rowTops[i] && my < rowTops[i] + rowHeights[i]) return i
  }
  return -1
}

function labelWidth(viewW) {
  if (viewW < 400) return 132
  if (viewW < 640) return 140
  return 200
}

function drawSeverityMarker(ctx, x, midY, severity, { diamond = false, yOffset = 0, hole = '#0b0d11' } = {}) {
  const y = midY + yOffset
  const col = SEVERITY_COLORS[severity] || '#6e7688'
  const letter = SEVERITY_LETTER[severity] || '?'
  const r = severity === 'severe' ? 10 : severity === 'moderate' ? 8 : 6

  ctx.strokeStyle = col + 'aa'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(x, y - r - 1)
  ctx.lineTo(x, y - r - 9)
  ctx.stroke()

  ctx.fillStyle = hole
  ctx.strokeStyle = col
  ctx.lineWidth = 2

  if (diamond) {
    const s = r + 1
    ctx.beginPath()
    ctx.moveTo(x, y - s)
    ctx.lineTo(x + s, y)
    ctx.lineTo(x, y + s)
    ctx.lineTo(x - s, y)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  } else {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }

  ctx.fillStyle = col
  ctx.font = `700 ${Math.max(8, r - 1)}px DM Sans, system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(letter, x, y + 0.5)
}

function drawMarkerHighlight(ctx, x, y, severity, { diamond = false } = {}) {
  const r = severity === 'severe' ? 10 : severity === 'moderate' ? 8 : 6
  const pad = 5
  ctx.save()
  ctx.strokeStyle = 'rgba(184,204,228,.95)'
  ctx.lineWidth = 2.5
  ctx.shadowColor = 'rgba(139,164,196,.5)'
  ctx.shadowBlur = 10
  if (diamond) {
    const s = r + 1 + pad
    ctx.beginPath()
    ctx.moveTo(x, y - s)
    ctx.lineTo(x + s, y)
    ctx.lineTo(x, y + s)
    ctx.lineTo(x - s, y)
    ctx.closePath()
    ctx.stroke()
  } else {
    ctx.beginPath()
    ctx.arc(x, y, r + pad, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

function visibleSymptoms(symptoms, xD, LW, W) {
  return symptoms.filter(s => {
    const x = xD(s.date)
    return x >= LW - 10 && x <= W - 2
  })
}

function buildSymPositions(symptoms, midY, xD, LW, W, extra = {}) {
  const visible = visibleSymptoms(symptoms, xD, LW, W)
  const offsets = layoutMarkerOffsets(visible, s => xD(s.date))
  return visible.map(s => ({
    s,
    x: xD(s.date),
    y: midY + (offsets.get(s.id) || 0),
    ...extra,
  }))
}

function drawMedStartNode(ctx, x, midY, color, hole = '#0b0d11') {
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.fillStyle = hole
  ctx.beginPath()
  ctx.arc(x, midY, NR, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, midY, 3, 0, Math.PI * 2)
  ctx.fill()
}

export default function CommitGraph({
  medications,
  symptoms,
  highlightedSymptomId,
  onSymptomHover,
  onClickMed,
  onClickSymptom,
}) {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const [width, setWidth] = useState(700)
  const [tooltip, setTooltip] = useState(null)
  const lastHoverSymId = useRef(null)

  useEffect(() => {
    const obs = new ResizeObserver(e => setWidth(e[0].contentRect.width || 700))
    if (wrapRef.current) obs.observe(wrapRef.current)
    return () => obs.disconnect()
  }, [])

  const sorted = sortedMeds(medications)
  const linked = symptoms.filter(s => isLinkedSymptom(s, medications))
  const unlinked = symptoms.filter(s => !isLinkedSymptom(s, medications))
  const n = sorted.length
  const hasUnlinkedRow = unlinked.length > 0
  const rowCount = n + (hasUnlinkedRow ? 1 : 0)
  const LW = labelWidth(width)
  const rowLayout = useMemo(
    () => computeRowLayout(sorted, linked, unlinked, hasUnlinkedRow, medications, symptoms, width, LW),
    [sorted, linked, unlinked, hasUnlinkedRow, medications, symptoms, width, LW],
  )
  const canvasH = rowLayout ? rowLayout.gridBottom + 52 : 120

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const dpr = window.devicePixelRatio || 1
    const W = width

    canvas.width = W * dpr
    canvas.height = canvasH * dpr
    canvas.style.width = W + 'px'
    canvas.style.height = canvasH + 'px'
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, W, canvasH)

    const forPrint =
      typeof document !== 'undefined' && document.body.classList.contains('print-report')
    const hole = forPrint ? '#ffffff' : '#0b0d11'
    const muted = forPrint ? '#333333' : '#d4dae4'
    const grid = forPrint ? 'rgba(160,160,160,.9)' : 'rgba(42,48,60,.85)'
    const rowLine = forPrint ? 'rgba(180,180,180,.95)' : 'rgba(26,32,44,.9)'
    const todayInk = forPrint ? '#1d3b5a' : '#b8cce4'
    if (forPrint) {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, W, canvasH)
    }

    if (!rowLayout) {
      ctx.fillStyle = '#6e7688'
      ctx.font = '13px DM Sans, system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('No medications yet — tap "+ Medication" to start', W / 2, canvasH / 2)
      return
    }

    const { rowTops, rowHeights, midYs, gridBottom, linkedByRow, xD, n: layoutN } = rowLayout
    const { minD, maxD } = getDateRange(medications, symptoms)
    const TW = W - LW - 14
    const now = new Date()
    const nowX = xD(now)
    const symPositions = []

    const months = []
    const cur = new Date(minD)
    cur.setDate(1)
    cur.setMonth(cur.getMonth() + 1)
    while (cur <= maxD) {
      months.push(new Date(cur))
      cur.setMonth(cur.getMonth() + 1)
    }
    const tickPx = TW / Math.max(months.length, 1)
    const step = tickPx < 52 ? 3 : tickPx < 80 ? 2 : 1

    ctx.font = `10px 'IBM Plex Mono', monospace`
    months.forEach((mo, idx) => {
      const x = xD(mo)
      if (x < LW || x > W - 4) return
      ctx.strokeStyle = grid
      ctx.lineWidth = 1
      ctx.setLineDash([4, 4])
      ctx.beginPath()
      ctx.moveTo(x, TP - 10)
      ctx.lineTo(x, gridBottom)
      ctx.stroke()
      ctx.setLineDash([])
      if (idx % step === 0) {
        const monthStr = mo.toLocaleDateString('en-US', { month: 'short' })
        const yearStr = `'${String(mo.getFullYear()).slice(-2)}`
        ctx.textAlign = 'center'
        if (tickPx > 72) {
          ctx.font = `10px 'IBM Plex Mono', monospace`
          ctx.fillStyle = forPrint ? '#333333' : '#9aa3b2'
          ctx.fillText(`${monthStr} ${yearStr}`, x, canvasH - 12)
        } else {
          ctx.font = `10px 'IBM Plex Mono', monospace`
          ctx.fillStyle = forPrint ? '#333333' : '#9aa3b2'
          ctx.fillText(monthStr, x, canvasH - 22)
          ctx.font = `8px 'IBM Plex Mono', monospace`
          ctx.fillStyle = forPrint ? '#333333' : '#9aa3b2'
          ctx.fillText(yearStr, x, canvasH - 10)
        }
      }
    })

    if (nowX >= LW && nowX <= W - 4) {
      ctx.strokeStyle = 'rgba(139,164,196,.55)'
      ctx.lineWidth = 2
      ctx.setLineDash([6, 4])
      ctx.beginPath()
      ctx.moveTo(nowX, TP - 10)
      ctx.lineTo(nowX, gridBottom)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = todayInk
      ctx.font = '700 10px DM Sans, system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('TODAY', nowX, TP - 15)
    }

    sorted.forEach((med, i) => {
      const midY = midYs[i]
      const rowBottom = rowTops[i] + rowHeights[i]
      const sx = xD(med.startDate)
      const ex = med.endDate ? xD(med.endDate) : nowX

      ctx.strokeStyle = forPrint ? med.color : med.color + 'bb'
      ctx.lineWidth = 2
      ctx.setLineDash([])
      ctx.beginPath()
      ctx.moveTo(sx, midY)
      ctx.lineTo(Math.max(ex, sx + 2), midY)
      ctx.stroke()

      drawMedStartNode(ctx, sx, midY, med.color, hole)

      if (med.endDate) {
        ctx.fillStyle = forPrint ? '#f4f4f4' : '#1e232d'
        ctx.strokeStyle = med.color + 'aa'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(ex, midY, NR, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        const r2 = 4
        ctx.strokeStyle = med.color
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(ex - r2, midY - r2)
        ctx.lineTo(ex + r2, midY + r2)
        ctx.moveTo(ex + r2, midY - r2)
        ctx.lineTo(ex - r2, midY + r2)
        ctx.stroke()
      }

      ctx.strokeStyle = rowLine
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(0, rowBottom)
      ctx.lineTo(W, rowBottom)
      ctx.stroke()

      const nameMax = width < 400 ? 14 : width < 640 ? 18 : 24
      ctx.fillStyle = med.color
      ctx.font = '500 12px DM Sans, system-ui, sans-serif'
      ctx.textAlign = 'right'
      ctx.fillText(
        med.name.length > nameMax ? med.name.slice(0, nameMax - 1) + '…' : med.name,
        LW - 8,
        midY - 5,
      )
      ctx.fillStyle = muted
      ctx.font = `500 10px 'IBM Plex Mono', monospace`
      const sub = `${med.dose || ''} · ${med.times || ''}`
      ctx.fillText(sub.length > 28 ? sub.slice(0, 27) + '…' : sub, LW - 8, midY + 9)
    })

    if (hasUnlinkedRow) {
      const ui = layoutN
      const midY = midYs[ui]
      const rowBottom = rowTops[ui] + rowHeights[ui]
      const rangeStart = Math.min(...unlinked.map(s => new Date(s.date).getTime()))
      const rangeEnd = Math.max(...unlinked.map(s => new Date(s.date).getTime()))
      const lineSx = xD(new Date(rangeStart))
      const lineEx = xD(new Date(rangeEnd))

      ctx.strokeStyle = UNCORRELATED_LANE + '55'
      ctx.lineWidth = 1.5
      ctx.setLineDash([6, 5])
      ctx.beginPath()
      ctx.moveTo(Math.max(lineSx, LW), midY)
      ctx.lineTo(Math.min(lineEx, W - 4), midY)
      ctx.stroke()
      ctx.setLineDash([])

      ctx.strokeStyle = rowLine
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(0, rowBottom)
      ctx.lineTo(W, rowBottom)
      ctx.stroke()

      ctx.fillStyle = UNCORRELATED_LANE
      ctx.font = '500 12px DM Sans, system-ui, sans-serif'
      ctx.textAlign = 'right'
      ctx.fillText('General symptoms', LW - 8, midY - 5)
      ctx.fillStyle = muted
      ctx.font = `500 10px 'IBM Plex Mono', monospace`
      const sub =
        width < 400
          ? unlinked.length === 1
            ? 'Unlinked'
            : `${unlinked.length} unlinked`
          : unlinked.length === 1
            ? 'Not linked to a medication'
            : `${unlinked.length} events · unlinked`
      ctx.fillText(sub, LW - 8, midY + 9)

      const unlinkedPositions = buildSymPositions(unlinked, midY, xD, LW, W, { unlinked: true })
      unlinkedPositions.forEach(({ s, x, y }) => {
        const yOff = y - midY
        drawSeverityMarker(ctx, x, midY, s.severity, { diamond: true, yOffset: yOff, hole })
        if (s.id === highlightedSymptomId) drawMarkerHighlight(ctx, x, y, s.severity, { diamond: true })
      })
      symPositions.push(...unlinkedPositions)
    }

    linkedByRow.forEach((rowSyms, i) => {
      const midY = midYs[i]
      const m = sorted[i]
      const positions = buildSymPositions(rowSyms, midY, xD, LW, W, { m })
      positions.forEach(({ s, x, y }) => {
        const yOff = y - midY
        drawSeverityMarker(ctx, x, midY, s.severity, { yOffset: yOff, hole })
        if (s.id === highlightedSymptomId) drawMarkerHighlight(ctx, x, y, s.severity)
      })
      symPositions.push(...positions)
    })

    canvasRef.current._meta = {
      sorted,
      linked,
      unlinked,
      hasUnlinkedRow,
      symPositions,
      xD,
      LW,
      n: layoutN,
      rowTops,
      rowHeights,
      midYs,
    }
  }, [
    width,
    canvasH,
    medications,
    symptoms,
    sorted,
    hasUnlinkedRow,
    linked,
    unlinked,
    highlightedSymptomId,
    rowLayout,
  ])

  useEffect(() => {
    draw()
  }, [draw])

  useEffect(() => {
    const redraw = () => draw()
    window.addEventListener('medtrack-print', redraw)
    return () => window.removeEventListener('medtrack-print', redraw)
  }, [draw])

  const hitTest = useCallback((mx, my) => {
    const meta = canvasRef.current?._meta
    if (!meta) return null
    const { sorted, hasUnlinkedRow, xD, LW, n, rowTops, rowHeights, midYs } = meta

    if (mx >= 0 && mx < LW) {
      const ri = rowIndexAtY(my, rowTops, rowHeights)
      if (ri >= 0 && ri < n) return { type: 'label', i: ri }
      if (hasUnlinkedRow && ri === n) return { type: 'unlinked-label' }
    }

    for (let i = 0; i < sorted.length; i++) {
      const m = sorted[i]
      const midY = midYs[i]
      const sx = xD(m.startDate)
      if (Math.hypot(mx - sx, my - midY) <= NR + 5) return { type: 'start', i, m }
      if (m.endDate) {
        const ex = xD(m.endDate)
        if (Math.hypot(mx - ex, my - midY) <= NR + 5) return { type: 'end', i, m }
      }
    }

    const { symPositions } = meta
    let bestSym = null
    let bestDist = 22
    for (const p of symPositions || []) {
      const d = Math.hypot(mx - p.x, my - p.y)
      if (d < bestDist) {
        bestDist = d
        bestSym = p
      }
    }
    if (bestSym) {
      return {
        type: 'sym',
        s: bestSym.s,
        m: bestSym.m ?? null,
        unlinked: !!bestSym.unlinked,
      }
    }
    return null
  }, [])

  const onMouseMove = useCallback(
    e => {
      const rect = canvasRef.current.getBoundingClientRect()
      const mx = e.clientX - rect.left
      const my = e.clientY - rect.top
      const hit = hitTest(mx, my)
      canvasRef.current.style.cursor = hit ? 'pointer' : 'default'

      const hoverSymId = hit?.type === 'sym' ? hit.s.id : null
      if (lastHoverSymId.current !== hoverSymId) {
        lastHoverSymId.current = hoverSymId
        onSymptomHover?.(hoverSymId)
      }

      if (!hit) {
        setTooltip(null)
        return
      }

      let html = ''
      if (hit.type === 'label') {
        const m = sortedMeds(medications)[hit.i]
        html = `<div style="font-weight:600;color:${m.color};margin-bottom:5px;font-size:13px">${m.name}</div>
              <div style="color:var(--t);font-size:11px;margin-bottom:2px;line-height:1.5">${m.ind || m.reason || ''}</div>
              <div style="color:var(--t3);font-size:10px;margin-bottom:7px">${m.cls || ''}</div>
              <div style="font-size:9px;color:var(--t3);font-weight:600;text-transform:uppercase;letter-spacing:.07em">Side effects</div>
              <div style="color:var(--yellow);font-size:10px;margin-top:3px">${(m.sideEffects || []).slice(0, 3).join(' · ')}</div>
              <div style="color:var(--t3);font-size:9px;margin-top:9px;padding-top:7px;border-top:1px solid var(--b)">Click to edit</div>`
      } else if (hit.type === 'unlinked-label') {
        html = `<div style="font-weight:600;color:${UNCORRELATED_LANE};margin-bottom:5px;font-size:13px">General symptoms</div>
              <div style="color:var(--t2);font-size:11px;line-height:1.5">Symptoms not linked to a specific medication appear on this row.</div>`
      } else if (hit.type === 'start') {
        const m = hit.m
        html = `<div style="font-weight:600;color:${m.color};font-size:12px;margin-bottom:5px">${m.name}</div>
              <div style="color:var(--t2);font-size:11px">Started <strong style="color:var(--t)">${fmtDate(m.startDate)}</strong></div>
              <div style="color:var(--t3);font-size:10px;margin-top:3px">${m.dose} · ${m.times}</div>
              <div style="color:var(--t3);font-size:9px;margin-top:9px;padding-top:7px;border-top:1px solid var(--b)">Click to edit</div>`
      } else if (hit.type === 'end') {
        const m = hit.m
        html = `<div style="font-weight:600;color:${m.color};font-size:12px;margin-bottom:5px">${m.name}</div>
              <div style="color:var(--red);font-size:11px">Stopped <strong>${fmtDate(m.endDate)}</strong></div>
              <div style="color:var(--t3);font-size:9px;margin-top:9px;padding-top:7px;border-top:1px solid var(--b)">Click to edit</div>`
      } else if (hit.type === 'sym') {
        const { s, m, unlinked: isUnlinked } = hit
        const col = SEVERITY_COLORS[s.severity] || '#6e7688'
        const tags = (s.tags || [])
          .map(
            t =>
              `<span style="font-size:9px;padding:2px 7px;border-radius:10px;background:var(--accent-dim);color:var(--accent);border:1px solid var(--accent-border)">${t}</span>`,
          )
          .join('')
        html = `<div style="color:${col};font-weight:600;font-size:9px;letter-spacing:.02em;margin-bottom:4px">${formatSeverity(s.severity)} · ${s.date}</div>
              <div style="color:var(--t);font-size:11px;line-height:1.5;margin-bottom:5px">${s.description}</div>
              <div style="color:var(--t3);font-size:10px">by <strong style="color:var(--t2)">${s.loggedBy || ''}</strong>${
          m
            ? ` · <span style="color:${m.color}">${m.name}</span>`
            : isUnlinked
              ? ` · <span style="color:${UNCORRELATED_LANE}">Unlinked</span>`
              : ''
        }</div>
              ${tags ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">${tags}</div>` : ''}
              <div style="color:var(--t3);font-size:9px;margin-top:9px;padding-top:7px;border-top:1px solid var(--b)">Click to edit</div>`
      }

      const viewW = window.innerWidth
      const ttW = 240
      const tx = e.clientX + 16 + ttW > viewW ? e.clientX - ttW - 12 : e.clientX + 16
      const viewH = window.innerHeight
      const ttH = 160
      const ty = e.clientY + ttH > viewH ? e.clientY - ttH : e.clientY - 10
      setTooltip({ html, x: tx, y: Math.max(8, ty) })
    },
    [hitTest, medications, onSymptomHover],
  )

  const onMouseLeave = useCallback(() => {
    setTooltip(null)
    if (canvasRef.current) canvasRef.current.style.cursor = 'default'
    if (lastHoverSymId.current != null) {
      lastHoverSymId.current = null
      onSymptomHover?.(null)
    }
  }, [onSymptomHover])

  const onClick = useCallback(
    e => {
      const rect = canvasRef.current.getBoundingClientRect()
      const mx = e.clientX - rect.left
      const my = e.clientY - rect.top
      const hit = hitTest(mx, my)
      if (!hit) return
      if (hit.type === 'label' || hit.type === 'start' || hit.type === 'end') {
        onClickMed(sortedMeds(medications)[hit.i])
      } else if (hit.type === 'sym') {
        onClickSymptom(hit.s)
      }
    },
    [hitTest, medications, onClickMed, onClickSymptom],
  )

  return (
    <div ref={wrapRef} className="commit-graph-wrap" style={{ position: 'relative', width: '100%', overflowX: 'auto' }}>
      <canvas
        ref={canvasRef}
        onMouseMove={onMouseMove}
        onMouseLeave={onMouseLeave}
        onClick={onClick}
        style={{ display: 'block', minWidth: '100%' }}
      />
      {tooltip && (
        <div
          className="graph-tooltip"
          style={{
            position: 'fixed',
            left: tooltip.x,
            top: tooltip.y,
            background: 'rgba(18,21,27,.97)',
            border: '1px solid var(--b)',
            borderRadius: 12,
            padding: '12px 14px',
            fontSize: 11,
            maxWidth: 240,
            pointerEvents: 'none',
            zIndex: 9999,
            boxShadow: '0 16px 40px rgba(0,0,0,.55)',
            lineHeight: 1.6,
            backdropFilter: 'blur(10px)',
          }}
          dangerouslySetInnerHTML={{ __html: tooltip.html }}
        />
      )}
    </div>
  )
}
