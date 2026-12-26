import type {BoardCue} from './types'
import {extractItems, moveFocusByArrow} from './helpers'

export type FlowVisualProps = {
  block: BoardCue
  target: string | null
  disabled: boolean
  point: (id: string | null) => void
}

function HorizontalConnector(){
  return (
    <span className="bv-flow-conn bv-flow-conn-h" aria-hidden="true">
      <svg viewBox="0 0 28 16" width="28" height="16" focusable="false">
        <line x1="2" y1="8" x2="21" y2="8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
        <polyline points="16,3 22,8 16,13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </span>
  )
}

function VerticalConnector(){
  return (
    <span className="bv-flow-conn bv-flow-conn-v" aria-hidden="true">
      <svg viewBox="0 0 16 24" width="16" height="24" focusable="false">
        <line x1="8" y1="2" x2="8" y2="17" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
        <polyline points="3,12 8,18 13,12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </span>
  )
}

export function FlowVisual({block, target, disabled, point}: FlowVisualProps){
  const items = extractItems(block.labels, block.ids)
  if (!items.length) return null

  const maxLen = Math.max(...items.map(item => item.label.length))
  // Keep 4-5 nodes or long multi-word labels in a vertical rail so text never crushes into narrow columns.
  const forceVertical = items.length >= 4 || maxLen > 38
  const layout = forceVertical ? 'vertical' : 'responsive'

  return (
    <div
      className="bv-block bv-flow"
      data-bv-kind="flow"
      data-bv-group="flow"
      data-bv-layout={layout}
      data-bv-count={items.length}
      role="group"
      aria-label="Process flow"
    >
      <ol className="bv-flow-list">
        {items.map((item, idx) => {
          const pressed = item.id !== null && target === item.id
          const key = item.id ?? `flow-${block.index}-${idx}`
          return (
            <li key={key} className="bv-flow-item">
              {idx > 0 && (
                <>
                  <HorizontalConnector/>
                  <VerticalConnector/>
                </>
              )}
              {item.id ? (
                <button
                  type="button"
                  className="bv-node bv-flow-node"
                  aria-label={item.label}
                  aria-pressed={pressed}
                  disabled={disabled}
                  data-cue-id={item.id}
                  onKeyDown={e => moveFocusByArrow(e, forceVertical ? 'vertical' : 'horizontal')}
                  onClick={() => point(pressed ? null : item.id)}
                >
                  <span className="bv-step-badge" aria-hidden="true">{idx + 1}</span>
                  <span className="bv-node-text">{item.label}</span>
                  {pressed && <span className="bv-selected-dot" aria-hidden="true"/>}
                </button>
              ) : (
                <div className="bv-node bv-flow-node bv-readonly">
                  <span className="bv-step-badge" aria-hidden="true">{idx + 1}</span>
                  <span className="bv-node-text">{item.label}</span>
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
