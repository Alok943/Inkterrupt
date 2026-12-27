export type LessonSceneKind = 'mirror' | 'polynomial'

export type LessonSceneProps = {
  kind: LessonSceneKind
  params: Record<string, number>
  target: string | null
  stage?: number
  selected?: boolean
  progress: number
  reveal: boolean
  onPoint: (id: string) => void
}

export type Point2D = {
  x: number
  y: number
}
