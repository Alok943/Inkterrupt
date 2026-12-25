import type { CSSProperties } from 'react'
import './board.css'

export type BoardId = `cell.${number}` | 'mid.label'

export type BoardSelection = {
  selected_id: BoardId
  board_revision: number
}

export type BoardProps = {
  values: readonly number[]
  target: number
  low: number
  high: number
  mid: number | null
  board_revision: number
  showIndices: boolean
  highlighted: BoardId | null
  selected: BoardId | null
  onSelect: (event: BoardSelection) => void
}

function buildCellLabel(
  value: number,
  index: number,
  showIndices: boolean,
  isEliminated: boolean,
  isHighlighted: boolean,
): string {
  const parts = [`Value ${value}`]
  if (showIndices) {
    parts.push(`index ${index}`)
  }
  if (isEliminated) {
    parts.push('eliminated')
  }
  if (isHighlighted) {
    parts.push('teacher emphasis')
  }
  return parts.join(', ')
}

function buildMidLabel(mid: number, isHighlighted: boolean): string {
  const parts = [`mid = ${mid}`, 'midpoint label']
  if (isHighlighted) {
    parts.push('teacher emphasis')
  }
  return parts.join(', ')
}

export function BinarySearchBoard({
  values,
  target,
  low,
  high,
  mid,
  board_revision,
  showIndices,
  highlighted,
  selected,
  onSelect,
}: BoardProps) {
  const hasValidMid =
    mid !== null && Number.isInteger(mid) && mid >= 0 && mid < values.length
  const midIsHighlighted = highlighted === 'mid.label'
  const midIsSelected = selected === 'mid.label'

  const gridStyle = {
    '--bsb-count': Math.max(values.length, 1),
  } as CSSProperties

  const hasActiveRange = low <= high && high >= 0 && low < values.length
  const activeRangeStart = Math.max(0, low)
  const activeRangeEnd = Math.min(values.length - 1, high)
  const showRangeRail =
    hasActiveRange && (activeRangeStart > 0 || activeRangeEnd < values.length - 1)

  const emitSelection = (selected_id: BoardId) => {
    onSelect({ selected_id, board_revision })
  }

  return (
    <section className="bsb-board" aria-label="Binary search board">
      <div className="bsb-header">
        <div className="bsb-target">
          <span className="bsb-target-label">Target</span>
          <span className="bsb-target-value">{target}</span>
        </div>

        <div className="bsb-legend" aria-hidden="true">
          <span className="bsb-legend-item">
            <span className="bsb-swatch bsb-swatch--emphasis" />
            Emphasis
          </span>
          <span className="bsb-legend-item">
            <span className="bsb-swatch bsb-swatch--selected" />
            Selected
          </span>
          <span className="bsb-legend-item">
            <span className="bsb-swatch bsb-swatch--eliminated" />
            Eliminated
          </span>
        </div>
      </div>

      <div className="bsb-scroll">
        <div className="bsb-track">
          {/* Reserved midpoint row keeps vertical layout stable when mid is null */}
          <div className="bsb-grid bsb-mid-row" style={gridStyle}>
            {hasValidMid && mid !== null && (
              <div
                className="bsb-mid-slot"
                style={{ gridColumn: mid + 1 }}
              >
                <button
                  type="button"
                  data-board-id="mid.label"
                  aria-label={buildMidLabel(mid, midIsHighlighted)}
                  aria-pressed={midIsSelected}
                  className={[
                    'bsb-mid-button',
                    midIsHighlighted ? 'is-highlighted' : '',
                    midIsSelected ? 'is-selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => emitSelection('mid.label')}
                >
                  mid = {mid}
                </button>
                <svg
                  className={[
                    'bsb-mid-pointer',
                    midIsHighlighted ? 'is-highlighted' : '',
                    midIsSelected ? 'is-selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  viewBox="0 0 20 18"
                  width="20"
                  height="18"
                  aria-hidden="true"
                  focusable="false"
                >
                  <line x1="10" y1="1" x2="10" y2="14" />
                  <polyline points="5,10 10,15 15,10" />
                </svg>
              </div>
            )}
          </div>

          {/* Subtle active-range bracket with no index numbers */}
          <div className="bsb-grid bsb-rail-row" style={gridStyle} aria-hidden="true">
            {showRangeRail && (
              <div
                className="bsb-range-rail"
                style={{
                  gridColumn: `${activeRangeStart + 1} / ${activeRangeEnd + 2}`,
                }}
              />
            )}
          </div>

          {/* Single-row array of cells rendered exactly as received */}
          <div
            className="bsb-grid bsb-cells-row"
            style={gridStyle}
            role="group"
            aria-label="Array values"
          >
            {values.map((value, index) => {
              const id: BoardId = `cell.${index}`
              const isEliminated = index < low || index > high
              const isHighlighted = highlighted === id
              const isSelected = selected === id

              return (
                <button
                  key={id}
                  type="button"
                  data-board-id={id}
                  aria-label={buildCellLabel(
                    value,
                    index,
                    showIndices,
                    isEliminated,
                    isHighlighted,
                  )}
                  aria-pressed={isSelected}
                  className={[
                    'bsb-cell',
                    isEliminated ? 'is-eliminated' : '',
                    isHighlighted ? 'is-highlighted' : '',
                    isSelected ? 'is-selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => emitSelection(id)}
                >
                  <span className="bsb-cell-value">{value}</span>
                  {isEliminated && (
                    <svg
                      className="bsb-elim-mark"
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <line x1="16" y1="84" x2="84" y2="16" />
                    </svg>
                  )}
                </button>
              )
            })}
          </div>

          {/* Reserved index row prevents layout jumps when labels toggle */}
          <div
            className="bsb-grid bsb-indices-row"
            style={gridStyle}
            aria-hidden="true"
          >
            {values.map((_, index) => {
              const isEliminated = index < low || index > high
              return (
                <span
                  key={`idx.${index}`}
                  className={[
                    'bsb-index',
                    isEliminated ? 'is-eliminated' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {showIndices ? index : ''}
                </span>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
