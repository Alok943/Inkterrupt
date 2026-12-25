import { useState } from 'react'
import type { GraphPoint, GraphSegment } from './motionFixture'
import type { Selection } from './types'

export type DistanceTimeGraphProps = {
  points: readonly GraphPoint[]
  segments: readonly GraphSegment[]
  selectedId: string | null
  boardRevision: number
  onSelect: (selection: Selection) => void
  helperText?: string
}

const VIEW_WIDTH = 720
const VIEW_HEIGHT = 400
const PAD_LEFT = 94
const PAD_RIGHT = 48
const PAD_TOP = 58
const PAD_BOTTOM = 74
const PLOT_WIDTH = VIEW_WIDTH - PAD_LEFT - PAD_RIGHT
const PLOT_HEIGHT = VIEW_HEIGHT - PAD_TOP - PAD_BOTTOM

const X_MAX = 65
const Y_MAX = 132
const X_TICKS = [0, 10, 20, 30, 40, 50, 60]
const Y_TICKS = [0, 20, 40, 60, 80, 100, 120]

function xToSvg(t: number): number {
  return PAD_LEFT + (t / X_MAX) * PLOT_WIDTH
}

function yToSvg(d: number): number {
  return PAD_TOP + PLOT_HEIGHT - (d / Y_MAX) * PLOT_HEIGHT
}

export function DistanceTimeGraph({
  points,
  segments,
  selectedId,
  boardRevision,
  onSelect,
  helperText,
}: DistanceTimeGraphProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const pointMap = new Map(points.map((point) => [point.id, point]))
  const selectedSegment = segments.find((seg) => seg.id === selectedId) ?? null

  const emitSelection = (segmentId: string) => {
    onSelect({ selected_id: segmentId, board_revision: boardRevision })
  }

  const originX = xToSvg(0)
  const originY = yToSvg(0)
  const xEnd = xToSvg(X_MAX)
  const yEnd = yToSvg(Y_MAX)

  // Neutral coordinate callout position above selected segment
  const callout = (() => {
    if (!selectedSegment) return null
    const p1 = pointMap.get(selectedSegment.from)
    const p2 = pointMap.get(selectedSegment.to)
    if (!p1 || !p2) return null
    const midX = (xToSvg(p1.t) + xToSvg(p2.t)) / 2
    const midY = (yToSvg(p1.d) + yToSvg(p2.d)) / 2
    const labelText = `${selectedSegment.label} · ${selectedSegment.coordsLabel}`
    const boxWidth = Math.max(158, labelText.length * 7.6 + 24)
    const clampedX = Math.max(
      PAD_LEFT + boxWidth / 2,
      Math.min(VIEW_WIDTH - PAD_RIGHT - boxWidth / 2 + 16, midX),
    )
    const isFlat = p1.d === p2.d
    const targetY = isFlat ? midY - 62 : Math.max(PAD_TOP - 32, midY - 70)
    const arrowEndY = isFlat ? midY - 12 : midY - 14
    return {
      text: labelText,
      boxX: clampedX - boxWidth / 2,
      boxY: targetY - 16,
      boxWidth,
      centerX: clampedX,
      arrowStartY: targetY + 14,
      arrowEndX: midX,
      arrowEndY,
    }
  })()

  return (
    <section className="dtg-wrap" aria-label="Distance–time graph board">
      {helperText && <p className="dtg-helper">{helperText}</p>}

      <div className="dtg-canvas">
        <svg
          className="dtg-svg"
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          role="img"
          aria-label="Distance versus time line graph with points O at (0, 0), A at (20, 60), B at (40, 60), and C at (60, 120). Use the segment buttons below for keyboard selection."
        >
          <defs>
            <filter id="dtg-amber-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle linear grid lines */}
          <g className="dtg-grid" aria-hidden="true">
            {X_TICKS.slice(1).map((tick) => {
              const x = xToSvg(tick)
              return (
                <line
                  key={`xg-${tick}`}
                  x1={x}
                  y1={originY}
                  x2={x}
                  y2={yToSvg(120)}
                />
              )
            })}
            {Y_TICKS.slice(1).map((tick) => {
              const y = yToSvg(tick)
              return (
                <line
                  key={`yg-${tick}`}
                  x1={originX}
                  y1={y}
                  x2={xToSvg(60)}
                  y2={y}
                />
              )
            })}
          </g>

          {/* Linear axes with arrows */}
          <g className="dtg-axes" aria-hidden="true">
            <line x1={originX} y1={originY} x2={xEnd} y2={originY} />
            <polygon
              points={`${xEnd},${originY} ${xEnd - 9},${originY - 5} ${xEnd - 9},${originY + 5}`}
            />
            <line x1={originX} y1={originY} x2={originX} y2={yEnd} />
            <polygon
              points={`${originX},${yEnd} ${originX - 5},${yEnd + 9} ${originX + 5},${yEnd + 9}`}
            />

            {/* X ticks and labels */}
            {X_TICKS.map((tick) => {
              const x = xToSvg(tick)
              return (
                <g key={`xt-${tick}`}>
                  {tick > 0 && (
                    <line x1={x} y1={originY} x2={x} y2={originY + 6} />
                  )}
                  <text
                    className="dtg-tick"
                    x={x}
                    y={originY + 24}
                    textAnchor="middle"
                  >
                    {tick}
                  </text>
                </g>
              )
            })}

            {/* Y ticks and labels */}
            {Y_TICKS.map((tick) => {
              const y = yToSvg(tick)
              return (
                <g key={`yt-${tick}`}>
                  {tick > 0 && (
                    <line x1={originX - 6} y1={y} x2={originX} y2={y} />
                  )}
                  <text
                    className="dtg-tick"
                    x={originX - 13}
                    y={y + 4.5}
                    textAnchor="end"
                  >
                    {tick}
                  </text>
                </g>
              )
            })}

            {/* Axis titles */}
            <text
              className="dtg-axis-title"
              x={originX + PLOT_WIDTH / 2 - 14}
              y={VIEW_HEIGHT - 16}
              textAnchor="middle"
            >
              Time (s)
            </text>
            <text
              className="dtg-axis-title"
              x={26}
              y={PAD_TOP + PLOT_HEIGHT / 2 + 8}
              textAnchor="middle"
              transform={`rotate(-90 26 ${PAD_TOP + PLOT_HEIGHT / 2 + 8})`}
            >
              Distance (m)
            </text>
          </g>

          {/* Visible graph segments + wide transparent hit targets */}
          <g className="dtg-segments">
            {segments.map((segment) => {
              const from = pointMap.get(segment.from)
              const to = pointMap.get(segment.to)
              if (!from || !to) return null
              const x1 = xToSvg(from.t)
              const y1 = yToSvg(from.d)
              const x2 = xToSvg(to.t)
              const y2 = yToSvg(to.d)
              const isSelected = selectedId === segment.id
              const isHovered = hoveredId === segment.id

              return (
                <g key={segment.id} data-segment-id={segment.id}>
                  <line
                    className={[
                      'dtg-line',
                      isSelected ? 'is-selected' : '',
                      isHovered ? 'is-hovered' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    filter={isSelected ? 'url(#dtg-amber-glow)' : undefined}
                  />
                  {/* Wide transparent pointer hit target (keyboard handled by matching buttons below) */}
                  <line
                    className="dtg-hit-target"
                    data-graph-id={segment.id}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    aria-hidden="true"
                    onMouseEnter={() => setHoveredId(segment.id)}
                    onMouseLeave={() => setHoveredId((prev) => (prev === segment.id ? null : prev))}
                    onClick={() => emitSelection(segment.id)}
                  />
                </g>
              )
            })}
          </g>

          {/* Point nodes and labels */}
          <g className="dtg-points" aria-hidden="true">
            {points.map((point) => {
              const cx = xToSvg(point.t)
              const cy = yToSvg(point.d)
              const touchesSelected =
                selectedSegment !== null &&
                (selectedSegment.from === point.id || selectedSegment.to === point.id)
              const touchesHovered =
                hoveredId !== null &&
                segments.some(
                  (seg) =>
                    seg.id === hoveredId &&
                    (seg.from === point.id || seg.to === point.id),
                )

              return (
                <g key={point.id}>
                  <circle
                    className={[
                      'dtg-point',
                      touchesSelected ? 'is-selected' : '',
                      touchesHovered ? 'is-hovered' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    cx={cx}
                    cy={cy}
                    r={touchesSelected ? 6.5 : 5}
                  />
                  <text
                    className={[
                      'dtg-point-label',
                      touchesSelected ? 'is-selected' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    x={cx + point.labelOffsetX}
                    y={cy + point.labelOffsetY}
                    textAnchor="middle"
                  >
                    {point.label}
                  </text>
                </g>
              )
            })}
          </g>

          {/* Neutral coordinate callout only for currently selected segment */}
          {callout && (
            <g className="dtg-callout" aria-hidden="true">
              <path
                className="dtg-callout-arrow"
                d={`M ${callout.centerX} ${callout.arrowStartY} Q ${(callout.centerX + callout.arrowEndX) / 2} ${(callout.arrowStartY + callout.arrowEndY) / 2} ${callout.arrowEndX} ${callout.arrowEndY}`}
              />
              <rect
                className="dtg-callout-pill"
                x={callout.boxX}
                y={callout.boxY}
                width={callout.boxWidth}
                height="28"
                rx="14"
              />
              <text
                className="dtg-callout-text"
                x={callout.centerX}
                y={callout.boxY + 18.5}
                textAnchor="middle"
              >
                {callout.text}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Native keyboard-accessible segment controls placed cleanly below axis labels */}
      <div className="dtg-controls-bar">
        <div
          className="dtg-segment-buttons"
          role="group"
          aria-label="Select a graph segment"
        >
          {segments.map((segment) => {
            const isSelected = selectedId === segment.id
            const isHovered = hoveredId === segment.id
            return (
              <button
                key={segment.id}
                type="button"
                data-segment-button-id={segment.id}
                aria-pressed={isSelected}
                aria-label={`Segment ${segment.label}, from ${segment.from} to ${segment.to}, ${segment.rangeLabel}, ${segment.coordsLabel}`}
                className={[
                  'dtg-seg-btn',
                  isSelected ? 'is-selected' : '',
                  isHovered ? 'is-hovered' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onMouseEnter={() => setHoveredId(segment.id)}
                onMouseLeave={() => setHoveredId((prev) => (prev === segment.id ? null : prev))}
                onFocus={() => setHoveredId(segment.id)}
                onBlur={() => setHoveredId((prev) => (prev === segment.id ? null : prev))}
                onClick={() => emitSelection(segment.id)}
              >
                <span className="dtg-seg-name">{segment.label}</span>
                <span className="dtg-seg-range">{segment.rangeLabel}</span>
              </button>
            )
          })}
        </div>

        <div className="dtg-rev-readout" aria-live="polite">
          <span>Rev {boardRevision}</span>
          {selectedId ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="dtg-rev-selected">{selectedId}</span>
            </>
          ) : null}
        </div>
      </div>
    </section>
  )
}
