export type PlotMark = {
  x: number
  y: number
}

export type PlotData = {
  expr: string
  xMin: number
  xMax: number
  marks: PlotMark[]
}

export type BoardCue = {
  kind: 'title' | 'note' | 'step' | 'math' | 'flow' | 'compare' | 'plot' | 'quiz'
  labels: string[]
  ids: string[]
  offset: number
  index: number
  atSample?: number
  plot?: PlotData
}
