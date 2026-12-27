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
  kind: 'title' | 'note' | 'step' | 'math' | 'flow' | 'compare' | 'plot' | 'quiz' | 'sketch'
  labels: string[]
  ids: string[]
  offset: number
  index: number
  atSample?: number
  plot?: PlotData
  symbols?: string[]
  ink?: {progress:number,paint?:()=>void}
}
