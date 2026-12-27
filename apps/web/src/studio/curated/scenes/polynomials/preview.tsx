import {useEffect, useState} from 'react'
import {flushSync} from 'react-dom'
import {createRoot} from 'react-dom/client'
import '../scenes.css'
import {
  ConstructPolynomialBoard,
  DegreeCoefficientsBoard,
  FactorisationBoard,
  LikeTermsBoard,
  LinearGraphBoard,
  PolynomialChapterBoard,
  QuadraticZerosBoard,
  SubstitutionBoard,
  SumProductBoard,
} from './index'
import type {QuadraticZerosMode} from './index'

type BoardKind =
  | 'like-terms'
  | 'degree-coefficients'
  | 'substitution'
  | 'linear-graph'
  | 'quadratic-zeros'
  | 'factorisation'
  | 'sum-product'
  | 'construct-polynomial'
  | 'chapter'

type HarnessState = {
  board: BoardKind
  stage: number | undefined
  progress: number
  reveal: boolean
  target: string | null
  selected: boolean
  paused: boolean
  mode: QuadraticZerosMode
  topicIndex: number
  cubic: boolean
  cancelToZero: boolean
}

declare global {
  interface Window {
    __setBoard?: (next: Partial<HarnessState>) => void
    __resetPointLog?: () => void
  }
}

const INITIAL: HarnessState = {
  board: 'like-terms',
  stage: 0,
  progress: 0.5,
  reveal: false,
  target: null,
  selected: false,
  paused: false,
  mode: 'compare',
  topicIndex: 0,
  cubic: false,
  cancelToZero: false,
}

function PreviewApp() {
  const [state, setState] = useState<HarnessState>(INITIAL)
  const [points, setPoints] = useState<string[]>([])

  useEffect(() => {
    window.__setBoard = next => flushSync(() => setState(prev => ({...prev, ...next})))
    window.__resetPointLog = () => flushSync(() => setPoints([]))
    return () => {
      delete window.__setBoard
      delete window.__resetPointLog
    }
  }, [])

  const onPoint = (id: string) => {
    setPoints(prev => [...prev, id])
    setState(prev => ({...prev, target: id, selected: true, paused: true}))
  }

  const common = {
    stage: state.stage,
    progress: state.progress,
    reveal: state.reveal,
    target: state.target,
    selected: state.selected,
    paused: state.paused,
    onPoint,
  }

  const renderBoard = () => {
    switch (state.board) {
      case 'like-terms':
        return (
          <LikeTermsBoard
            {...common}
            terms={
              state.cancelToZero
                ? [
                    {id: 'term-0', coef: 1, power: 3, label: 'x³'},
                    {id: 'term-1', coef: -1, power: 3, label: '− x³'},
                    {id: 'term-2', coef: 4, power: 1, label: '+ 4x'},
                    {id: 'term-3', coef: -1, power: 0, label: '− 1'},
                  ]
                : undefined
            }
          />
        )
      case 'degree-coefficients':
        return <DegreeCoefficientsBoard {...common} a={2} b={2} c={5}/>
      case 'substitution':
        return <SubstitutionBoard {...common} fnName="q" a={1} b={0} c={-4} inputValue={2}/>
      case 'linear-graph':
        return <LinearGraphBoard {...common} m={2} c={-6} xMin={-1} xMax={5}/>
      case 'quadratic-zeros':
        return <QuadraticZerosBoard {...common} mode={state.mode}/>
      case 'factorisation':
        return <FactorisationBoard {...common} r1={2} r2={3}/>
      case 'sum-product':
        return state.cubic ? (
          <SumProductBoard
            {...common}
            a={1}
            b={-6}
            c={11}
            d={-6}
            expandedLabel="(x − 1)(x − 2)(x − 3) = x³ − 6x² + 11x − 6"
          />
        ) : (
          <SumProductBoard {...common} a={1} b={-5} c={6}/>
        )
      case 'construct-polynomial':
        return <ConstructPolynomialBoard {...common} alpha={-1} beta={4}/>
      case 'chapter':
        return <PolynomialChapterBoard {...common} topicIndex={state.topicIndex}/>
    }
  }

  return (
    <main style={{maxWidth: 680, margin: '0 auto', padding: 10, display: 'flex', flexDirection: 'column', gap: 10}}>
      <section data-harness="live">
        {renderBoard()}
        <div
          data-point-log={points.join(',')}
          data-last-point={points[points.length - 1] ?? ''}
          style={{marginTop: 6, fontSize: 13, color: '#4d5665'}}
        >
          Last point: {points[points.length - 1] ?? 'none'} ({points.length}) · Paused: {String(state.paused)}
        </div>
      </section>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<PreviewApp/>)
