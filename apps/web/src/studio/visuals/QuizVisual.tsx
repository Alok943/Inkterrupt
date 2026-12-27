import type {BoardCue} from './types'
import {extractItems, moveFocusByArrow} from './helpers'

export type QuizVisualProps = {
  block: BoardCue
  target: string | null
  disabled: boolean
  point: (id: string | null) => void
  check?: (id: string) => void
}

const OPTION_TAGS = ['A', 'B', 'C', 'D'] as const

export function QuizVisual({block, target, disabled, point, check}: QuizVisualProps){
  const items = extractItems(block.labels, block.ids)
  if (items.length < 3) return null

  const prompt = items[0]
  const options = items.slice(1)
  const selectedOption = options.find(opt => opt.id !== null && opt.id === target)

  return (
    <div
      className="bv-block bv-quiz"
      data-bv-kind="quiz"
      data-bv-group="quiz"
      role="group"
      aria-label="Quick check"
    >
      <div className="bv-quiz-head">
        <span className="bv-quiz-kicker">Quick check</span>
        <p className="bv-quiz-prompt">{prompt.label}</p>
      </div>
      <div className="bv-quiz-options">
        {options.map((opt, idx) => {
          const pressed = opt.id !== null && target === opt.id
          const tag = OPTION_TAGS[idx] ?? String(idx + 1)
          const key = opt.id ?? `quiz-${block.index}-${idx}`
          if (!opt.id) {
            return (
              <div key={key} className="bv-node bv-quiz-opt bv-readonly">
                <span className="bv-quiz-tag" aria-hidden="true">{tag}</span>
                <span className="bv-node-text">{opt.label}</span>
              </div>
            )
          }
          return (
            <button
              key={key}
              type="button"
              className="bv-node bv-quiz-opt"
              aria-label={opt.label}
              aria-pressed={pressed}
              disabled={disabled}
              data-cue-id={opt.id}
              onKeyDown={e => moveFocusByArrow(e, 'vertical')}
              onClick={() => point(pressed ? null : opt.id)}
            >
              <span className="bv-quiz-tag" aria-hidden="true">{tag}</span>
              <span className="bv-node-text">{opt.label}</span>
              {pressed && <span className="bv-selected-dot" aria-hidden="true"/>}
            </button>
          )
        })}
      </div>
      {selectedOption?.id && (
        <div className="bv-quiz-actions">
          {check && (
            <button
              type="button"
              className="bv-quiz-check"
              disabled={disabled}
              onClick={() => check(selectedOption.id!)}
            >
              Check with tutor
            </button>
          )}
          <span className="bv-quiz-hint">or hold Space to explain why</span>
        </div>
      )}
    </div>
  )
}
