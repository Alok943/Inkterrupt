import type { ReactNode } from 'react'

export type Selection = {
  selected_id: string
  board_revision: number
}

export type VoiceState = 'idle' | 'listening' | 'speaking' | 'paused'

export type CourseInfo = {
  gradeLabel: string
  subjectLabel: string
}

export type LessonStep = {
  id: string
  number: string
  label: string
}

export type TranscriptEntry = {
  id: string
  text: string
  selectedId: string | null
  boardRevision: number
}

export type EndedSummary = {
  stepLabel: string
  questionCount: number
}

export type ClassroomShellProps = {
  title: string
  subtitle?: string
  badge?: string
  course: CourseInfo
  language: string
  steps: readonly LessonStep[]
  currentStepId: string
  onSelectStep: (stepId: string) => void
  caption: string
  transcript: readonly TranscriptEntry[]
  voiceState: VoiceState
  isMuted: boolean
  isSessionEnded: boolean
  isKeyboardOpen: boolean
  onToggleMute: () => void
  onInterrupt: () => void
  onToggleKeyboard: () => void
  onSubmitText: (text: string) => void
  onEndSession: () => void
  onRestartSession: () => void
  endedSummary?: EndedSummary
  boardRevision: number
  lastSelection: Selection | null
  children: ReactNode
}
