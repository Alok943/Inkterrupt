import {EquationInk} from './Ink'
import type {BoardCue} from './types'
import {extractItems, moveFocusByArrow} from './helpers'
import {formatMath} from './mathFormat'

export type MathVisualProps = {
  block: BoardCue
  target: string | null
  disabled: boolean
  point: (id: string | null) => void
}

export function MathVisual({block, target, disabled, point}: MathVisualProps){
  const items = extractItems(block.labels, block.ids)
  if (!items.length) return null

  return (
    <div
      className="bv-block bv-math"
      data-bv-kind="math"
      data-bv-group="math"
      role="group"
      aria-label="Mathematical expression"
    >
      {items.map((item, idx) => {
        const pressed = item.id !== null && target === item.id
        const formatted = formatMath(item.label)
        const key = item.id ?? `math-${block.index}-${idx}`

        if (!item.id) {
          return (
            <div
              key={key}
              className="bv-node bv-math-card bv-readonly"
              data-math-mode={formatted.mode}
            >
              <span className="bv-math-expr">{formatted.nodes}</span>
            </div>
          )
        }

        return (
          <button
            key={key}
            type="button"
            className="bv-node bv-math-card"
            aria-label={item.label}
            aria-pressed={pressed}
            disabled={disabled}
            data-cue-id={item.id}
            data-math-mode={formatted.mode}
            onKeyDown={e => moveFocusByArrow(e, 'vertical')}
            onClick={() => point(pressed ? null : item.id)}
          >
            {block.ink && <EquationInk label={item.label}/>}
            <span className="bv-math-expr">{formatted.nodes}</span>
            {pressed && <span className="bv-selected-dot" aria-hidden="true"/>}
          </button>
        )
      })}
    </div>
  )
}
