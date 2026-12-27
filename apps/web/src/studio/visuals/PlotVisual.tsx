import type {BoardCue} from './types'
import {extractItems, moveFocusByArrow} from './helpers'
import {canJoin,compilePlotExpression,samplePlot} from './plotMath'

export type PlotVisualProps = {
  block: BoardCue
  target: string | null
  disabled: boolean
  point: (id: string | null) => void
}

const W = 440
const H = 230
const PAD_L = 42
const PAD_R = 18
const PAD_T = 18
const PAD_B = 30
const INNER_W = W - PAD_L - PAD_R
const INNER_H = H - PAD_T - PAD_B

function fmtTick(v: number): string {
  const rounded = Math.abs(v) < 1e-9 ? 0 : Number(v.toPrecision(3))
  return String(rounded).replace('-', '−')
}

export function PlotVisual({block, target, disabled, point}: PlotVisualProps){
  const items = extractItems(block.labels, block.ids)
  const spec = block.plot
  if (!items.length || !spec) return null

  const curveItem = items[0]
  const markItems = items.slice(1)
  const points = samplePlot(spec.expr, spec.xMin, spec.xMax, 120)
  const finiteYs = points.map(p => p.y).filter(Number.isFinite)
  for (const m of spec.marks) {
    if (Number.isFinite(m.y)) finiteYs.push(m.y)
  }
  if (!finiteYs.length) return null

  // Clamp extreme asymptotes using middle quantile bounds when needed.
  const sorted = [...finiteYs].sort((a, b) => a - b)
  const qLo = sorted[Math.floor(sorted.length * 0.05)]
  const qHi = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]
  const rawMin = Math.max(Math.min(...finiteYs), qLo - (qHi - qLo) * 2 - 1)
  const rawMax = Math.min(Math.max(...finiteYs), qHi + (qHi - qLo) * 2 + 1)
  const spanY = rawMax - rawMin || 2
  const yMin = rawMin - spanY * 0.15
  const yMax = rawMax + spanY * 0.15
  const xSpan = spec.xMax - spec.xMin

  const sx = (x: number) => PAD_L + ((x - spec.xMin) / xSpan) * INNER_W
  const sy = (y: number) => PAD_T + ((yMax - y) / (yMax - yMin)) * INNER_H

  const fn = compilePlotExpression(spec.expr)
  if (!fn) return null
  const segments: string[] = []
  let prev: typeof points[number] | undefined
  for (const p of points) {
    if (!Number.isFinite(p.y) || p.y < yMin-spanY*0.5 || p.y > yMax+spanY*0.5) {
      prev = undefined
      continue
    }
    const connected = prev && canJoin(fn,prev,p,spanY)
    segments.push((connected ? 'L ' : 'M ')+sx(p.x).toFixed(1)+' '+sy(p.y).toFixed(1))
    prev = p
  }
  const pathD = segments.join(' ')

  const xAxisY = yMin <= 0 && 0 <= yMax ? sy(0) : null
  const yAxisX = spec.xMin <= 0 && 0 <= spec.xMax ? sx(0) : null
  const gridCols = 4
  const gridRows = 4
  const curvePressed = curveItem.id !== null && target === curveItem.id

  return (
    <div
      className="bv-block bv-plot"
      data-bv-kind="plot"
      data-bv-group="plot"
      role="group"
      aria-label={`Function plot ${curveItem.label}`}
    >
      <div className="bv-plot-head">
        {curveItem.id ? (
          <button
            type="button"
            className="bv-node bv-plot-expr"
            aria-label={curveItem.label}
            aria-pressed={curvePressed}
            disabled={disabled}
            data-cue-id={curveItem.id}
            onKeyDown={e => moveFocusByArrow(e, 'horizontal')}
            onClick={() => point(curvePressed ? null : curveItem.id)}
          >
            <span className="bv-node-text">{curveItem.label}</span>
            {curvePressed && <span className="bv-selected-dot" aria-hidden="true"/>}
          </button>
        ) : (
          <div className="bv-node bv-plot-expr bv-readonly">
            <span className="bv-node-text">{curveItem.label}</span>
          </div>
        )}
      </div>

      <div className="bv-plot-canvas">
        <svg viewBox={`0 0 ${W} ${H}`} className="bv-plot-svg" role="img" aria-label={`Graph of ${curveItem.label}`}>
          {Array.from({length: gridCols + 1}, (_, i) => {
            const x = PAD_L + (INNER_W * i) / gridCols
            const xv = spec.xMin + (xSpan * i) / gridCols
            return (
              <g key={`gx-${i}`}>
                <line x1={x} y1={PAD_T} x2={x} y2={H - PAD_B} className="bv-plot-grid"/>
                <text x={x} y={H - 10} textAnchor="middle" className="bv-plot-tick">{fmtTick(xv)}</text>
              </g>
            )
          })}
          {Array.from({length: gridRows + 1}, (_, i) => {
            const y = PAD_T + (INNER_H * i) / gridRows
            const yv = yMax - ((yMax - yMin) * i) / gridRows
            return (
              <g key={`gy-${i}`}>
                <line x1={PAD_L} y1={y} x2={W - PAD_R} y2={y} className="bv-plot-grid"/>
                <text x={PAD_L - 6} y={y + 4} textAnchor="end" className="bv-plot-tick">{fmtTick(yv)}</text>
              </g>
            )
          })}
          {xAxisY !== null && <line x1={PAD_L} y1={xAxisY} x2={W - PAD_R} y2={xAxisY} className="bv-plot-axis"/>}
          {yAxisX !== null && <line x1={yAxisX} y1={PAD_T} x2={yAxisX} y2={H - PAD_B} className="bv-plot-axis"/>}
          {pathD && <path d={pathD} pathLength={1} className="bv-plot-curve" fill="none"/>}
          {block.ink && <g className="bv-plot-pen" pointerEvents="none" aria-hidden="true" visibility="hidden">
            <circle r="9" fill="#f7b545" fillOpacity=".25" stroke="#b66b07"/>
            <circle r="3" fill="#192f52"/>
          </g>}
          {spec.marks.map((m, idx) => {
            const item = markItems[idx]
            if (!item) return null
            const cx = sx(m.x)
            const cy = sy(m.y)
            const pressed = item.id !== null && target === item.id
            return (
              <g
                key={item.id ?? `mark-${idx}`}
                className={`bv-plot-mark${pressed ? ' is-selected' : ''}`}
                onClick={() => { if (!disabled && item.id) point(pressed ? null : item.id) }}
              >
                <circle cx={cx} cy={cy} r={pressed ? 7.5 : 5.5} className="bv-plot-dot"/>
                <text x={cx} y={cy > PAD_T + 22 ? cy - 10 : cy + 16} textAnchor="middle" className="bv-plot-mlabel">
                  {idx + 1}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      {markItems.length > 0 && (
        <div className="bv-plot-marks">
          {markItems.map((item, idx) => {
            const pressed = item.id !== null && target === item.id
            const key = item.id ?? `plot-mark-${block.index}-${idx}`
            if (!item.id) {
              return (
                <div key={key} className="bv-node bv-plot-pill bv-readonly">
                  <span className="bv-plot-badge" aria-hidden="true">{idx + 1}</span>
                  <span className="bv-node-text">{item.label}</span>
                </div>
              )
            }
            return (
              <button
                key={key}
                type="button"
                className="bv-node bv-plot-pill"
                aria-label={item.label}
                aria-pressed={pressed}
                disabled={disabled}
                data-cue-id={item.id}
                onKeyDown={e => moveFocusByArrow(e, 'horizontal')}
                onClick={() => point(pressed ? null : item.id)}
              >
                <span className="bv-plot-badge" aria-hidden="true">{idx + 1}</span>
                <span className="bv-node-text">{item.label}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
