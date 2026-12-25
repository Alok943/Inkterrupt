import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BinarySearchBoard,
  type BoardId,
  type BoardSelection,
} from './BinarySearchBoard'
import './board.css'

type Fixture = {
  board_revision: number
  values: readonly number[]
  target: number
  low: number
  high: number
  mid: number | null
  showIndices: boolean
  highlighted: BoardId | null
  prompt: string
}

const SHARED_VALUES: readonly number[] = [3, 7, 11, 15, 19, 23, 27]

const FIXTURES: readonly Fixture[] = [
  {
    board_revision: 4,
    values: SHARED_VALUES,
    target: 23,
    low: 0,
    high: 6,
    mid: 3,
    showIndices: false,
    highlighted: 'mid.label',
    prompt: 'Which 3 do you mean?',
  },
  {
    board_revision: 5,
    values: SHARED_VALUES,
    target: 23,
    low: 0,
    high: 6,
    mid: 3,
    showIndices: true,
    highlighted: 'cell.3',
    prompt: 'What value is at index 4?',
  },
  {
    board_revision: 6,
    values: SHARED_VALUES,
    target: 23,
    low: 4,
    high: 6,
    mid: 5,
    showIndices: true,
    highlighted: null,
    prompt: 'Why can we discard the first four values?',
  },
  {
    board_revision: 7,
    values: [2, 6, 9, 14, 21, 28, 35],
    target: 6,
    low: 0,
    high: 6,
    mid: null,
    showIndices: false,
    highlighted: null,
    prompt: 'Find 6 on your own.',
  },
]

function BoardPreview() {
  const [fixtureIndex, setFixtureIndex] = useState(0)
  const [lastSelection, setLastSelection] = useState<BoardSelection | null>(null)

  const fixture = FIXTURES[fixtureIndex]
  const selected =
    lastSelection !== null && lastSelection.board_revision === fixture.board_revision
      ? lastSelection.selected_id
      : null

  const goToFixture = (nextIndex: number) => {
    setFixtureIndex(nextIndex)
    setLastSelection(null)
  }

  const handleReset = () => {
    setFixtureIndex(0)
    setLastSelection(null)
  }

  const handleSelect = (event: BoardSelection) => {
    setLastSelection(event)
  }

  return (
    <main className="bp-page">
      <header className="bp-header">
        <div className="bp-brand">
          inkterrupt<span className="bp-brand-dot">.</span>
        </div>
        <span className="bp-badge">Board preview</span>
      </header>

      <section className="bp-intro" aria-live="polite">
        <div className="bp-eyebrow">
          <span className="bp-rev">Revision {fixture.board_revision}</span>
          <span className="bp-meta">
            Step {fixtureIndex + 1} of {FIXTURES.length}
          </span>
        </div>
        <h1 className="bp-title">{fixture.prompt}</h1>
      </section>

      <BinarySearchBoard
        values={fixture.values}
        target={fixture.target}
        low={fixture.low}
        high={fixture.high}
        mid={fixture.mid}
        board_revision={fixture.board_revision}
        showIndices={fixture.showIndices}
        highlighted={fixture.highlighted}
        selected={selected}
        onSelect={handleSelect}
      />

      <div className="bp-controls" role="group" aria-label="Preview controls">
        <button
          type="button"
          className="bp-btn"
          disabled={fixtureIndex === 0}
          onClick={() => goToFixture(fixtureIndex - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="bp-btn bp-btn--primary"
          disabled={fixtureIndex === FIXTURES.length - 1}
          onClick={() => goToFixture(fixtureIndex + 1)}
        >
          Next
        </button>
        <button
          type="button"
          className="bp-btn bp-btn--reset"
          onClick={handleReset}
        >
          Reset
        </button>
      </div>

      <section className="bp-readout" aria-label="Last selection event">
        <span className="bp-readout-label">Last selection</span>
        <pre
          className={`bp-readout-code${lastSelection === null ? ' is-empty' : ''}`}
          aria-live="polite"
        >
          {lastSelection ? JSON.stringify(lastSelection) : 'No selection yet'}
        </pre>
      </section>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BoardPreview />
  </StrictMode>,
)
