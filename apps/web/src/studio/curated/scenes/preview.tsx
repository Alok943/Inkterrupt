import {useEffect, useState} from 'react'
import {flushSync} from 'react-dom'
import {createRoot} from 'react-dom/client'
import {LessonScene} from './index'
import type {LessonSceneKind} from './index'

type HarnessState = {
  kind: LessonSceneKind
  params: Record<string, number>
  target: string | null
  progress: number
  reveal: boolean
}

declare global {
  interface Window {
    __setScene?: (next: Partial<HarnessState>) => void
    __resetPointLog?: () => void
  }
}

const INITIAL: HarnessState = {
  kind: 'mirror',
  params: {surfaceDeg: 30},
  target: 'angle',
  progress: 1,
  reveal: false,
}

function PreviewApp(){
  const [state, setState] = useState<HarnessState>(INITIAL)
  const [points, setPoints] = useState<string[]>([])

  useEffect(() => {
    // Preview automation reads the rendered SVG as soon as these calls return.
    window.__setScene = next => flushSync(()=>setState(prev => ({...prev, ...next})))
    window.__resetPointLog = () => flushSync(()=>setPoints([]))
    return () => {
      delete window.__setScene
      delete window.__resetPointLog
    }
  }, [])

  const onPoint = (id: string) => {
    setPoints(prev => [...prev, id])
    setState(prev => ({...prev, target: id}))
  }

  return (
    <main style={{maxWidth: 680, margin: '0 auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 14}}>
      <section data-harness="live">
        <LessonScene
          kind={state.kind}
          params={state.params}
          target={state.target}
          progress={state.progress}
          reveal={state.reveal}
          onPoint={onPoint}
        />
        <div
          data-point-log={points.join(',')}
          data-last-point={points[points.length - 1] ?? ''}
          style={{marginTop: 8, fontSize: 13, color: '#4d5665'}}
        >
          Last point: {points[points.length - 1] ?? 'none'} ({points.length})
        </div>
      </section>

      <section data-preview="mirror-compact">
        <LessonScene
          kind="mirror"
          params={{surfaceDeg: 30}}
          target="angle"
          progress={0.85}
          reveal={false}
          onPoint={() => {}}
        />
      </section>

      <section data-preview="polynomial-compact">
        <LessonScene
          kind="polynomial"
          params={{a: 1, b: 0, c: -4, xMin: -3, xMax: 3}}
          target="leftRoot"
          progress={0.85}
          reveal={false}
          onPoint={() => {}}
        />
      </section>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<PreviewApp/>)
