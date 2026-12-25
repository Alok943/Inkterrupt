import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ClassroomShell } from './ClassroomShell'
import { DistanceTimeGraph } from './DistanceTimeGraph'
import {
  DISTANCE_TIME_POINTS,
  DISTANCE_TIME_SEGMENTS,
  INITIAL_BOARD_REVISION,
  INITIAL_STEP_ID,
  MOTION_COURSE,
  MOTION_LANGUAGE,
  MOTION_STEPS,
  MOTION_TOPIC_TITLE,
} from './motionFixture'
import type { EndedSummary, Selection, TranscriptEntry, VoiceState } from './types'
import './classroom.css'

function getStepById(stepId: string) {
  return MOTION_STEPS.find((step) => step.id === stepId) ?? MOTION_STEPS[1]
}

function ClassroomPreview() {
  const initialStep = getStepById(INITIAL_STEP_ID)

  const [currentStepId, setCurrentStepId] = useState<string>(initialStep.id)
  const [boardRevision, setBoardRevision] = useState<number>(INITIAL_BOARD_REVISION)
  const [selection, setSelection] = useState<Selection | null>(null)
  const [voiceState, setVoiceState] = useState<VoiceState>(initialStep.initialVoiceState)
  const [caption, setCaption] = useState<string>(initialStep.initialCaption)
  const [isMuted, setIsMuted] = useState<boolean>(false)
  const [isKeyboardOpen, setIsKeyboardOpen] = useState<boolean>(false)
  const [isSessionEnded, setIsSessionEnded] = useState<boolean>(false)
  const [endedSummary, setEndedSummary] = useState<EndedSummary | null>(null)
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([])

  const currentStep = getStepById(currentStepId)
  const selectedId =
    selection !== null && selection.board_revision === boardRevision
      ? selection.selected_id
      : null

  const handleSelectSegment = (next: Selection) => {
    if (isSessionEnded) return
    setSelection(next)
    setVoiceState('paused')
    const prompt = currentStep.segmentPrompts[next.selected_id]
    if (prompt) {
      setCaption(prompt)
    }
  }

  const handleSelectStep = (stepId: string) => {
    if (isSessionEnded || stepId === currentStepId) return
    const nextStep = getStepById(stepId)
    setCurrentStepId(nextStep.id)
    setBoardRevision((prev) => prev + 1)
    setSelection(null)
    setVoiceState(nextStep.initialVoiceState)
    setCaption(nextStep.initialCaption)
  }

  const handleInterrupt = () => {
    if (isSessionEnded) return
    setVoiceState('listening')
    if (selectedId) {
      setCaption(currentStep.segmentPrompts[selectedId] ?? 'Listening… apna sawaal poochho.')
    } else {
      setCaption('Listening (preview)… apna sawaal poochho.')
    }
  }

  const handleToggleMute = () => {
    if (isSessionEnded) return
    setIsMuted((prev) => !prev)
  }

  const handleToggleKeyboard = () => {
    if (isSessionEnded) return
    setIsKeyboardOpen((prev) => !prev)
  }

  const handleSubmitText = (text: string) => {
    if (isSessionEnded) return
    const entry: TranscriptEntry = {
      id: `local-${Date.now()}-${transcript.length}`,
      text,
      selectedId,
      boardRevision,
    }
    setTranscript((prev) => [...prev, entry])
    setCaption(`“${text}”`)
    setVoiceState('listening')
  }

  const handleEndSession = () => {
    if (isSessionEnded) return
    setEndedSummary({
      stepLabel: `${currentStep.number} ${currentStep.label}`,
      questionCount: transcript.length,
    })
    setSelection(null)
    setTranscript([])
    setIsKeyboardOpen(false)
    setVoiceState('idle')
    setIsSessionEnded(true)
  }

  const handleRestartSession = () => {
    const resetStep = getStepById(INITIAL_STEP_ID)
    setCurrentStepId(resetStep.id)
    setBoardRevision(INITIAL_BOARD_REVISION)
    setSelection(null)
    setVoiceState(resetStep.initialVoiceState)
    setCaption(resetStep.initialCaption)
    setIsMuted(false)
    setIsKeyboardOpen(false)
    setIsSessionEnded(false)
    setEndedSummary(null)
    setTranscript([])
  }

  return (
    <ClassroomShell
      title={MOTION_TOPIC_TITLE}
      subtitle={currentStep.heading}
      badge="Preview"
      course={MOTION_COURSE}
      language={MOTION_LANGUAGE}
      steps={MOTION_STEPS}
      currentStepId={currentStep.id}
      onSelectStep={handleSelectStep}
      caption={caption}
      transcript={transcript}
      voiceState={voiceState}
      isMuted={isMuted}
      isSessionEnded={isSessionEnded}
      isKeyboardOpen={isKeyboardOpen}
      onToggleMute={handleToggleMute}
      onInterrupt={handleInterrupt}
      onToggleKeyboard={handleToggleKeyboard}
      onSubmitText={handleSubmitText}
      onEndSession={handleEndSession}
      onRestartSession={handleRestartSession}
      endedSummary={endedSummary ?? undefined}
      boardRevision={boardRevision}
      lastSelection={selection}
    >
      <DistanceTimeGraph
        points={DISTANCE_TIME_POINTS}
        segments={DISTANCE_TIME_SEGMENTS}
        selectedId={selectedId}
        boardRevision={boardRevision}
        helperText={currentStep.helper}
        onSelect={handleSelectSegment}
      />
    </ClassroomShell>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ClassroomPreview />
  </StrictMode>,
)
