import type {BoardCue} from './types'
import {CompareVisual} from './CompareVisual'
import {FlowVisual} from './FlowVisual'
import {extractItems, moveFocusByArrow} from './helpers'
import {MathVisual} from './MathVisual'
import {PlotVisual} from './PlotVisual'
import {QuizVisual} from './QuizVisual'
import './visuals.css'
import {Ink,Sketch} from './Ink'

export type BoardVisualProps = {
  block: BoardCue
  target: string | null
  speaking?: boolean
  disabled: boolean
  point: (id: string | null) => void
  check?: (id: string, answer?: string) => void
  lang?: 'en'|'hi'|'hinglish'
}

export function BoardVisual({block, target, speaking, disabled, point, check, lang}: BoardVisualProps){
  if (!block) return null
  const items = extractItems(block.labels, block.ids)
  if (!items.length) return null

  let inner = null
  if (block.kind === 'sketch' && block.symbols?.length) {
    const {id,label} = items[0]
    inner = <button type="button" className="bv-node bv-sketch" data-bv-kind="sketch"
      aria-label={label} data-cue-id={id} aria-pressed={!!id && target===id}
      disabled={disabled || !id} onClick={()=>point(target===id ? null : id)}>
      <Sketch symbols={block.symbols}/><span>{label}</span>
    </button>
  } else if (block.kind === 'flow') {
    inner = <FlowVisual block={block} target={target} disabled={disabled} point={point}/>
  } else if (block.kind === 'compare') {
    inner = <CompareVisual block={block} target={target} disabled={disabled} point={point}/>
  } else if (block.kind === 'math') {
    inner = <MathVisual block={block} target={target} disabled={disabled} point={point}/>
  } else if (block.kind === 'plot') {
    inner = <PlotVisual block={block} target={target} disabled={disabled} point={point}/>
  } else if (block.kind === 'quiz') {
    inner = <QuizVisual block={block} target={target} disabled={disabled} point={point} check={check} lang={lang}/>
  } else {
    const kind = block.kind === 'title' || block.kind === 'step' || block.kind === 'note' ? block.kind : 'note'
    inner = (
      <div
        className={`bv-block bv-${kind}`}
        data-bv-kind={kind}
        data-bv-group={kind}
      >
        {items.map((item, idx) => {
          const pressed = item.id !== null && target === item.id
          const key = item.id ?? `${kind}-${block.index}-${idx}`
          if (!item.id) {
            return (
              <div key={key} className={`bv-node bv-${kind}-card bv-readonly`}>
                <span className="bv-node-text">{item.label}</span>
              </div>
            )
          }
          return (
            <button
              key={key}
              type="button"
              className={`bv-node bv-${kind}-card`}
              aria-label={item.label}
              aria-pressed={pressed}
              disabled={disabled}
              data-cue-id={item.id}
              onKeyDown={e => moveFocusByArrow(e, 'vertical')}
              onClick={() => point(pressed ? null : item.id)}
            >
              <span className="bv-node-text">{item.label}</span>
              {pressed && <span className="bv-selected-dot" aria-hidden="true"/>}
            </button>
          )
        })}
      </div>
    )
  }

  if (!inner) return null
  return <div className="bv-root" data-speaking={speaking ? 'true' : undefined}>{block.ink?<Ink block={block}>{inner}</Ink>:inner}</div>
}
