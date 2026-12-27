import {useState} from 'react'
import type {BoardCue} from './types'
import {extractItems, moveFocusByArrow} from './helpers'

export type QuizVisualProps = {
  block: BoardCue
  target: string | null
  disabled: boolean
  point: (id: string | null) => void
  check?: (id: string, answer?: string) => void
  lang?: 'en'|'hi'|'hinglish'
}

const OPTION_TAGS = ['A', 'B', 'C', 'D'] as const

export function QuizVisual({block, target, disabled, point, check, lang}: QuizVisualProps){
  const [answer,setAnswer]=useState('')
  // Rotate display order once per mounted live quiz. Keep the server's option IDs.
  const [position]=useState(()=>Math.random())
  const hindi=lang==='hi'
  const items = extractItems(block.labels, block.ids)
  if (items.length < 3) return null

  const prompt = items[0]
  const choices = items.slice(1)
  const shift = lang ? Math.floor(position*choices.length) : 0
  const options = choices.slice(shift).concat(choices.slice(0,shift))

  return (
    <div
      className="bv-block bv-quiz"
      data-bv-kind="quiz"
      data-bv-group="quiz"
      role="group"
      aria-label="Quick check"
    >
      <div className="bv-quiz-head">
        <span className="bv-quiz-kicker">{hindi?'अभ्यास · बिना अंक':'Quick check · Ungraded'}</span>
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
              disabled={disabled || (!!check && pressed)}
              data-cue-id={opt.id}
              onKeyDown={e => moveFocusByArrow(e, 'vertical')}
              onClick={() => check ? check(opt.id!) : point(pressed ? null : opt.id)}
            >
              <span className="bv-quiz-tag" aria-hidden="true">{tag}</span>
              <span className="bv-node-text">{opt.label}</span>
              {pressed && <span className="bv-selected-dot" aria-hidden="true"/>}
            </button>
          )
        })}
      </div>
      {lang&&check&&prompt.id&&<form className="bv-answer" onSubmit={e=>{
        e.preventDefault()
        if(!disabled&&answer.trim()){
          check(prompt.id!,answer.trim())
          setAnswer('')
        }
      }}>
        <input aria-label={hindi?'अपना उत्तर':'Your answer'} placeholder={hindi?'या उत्तर लिखें…':'Or type your answer…'}
          maxLength={400} value={answer} disabled={disabled} onChange={e=>setAnswer(e.target.value)}/>
        <button type="submit" className="bv-quiz-check" disabled={disabled||!answer.trim()}>{hindi?'भेजें':'Send'}</button>
        <span className="bv-quiz-hint">{hindi?'पहले Answer by voice चुनें, फिर माइक दबाकर रखें।':'Select Answer by voice, then hold the microphone. Hold to talk starts a new question.'}</span>
      </form>}
    </div>
  )
}
