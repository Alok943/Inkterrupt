import './scenes.css'
import {MirrorScene} from './MirrorScene'
import {PolynomialScene} from './PolynomialScene'
import type {LessonSceneProps} from './types'

export type {LessonSceneKind, LessonSceneProps} from './types'

export function LessonScene({kind, params, target, progress, reveal, onPoint, stage, selected}: LessonSceneProps){
  if (kind === 'mirror') {
    return (
      <MirrorScene
        stage={stage} selected={selected} params={params}
        target={target}
        progress={progress}
        reveal={reveal}
        onPoint={onPoint}
      />
    )
  }
  if (kind === 'polynomial') {
    return (
      <PolynomialScene
        stage={stage} selected={selected} params={params}
        target={target}
        progress={progress}
        reveal={reveal}
        onPoint={onPoint}
      />
    )
  }
  return null
}
