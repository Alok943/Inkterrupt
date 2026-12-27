import {useEffect, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import type {BoardCue} from './types'
import {BoardVisual} from './BoardVisual'
import {
  COMPARE_LONG_HINDI,
  COMPARE_SIGNS_UNITS,
  COMPARE_SPEED,
  EMPTY_BLOCK,
  FLOW_2_NODES,
  FLOW_3_NODES,
  FLOW_4_NODES,
  FLOW_5_NODES,
  FLOW_LONG_HINDI,
  MATH_FRACTION,
  MATH_HINDI,
  MATH_LITERAL_FALLBACKS,
  MATH_PHYSICS_CHEM,
  MATH_STEPS,
  MISSING_ID_BLOCK,
  PLOT_DISCONTINUOUS,
  PLOT_QUADRATIC,
  QUIZ_PROTON,
  TURN_ONE_CUES,
  TURN_TWO_CUES,
  WHITESPACE_BLOCK,
} from './fixtures'
import './preview.css'

function PreviewApp(){
  const [target, setTarget] = useState<string | null>(null)
  const [disabled, setDisabled] = useState(false)
  const [lastLog, setLastLog] = useState('none')

  // Interactive pause / resume / interrupt / redraw simulator
  const [turn, setTurn] = useState<1 | 2>(1)
  const [visible, setVisible] = useState<BoardCue[]>([TURN_ONE_CUES[0], TURN_ONE_CUES[1]])
  const [pending, setPending] = useState<BoardCue[]>(TURN_ONE_CUES.slice(2))
  const [paused, setPaused] = useState(false)
  const [simTarget, setSimTarget] = useState<string | null>(null)
  const [simNote, setSimNote] = useState('Revealing Turn 1 cues…')
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    if (paused || pending.length === 0) return
    timerRef.current = window.setTimeout(() => {
      setVisible(prev => [...prev, pending[0]])
      setPending(prev => prev.slice(1))
    }, 350)
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [paused, pending])

  function handlePoint(id: string | null){
    setTarget(id)
    setLastLog(id ?? 'cleared')
  }

  function handleCheck(id: string){
    setTarget(id)
    setLastLog(`check:${id}`)
  }

  function handleSimPoint(id: string | null){
    setSimTarget(id)
    if (id !== null && pending.length > 0) {
      // Interruption drops pending cues cleanly.
      setPending([])
      setSimNote(`Selected ${id} · pending cues dropped`)
    } else if (id !== null) {
      setSimNote(`Selected ${id}`)
    } else {
      setSimNote('Selection cleared')
    }
  }

  function togglePause(){
    setPaused(prev => {
      const next = !prev
      setSimNote(next ? 'Paused · pending cues frozen' : 'Resumed · revealing pending cues')
      return next
    })
  }

  function redraw(nextTurn: 1 | 2){
    const cues = nextTurn === 1 ? TURN_ONE_CUES : TURN_TWO_CUES
    setTurn(nextTurn)
    setPaused(false)
    setSimTarget(null)
    setVisible([cues[0], cues[1]])
    setPending(cues.slice(2))
    setSimNote(`Redrawn Turn ${nextTurn} · stale cues cleared`)
  }

  function clearSim(){
    setPaused(false)
    setSimTarget(null)
    setVisible([])
    setPending([])
    setSimNote('Board cleared')
  }

  return (
    <div className="pv-wrap">
      <header className="pv-header">
        <div>
          <div className="pv-kicker">Isolated Playground Visuals · Navy, Ivory &amp; Gold</div>
          <h1>Interactive board cue components</h1>
        </div>
        <div className="pv-status" data-selected-id={target ?? ''} role="status">
          Active ID: {target ?? 'none'} · Last event: {lastLog}
        </div>
      </header>

      <main className="pv-grid">
        {/* 1. Pause / Redraw / Interruption Simulator */}
        <section className="pv-board" data-case="simulator" aria-label="Pause and redraw simulator">
          <div className="pv-bar">
            <span className="pv-bar-title">Live reveal · Turn {turn} ({pending.length} pending)</span>
            <div className="pv-controls">
              <button type="button" onClick={togglePause} aria-pressed={paused}>
                {paused ? 'Resume' : 'Pause'}
              </button>
              <button type="button" onClick={() => redraw(turn === 1 ? 2 : 1)}>
                Redraw
              </button>
              <button type="button" onClick={() => redraw(1)}>
                Reset Turn 1
              </button>
              <button type="button" onClick={clearSim}>
                Empty board
              </button>
              <button type="button" onClick={() => setDisabled(d => !d)} aria-pressed={disabled}>
                {disabled ? 'Enable clicks' : 'Disable clicks'}
              </button>
            </div>
          </div>
          <div className="pv-sheet pv-sheet-narrow">
            {visible.length === 0 ? (
              <p className="pv-empty-note" data-empty-board="true">No cues on the board.</p>
            ) : (
              visible.map(block => (
                <BoardVisual
                  key={`${turn}-${block.index}`}
                  block={block}
                  target={simTarget}
                  disabled={disabled}
                  point={handleSimPoint}
                />
              ))
            )}
          </div>
          <div className="pv-foot" data-sim-status={simTarget ?? ''} role="status">
            {simNote} · Pending: {pending.length} · Selected: {simTarget ?? 'none'}
          </div>
        </section>

        {/* 2. Flow Gallery (2 to 5 nodes + Hindi long labels) */}
        <section className="pv-board" data-case="flow" aria-label="Flow visuals">
          <div className="pv-bar">
            <span className="pv-bar-title">Flow · 2 to 5 nodes &amp; Hindi</span>
          </div>
          <div className="pv-sheet">
            <div className="pv-sub" data-fixture="flow-2">
              <p className="pv-caption">2 nodes</p>
              <BoardVisual block={FLOW_2_NODES} target={target} disabled={disabled} point={handlePoint}/>
            </div>
            <div className="pv-sub" data-fixture="flow-3">
              <p className="pv-caption">3 nodes</p>
              <BoardVisual block={FLOW_3_NODES} target={target} disabled={disabled} point={handlePoint}/>
            </div>
            <div className="pv-sub" data-fixture="flow-4">
              <p className="pv-caption">4 nodes (vertical rail)</p>
              <BoardVisual block={FLOW_4_NODES} target={target} disabled={disabled} point={handlePoint}/>
            </div>
            <div className="pv-sub" data-fixture="flow-5">
              <p className="pv-caption">5 nodes (max ordered path)</p>
              <BoardVisual block={FLOW_5_NODES} target={target} disabled={disabled} point={handlePoint}/>
            </div>
            <div className="pv-sub" data-fixture="flow-hindi">
              <p className="pv-caption">Long Devanagari / Hindi labels</p>
              <BoardVisual block={FLOW_LONG_HINDI} target={target} disabled={disabled} point={handlePoint}/>
            </div>
          </div>
        </section>

        {/* 3. Compare + Math side-by-side on wide screens */}
        <div className="pv-two-col">
          <section className="pv-board" data-case="compare" aria-label="Compare visuals">
            <div className="pv-bar">
              <span className="pv-bar-title">Compare · Two alternatives</span>
            </div>
            <div className="pv-sheet">
              <div className="pv-sub" data-fixture="compare-speed">
                <p className="pv-caption">Units &amp; approximations</p>
                <BoardVisual block={COMPARE_SPEED} target={target} disabled={disabled} point={handlePoint}/>
              </div>
              <div className="pv-sub" data-fixture="compare-signs">
                <p className="pv-caption">Signed quantities</p>
                <BoardVisual block={COMPARE_SIGNS_UNITS} target={target} disabled={disabled} point={handlePoint}/>
              </div>
              <div className="pv-sub" data-fixture="compare-hindi">
                <p className="pv-caption">Long bilingual Hindi / English</p>
                <BoardVisual block={COMPARE_LONG_HINDI} target={target} disabled={disabled} point={handlePoint}/>
              </div>
            </div>
          </section>

          <section className="pv-board" data-case="math" aria-label="Math visuals">
            <div className="pv-bar">
              <span className="pv-bar-title">Math · Formatted &amp; literal fallback</span>
            </div>
            <div className="pv-sheet">
              <div className="pv-sub" data-fixture="math-fraction">
                <p className="pv-caption">Simple fraction &amp; symbol</p>
                <BoardVisual block={MATH_FRACTION} target={target} disabled={disabled} point={handlePoint}/>
              </div>
              <div className="pv-sub" data-fixture="math-steps">
                <p className="pv-caption">Multi-step equation</p>
                <BoardVisual block={MATH_STEPS} target={target} disabled={disabled} point={handlePoint}/>
              </div>
              <div className="pv-sub" data-fixture="math-physics-chem">
                <p className="pv-caption">Signs, units, subscripts, powers &amp; root</p>
                <BoardVisual block={MATH_PHYSICS_CHEM} target={target} disabled={disabled} point={handlePoint}/>
              </div>
              <div className="pv-sub" data-fixture="math-hindi">
                <p className="pv-caption">Hindi formulas with units</p>
                <BoardVisual block={MATH_HINDI} target={target} disabled={disabled} point={handlePoint}/>
              </div>
              <div className="pv-sub" data-fixture="math-literal">
                <p className="pv-caption">Unsupported notation &amp; unsafe markup fallback</p>
                <BoardVisual block={MATH_LITERAL_FALLBACKS} target={target} disabled={disabled} point={handlePoint}/>
              </div>
            </div>
          </section>
        </div>

        {/* 4. Plot & Quiz */}
        <div className="pv-two-col">
          <section className="pv-board" data-case="plot" aria-label="Plot visuals">
            <div className="pv-bar">
              <span className="pv-bar-title">Plot · Parametric SVG &amp; landmarks</span>
            </div>
            <div className="pv-sheet">
              <div className="pv-sub" data-fixture="plot-quadratic">
                <p className="pv-caption">Quadratic with 4 selectable landmarks</p>
                <BoardVisual block={PLOT_QUADRATIC} target={target} disabled={disabled} point={handlePoint}/>
              </div>
              <div className="pv-sub" data-fixture="plot-discontinuous">
                <p className="pv-caption">Discontinuous curve (1 / x)</p>
                <BoardVisual block={PLOT_DISCONTINUOUS} target={target} disabled={disabled} point={handlePoint}/>
              </div>
            </div>
          </section>

          <section className="pv-board" data-case="quiz" aria-label="Quiz visuals">
            <div className="pv-bar">
              <span className="pv-bar-title">Quiz · Socratic micro-checkpoint</span>
            </div>
            <div className="pv-sheet">
              <div className="pv-sub" data-fixture="quiz-proton">
                <p className="pv-caption">Selectable options &amp; Check with tutor</p>
                <BoardVisual block={QUIZ_PROTON} target={target} disabled={disabled} point={handlePoint} check={handleCheck}/>
              </div>
            </div>
          </section>
        </div>

        {/* 5. Empty & malformed inputs */}
        <section className="pv-board" data-case="edge" aria-label="Empty and edge inputs">
          <div className="pv-bar">
            <span className="pv-bar-title">Edge cases · Empty, blank &amp; missing ID</span>
          </div>
          <div className="pv-sheet">
            <div className="pv-sub" data-fixture="empty">
              <p className="pv-caption">Empty labels array (renders nothing)</p>
              <BoardVisual block={EMPTY_BLOCK} target={target} disabled={disabled} point={handlePoint}/>
            </div>
            <div className="pv-sub" data-fixture="whitespace">
              <p className="pv-caption">Whitespace-only labels (renders nothing)</p>
              <BoardVisual block={WHITESPACE_BLOCK} target={target} disabled={disabled} point={handlePoint}/>
            </div>
            <div className="pv-sub" data-fixture="missing-id">
              <p className="pv-caption">Missing server ID (read-only fallback without inventing an ID)</p>
              <BoardVisual block={MISSING_ID_BLOCK} target={target} disabled={disabled} point={handlePoint}/>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<PreviewApp/>)
