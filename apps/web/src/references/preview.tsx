import {StrictMode, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {AnswerReferences, type AnswerState, type TurnEvidence} from './AnswerReferences'
import {SourceReferences, type SourcePassage} from './SourceReferences'
import {
  DEMO_EMPTY_ENTRY,
  DEMO_EXAMPLE,
  DEMO_LONG_ENGLISH,
  DEMO_LONG_HINDI,
  DEMO_LONG_TOKEN,
  DEMO_MALFORMED_MIX,
  DEMO_MOTION_TABLE,
  DEMO_SOLUTION,
  DEMO_UNKNOWN_PAGE,
  DEMO_UNTRUSTED_TEXT,
  DEMO_WALK,
  DEMO_WALK_TURN_B,
} from './fixtures'
import './preview.css'

interface CaseDef {
  id: string
  label: string
  note: string
  reply: string
  sources: SourcePassage[]
}

const STATIC_CASES: CaseDef[] = [
  {
    id: 'empty',
    label: 'Empty',
    note: 'Renders nothing under the answer',
    reply: 'During a wait, time moves forward while total distance stays the same.',
    sources: [],
  },
  {
    id: 'single',
    label: 'Single source',
    note: 'docs/reference-example.json shape',
    reply: 'The line stays flat because the clock ticks forward while total distance stays at 25 m.',
    sources: [DEMO_WALK],
  },
  {
    id: 'motion-table',
    label: 'Motion table',
    note: 'Preserves line breaks and units',
    reply: 'Between 20 s and 40 s the total distance stays at 40 m, so the speed during the wait is 0 m/s.',
    sources: [DEMO_MOTION_TABLE],
  },
  {
    id: 'duplicate',
    label: 'Duplicate IDs & empty entry',
    note: 'Deduplicates ID, drops blank text',
    reply: 'Even when a retriever repeats a passage or emits a blank row, only one card appears.',
    sources: [DEMO_WALK, DEMO_WALK, DEMO_EMPTY_ENTRY],
  },
  {
    id: 'two',
    label: 'Two sources',
    note: 'Explanation + worked example',
    reply: 'A flat segment means zero added distance over that interval, so average speed is 0 m/s.',
    sources: [DEMO_WALK, DEMO_EXAMPLE],
  },
  {
    id: 'solution',
    label: 'Hidden solution',
    note: 'Solution kind is excluded',
    reply: 'Think about what happens to total distance when the wheels stop turning.',
    sources: [DEMO_SOLUTION, DEMO_WALK],
  },
  {
    id: 'solution-only',
    label: 'Solution only',
    note: 'Renders nothing when only solutions exist',
    reply: 'Try checking whether the cyclist moved during those 20 seconds first.',
    sources: [DEMO_SOLUTION],
  },
  {
    id: 'pdf-only',
    label: 'Unknown printed page',
    note: 'Explicit PDF page label, null section',
    reply: 'Compare the steepness of both segments over the same 15-second span.',
    sources: [DEMO_UNKNOWN_PAGE],
  },
  {
    id: 'long-multilingual',
    label: 'Long Hindi & English',
    note: 'Devanagari and long prose wrapping',
    reply: 'रुकावट के दौरान समय आगे बढ़ता है पर कुल दूरी कम नहीं होती — ग्राफ़ की रेखा क्षैतिज रहती है।',
    sources: [DEMO_LONG_HINDI, DEMO_LONG_ENGLISH],
  },
  {
    id: 'long-token',
    label: 'Long unbreakable token',
    note: 'No horizontal scroll at 360 px',
    reply: 'Long identifiers inside retrieved notes wrap cleanly inside the card.',
    sources: [DEMO_LONG_TOKEN],
  },
  {
    id: 'text-only',
    label: 'Plain-text safety',
    note: 'Angle brackets stay literal text',
    reply: 'Markup-like characters inside retrieved text are never interpreted as HTML.',
    sources: [DEMO_UNTRUSTED_TEXT],
  },
]

interface TurnSimState {
  activeTurnKey: string | null
  answerState: AnswerState
  question: string
  answer: string
  evidence: TurnEvidence | null
  eventNote: string
}

const INITIAL_TURN: TurnSimState = {
  activeTurnKey: 'sim-s1:t1',
  answerState: 'complete',
  question: 'Why does the distance stay at 40 m when the cyclist stops?',
  answer: 'Speed becomes 0 m/s while waiting, so zero extra metres are added and total distance stays at 40 m.',
  evidence: {turnKey: 'sim-s1:t1', sources: [DEMO_MOTION_TABLE]},
  eventNote: 'Turn 1 complete with matching synthetic evidence.',
}

function TurnSimulator() {
  const [sim, setSim] = useState<TurnSimState>(INITIAL_TURN)
  const [scenario, setScenario] = useState('normal')

  function startNormal() {
    setScenario('normal')
    setSim(INITIAL_TURN)
  }

  function startStreaming() {
    setScenario('streaming')
    setSim({
      activeTurnKey: 'sim-s1:stream',
      answerState: 'streaming',
      question: 'What is the speed from 0 s to 20 s?',
      answer: 'From 0 s to 20 s she covers 40 m, so…',
      evidence: {turnKey: 'sim-s1:stream', sources: [DEMO_MOTION_TABLE]},
      eventNote: 'Streaming: references stay hidden until answerState is complete.',
    })
  }

  function startTurnA() {
    setScenario('turn-a')
    setSim({
      activeTurnKey: 'sim-s1:turn-a',
      answerState: 'complete',
      question: 'Explain the waiting interval in Turn A.',
      answer: 'Turn A answer: time moves forward while cumulative distance stays unchanged.',
      evidence: {turnKey: 'sim-s1:turn-a', sources: [DEMO_WALK]},
      eventNote: 'Turn A complete with sourceId "demo-walk-1". Expand it, then switch to Turn B.',
    })
  }

  function startTurnB() {
    setScenario('turn-b')
    setSim({
      activeTurnKey: 'sim-s1:turn-b',
      answerState: 'complete',
      question: 'Now ask a second rapid question (Turn B).',
      answer: 'Turn B answer: same sourceId "demo-walk-1", new turn key.',
      evidence: {turnKey: 'sim-s1:turn-b', sources: [DEMO_WALK_TURN_B]},
      eventNote: 'Turn B complete. Disclosure must reset collapsed even with repeated sourceId.',
    })
  }

  function deliverLateA() {
    setScenario('late-a')
    setSim((prev) => ({
      ...prev,
      evidence: {turnKey: 'sim-s1:turn-a', sources: [DEMO_WALK]},
      eventNote: 'Delayed evidence for Turn A arrived after Turn B — ignored because keys differ.',
    }))
  }

  function interruptTurn() {
    setScenario('interrupt')
    setSim((prev) => ({
      ...prev,
      answerState: 'interrupted',
      eventNote: 'Interrupted: previous references removed immediately.',
    }))
  }

  function resetEvent(label: string) {
    setScenario(label.toLowerCase().replace(/\s+/g, '-'))
    setSim({
      activeTurnKey: null,
      answerState: 'interrupted',
      question: '',
      answer: '',
      evidence: null,
      eventNote: `${label}: cleared active turn and removed references.`,
    })
  }

  function showMalformedArray() {
    setScenario('malformed-array')
    setSim({
      activeTurnKey: 'sim-s1:malformed-all',
      answerState: 'complete',
      question: 'What if the retriever returns malformed data?',
      answer: 'The tutor answer still renders cleanly even when every evidence item fails validation.',
      evidence: {turnKey: 'sim-s1:malformed-all', sources: 'not-an-array'},
      eventNote: 'Non-array sources rejected without throwing; no reference rendered.',
    })
  }

  function showMalformedMixed() {
    setScenario('malformed-mix')
    setSim({
      activeTurnKey: 'sim-s1:malformed-mix',
      answerState: 'complete',
      question: 'What if valid and malformed entries arrive together?',
      answer: 'Invalid rows and solutions are dropped while valid passages stay available.',
      evidence: {turnKey: 'sim-s1:malformed-mix', sources: DEMO_MALFORMED_MIX},
      eventNote: 'Mixed array: 13 invalid/solution rows dropped, 1 valid passage kept.',
    })
  }

  function showNoEvidence() {
    setScenario('no-evidence')
    setSim({
      activeTurnKey: 'sim-s1:empty-ev',
      answerState: 'complete',
      question: 'Can a model reply invent a reference on its own?',
      answer: 'Source: Fake Book, p. 99 — answer text mentioning a page cannot produce a card.',
      evidence: null,
      eventNote: 'No evidence envelope supplied: nothing rendered under the answer.',
    })
  }

  return (
    <section className="srp-case" data-simulator="turns" aria-label="Turn-scoped reference simulator">
      <div className="srp-controls">
        <button type="button" className="srp-btn" aria-pressed={scenario === 'normal'} onClick={startNormal}>
          Normal answer
        </button>
        <button type="button" className="srp-btn" aria-pressed={scenario === 'streaming'} onClick={startStreaming}>
          Streaming
        </button>
        <button type="button" className="srp-btn" aria-pressed={scenario === 'turn-a'} onClick={startTurnA}>
          Turn A
        </button>
        <button type="button" className="srp-btn" aria-pressed={scenario === 'turn-b'} onClick={startTurnB}>
          Turn B (same ID)
        </button>
        <button type="button" className="srp-btn" aria-pressed={scenario === 'late-a'} onClick={deliverLateA}>
          Late A evidence
        </button>
        <button type="button" className="srp-btn" aria-pressed={scenario === 'interrupt'} onClick={interruptTurn}>
          Interrupt
        </button>
        <button type="button" className="srp-btn" onClick={() => resetEvent('Retry')}>
          Retry
        </button>
        <button type="button" className="srp-btn" onClick={() => resetEvent('End session')}>
          End session
        </button>
        <button type="button" className="srp-btn" onClick={() => resetEvent('New question')}>
          New question
        </button>
        <button type="button" className="srp-btn" aria-pressed={scenario === 'malformed-array'} onClick={showMalformedArray}>
          Malformed array
        </button>
        <button type="button" className="srp-btn" aria-pressed={scenario === 'malformed-mix'} onClick={showMalformedMixed}>
          Mixed invalid + valid
        </button>
        <button type="button" className="srp-btn" aria-pressed={scenario === 'no-evidence'} onClick={showNoEvidence}>
          No evidence
        </button>
      </div>

      <p className="srp-turn-meta">
        <span>Turn: <b>{sim.activeTurnKey ?? 'none'}</b></span>
        <span className="srp-state-pill" data-state={sim.answerState}>{sim.answerState}</span>
      </p>

      {sim.question && (
        <p className="srp-question">
          <span className="srp-speaker">You</span>
          {sim.question}
        </p>
      )}
      {sim.answer && (
        <p className="srp-answer" data-sim-answer="true">
          <span className="srp-speaker">Mohit</span>
          {sim.answer}
        </p>
      )}

      <AnswerReferences
        activeTurnKey={sim.activeTurnKey}
        answerState={sim.answerState}
        evidence={sim.evidence}
      />

      <p className="srp-log" role="status">{sim.eventNote}</p>
    </section>
  )
}

function Preview() {
  return (
    <main className="srp-page">
      <header className="srp-header">
        <p className="srp-kicker">Isolated Component Preview · Synthetic Fixtures</p>
        <h1>Answer &amp; Source References</h1>
        <p className="srp-lead">
          Turn-scoped references that belong to one completed answer. All passages below are
          original synthetic examples — not NCERT or verified textbook text.
        </p>
      </header>

      <h2 className="srp-section-title">Turn-scoped simulator</h2>
      <TurnSimulator />

      <h2 className="srp-section-title">Card edge cases</h2>
      <div className="srp-cases">
        {STATIC_CASES.map((item) => (
          <article className="srp-case" key={item.id} data-case={item.id}>
            <div className="srp-case-head">
              <h2>{item.label}</h2>
              <span className="srp-case-tag">{item.note}</span>
            </div>
            <p className="srp-answer">
              <span className="srp-speaker">Mohit</span>
              {item.reply}
            </p>
            <SourceReferences sources={item.sources} />
          </article>
        ))}
      </div>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Preview />
  </StrictMode>,
)
