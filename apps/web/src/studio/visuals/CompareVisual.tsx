import {Fragment} from 'react'
import type {BoardCue} from './types'
import {extractItems, moveFocusByArrow} from './helpers'

export type CompareVisualProps = {
  block: BoardCue
  target: string | null
  disabled: boolean
  point: (id: string | null) => void
}

const SIDE_TAG = ['A', 'B'] as const

export function CompareVisual({block, target, disabled, point}: CompareVisualProps){
  const items = extractItems(block.labels, block.ids)
  if (!items.length) return null

  const isPair = items.length === 2

  return (
    <div
      className="bv-block bv-compare"
      data-bv-kind="compare"
      data-bv-group="compare"
      data-bv-pair={isPair ? 'true' : 'false'}
      role="group"
      aria-label="Comparison"
    >
      {items.map((item, idx) => {
        const pressed = item.id !== null && target === item.id
        const side = idx === 0 ? 'a' : 'b'
        const tag = SIDE_TAG[idx] ?? String(idx + 1)
        const key = item.id ?? `compare-${block.index}-${idx}`

        return (
          <Fragment key={key}>
            {isPair && idx === 1 && (
              <div className="bv-compare-divider" aria-hidden="true">
                <span className="bv-compare-rule"/>
                <span className="bv-compare-vs">vs</span>
                <span className="bv-compare-rule"/>
              </div>
            )}
            <div className="bv-compare-slot">
              {item.id ? (
                <button
                  type="button"
                  className={`bv-node bv-compare-card bv-compare-${side}`}
                  aria-label={item.label}
                  aria-pressed={pressed}
                  disabled={disabled}
                  data-cue-id={item.id}
                  data-compare-side={side}
                  onKeyDown={e => moveFocusByArrow(e, 'horizontal')}
                  onClick={() => point(pressed ? null : item.id)}
                >
                  <span className="bv-compare-head" aria-hidden="true">
                    <span className="bv-compare-tag">{tag}</span>
                    {pressed && <span className="bv-selected-pill">Selected</span>}
                  </span>
                  <span className="bv-node-text">{item.label}</span>
                </button>
              ) : (
                <div className={`bv-node bv-compare-card bv-compare-${side} bv-readonly`} data-compare-side={side}>
                  <span className="bv-compare-head" aria-hidden="true">
                    <span className="bv-compare-tag">{tag}</span>
                  </span>
                  <span className="bv-node-text">{item.label}</span>
                </div>
              )}
            </div>
          </Fragment>
        )
      })}
    </div>
  )
}
