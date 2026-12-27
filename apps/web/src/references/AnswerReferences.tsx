import {SourceReferences} from './SourceReferences'
import {
  selectAnswerReferences,
  type AnswerState,
  type SourcePassage,
  type TurnEvidence,
} from './referenceValidation'

export type {AnswerState, SourcePassage, TurnEvidence}

export interface AnswerReferencesProps {
  /** Opaque turn key unique across sessions. */
  activeTurnKey: string | null | undefined
  /** Current state of the tutor's answer. References render only when 'complete'. */
  answerState: AnswerState
  /** Optional evidence envelope returned separately from the model text. */
  evidence?: TurnEvidence | null
}

export function AnswerReferences({
  activeTurnKey,
  answerState,
  evidence,
}: AnswerReferencesProps) {
  const resolved = selectAnswerReferences({
    activeTurnKey,
    answerState,
    evidence,
  })
  if (!resolved) return null

  return (
    <SourceReferences
      key={resolved.turnKey}
      turnKey={resolved.turnKey}
      sources={resolved.sources}
    />
  )
}
