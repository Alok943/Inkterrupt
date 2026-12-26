export type BoardCue = {
  kind: 'title' | 'note' | 'step' | 'math' | 'flow' | 'compare'
  labels: string[]
  ids: string[]
  offset: number
  index: number
  atSample?: number
}
