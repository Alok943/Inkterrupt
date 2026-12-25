import type { CourseInfo, LessonStep, VoiceState } from './types'

export type GraphPoint = {
  id: string
  label: string
  t: number
  d: number
  labelOffsetX: number
  labelOffsetY: number
}

export type GraphSegment = {
  id: string
  label: string
  from: string
  to: string
  rangeLabel: string
  coordsLabel: string
  exampleQuestion: string
}

export type MotionStepFixture = LessonStep & {
  heading: string
  helper: string
  initialCaption: string
  initialVoiceState: VoiceState
  segmentPrompts: Record<string, string>
}

export const MOTION_COURSE: CourseInfo = {
  gradeLabel: 'Class 9',
  subjectLabel: 'Science',
}

export const MOTION_TOPIC_TITLE = 'Motion'
export const MOTION_LANGUAGE = 'Hinglish'
export const INITIAL_STEP_ID = 'reading-graphs'
export const INITIAL_BOARD_REVISION = 1

export const DISTANCE_TIME_POINTS: readonly GraphPoint[] = [
  { id: 'O', label: 'O', t: 0, d: 0, labelOffsetX: 14, labelOffsetY: -12 },
  { id: 'A', label: 'A', t: 20, d: 60, labelOffsetX: 0, labelOffsetY: -16 },
  { id: 'B', label: 'B', t: 40, d: 60, labelOffsetX: 0, labelOffsetY: -16 },
  { id: 'C', label: 'C', t: 60, d: 120, labelOffsetX: 14, labelOffsetY: -10 },
]

export const DISTANCE_TIME_SEGMENTS: readonly GraphSegment[] = [
  {
    id: 'graph.segment.0',
    label: 'OA',
    from: 'O',
    to: 'A',
    rangeLabel: '0–20 s',
    coordsLabel: '(0, 0) → (20, 60)',
    exampleQuestion: 'OA mein speed constant kaise hai?',
  },
  {
    id: 'graph.segment.1',
    label: 'AB',
    from: 'A',
    to: 'B',
    rangeLabel: '20–40 s',
    coordsLabel: '(20, 60) → (40, 60)',
    exampleQuestion: 'Yahaan distance kyun nahi badh raha?',
  },
  {
    id: 'graph.segment.2',
    label: 'BC',
    from: 'B',
    to: 'C',
    rangeLabel: '40–60 s',
    coordsLabel: '(40, 60) → (60, 120)',
    exampleQuestion: 'BC aur OA mein se kaunsa tez hai?',
  },
]

export const MOTION_STEPS: readonly MotionStepFixture[] = [
  {
    id: 'distance',
    number: '01',
    label: 'Distance',
    heading: 'How distance adds up',
    helper: 'Explore how total distance changes from O to C over 60 seconds.',
    initialCaption: 'O se C tak total distance 120 m hai, par beech mein ek pause bhi hai.',
    initialVoiceState: 'speaking',
    segmentPrompts: {
      'graph.segment.0': 'O se A tak kitna distance cover hua?',
      'graph.segment.1': 'Yahaan distance kyun nahi badh raha?',
      'graph.segment.2': 'B se C tak aur kitna distance add hua?',
    },
  },
  {
    id: 'reading-graphs',
    number: '02',
    label: 'Reading graphs',
    heading: 'Distance–time graph',
    helper: 'Select a segment to pause the preview teacher and ask about it.',
    initialCaption: 'Is graph mein teen segments hain — OA, AB aur BC. Kisi par bhi click karke poochho.',
    initialVoiceState: 'speaking',
    segmentPrompts: {
      'graph.segment.0': 'OA mein speed constant kaise hai?',
      'graph.segment.1': 'Yahaan distance kyun nahi badh raha?',
      'graph.segment.2': 'BC aur OA mein se kaunsa tez hai?',
    },
  },
  {
    id: 'at-rest',
    number: '03',
    label: 'At rest',
    heading: 'Reading a flat segment',
    helper: 'Compare time and distance change across each section.',
    initialCaption: 'Jab time badhe par distance same rahe, line flat dikhti hai.',
    initialVoiceState: 'speaking',
    segmentPrompts: {
      'graph.segment.0': 'Kya OA par object ruka hua hai?',
      'graph.segment.1': 'Yahaan distance kyun nahi badh raha?',
      'graph.segment.2': 'B ke baad object ne kya kiya?',
    },
  },
  {
    id: 'practice',
    number: '04',
    label: 'Practice',
    heading: 'Check it yourself',
    helper: 'Pick any segment you want to discuss — no answers are pre-highlighted.',
    initialCaption: 'Kisi ek segment ko choose karo aur apna sawaal poochho.',
    initialVoiceState: 'listening',
    segmentPrompts: {
      'graph.segment.0': 'Segment OA selected — apna sawaal type ya note karo.',
      'graph.segment.1': 'Segment AB selected — apna sawaal type ya note karo.',
      'graph.segment.2': 'Segment BC selected — apna sawaal type ya note karo.',
    },
  },
]
