import type {KeyboardEvent, ReactNode} from 'react'
import {TeacherPointer} from '../TeacherPointer'
import {clampProgress} from '../geometry'
import type {Point2D} from '../types'

export type BoardPlaybackProps = {
  /** Zero-based teaching stage. Undefined shows all stages built (check/transfer view). */
  stage?: number
  /** Normalized 0..1 progress within the current stage (existing playback contract). */
  progress: number
  /** When false, hides final answers/coordinates/verdicts including aria-labels. */
  reveal: boolean
  /** Currently focused or pointed target ID. */
  target: string | null
  /** True when the learner explicitly selected a target (pauses auto-pointer tracking). */
  selected?: boolean
  /** True when playback is paused; surfaced as data-paused for visual state & tests. */
  paused?: boolean
  /** Fires with the stable selectable object ID when clicked or activated via keyboard. */
  onPoint: (id: string) => void
}

export const BOARD_W = 480
export const BOARD_H = 320

export function stepSpan(progress: number, start: number, end: number): number {
  const p = clampProgress(progress)
  if (end <= start) return p >= start ? 1 : 0
  return Math.max(0, Math.min(1, (p - start) / (end - start)))
}

export function stageProgress(stage: number | undefined, currentStage: number, progress: number): number {
  if (stage === undefined) return 1
  if (stage > currentStage) return 1
  if (stage < currentStage) return 0
  return clampProgress(progress)
}

export function isStageVisible(stage: number | undefined, requiredStage: number): boolean {
  return stage === undefined || stage >= requiredStage
}

export function lerpPoint(from: Point2D, to: Point2D, t: number): Point2D {
  const u = Math.max(0, Math.min(1, t))
  return {
    x: from.x + (to.x - from.x) * u,
    y: from.y + (to.y - from.y) * u,
  }
}

export function handleTargetKey(e: KeyboardEvent<SVGGElement>, id: string, onPoint: (id: string) => void) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    onPoint(id)
  }
}

export function signedTerm(coef: number, variable: string, isFirst: boolean): string {
  const abs = Math.abs(coef)
  const sign = coef < 0 ? (isFirst ? '−' : ' − ') : (isFirst ? '' : ' + ')
  const num = variable && abs === 1 ? '' : String(Number(abs.toFixed(2)))
  return `${sign}${num}${variable}`
}

export function fmtSigned(n: number): string {
  if (Math.abs(n) < 1e-9) return '0'
  const clean = Number(n.toFixed(2))
  return clean < 0 ? `−${Math.abs(clean)}` : String(clean)
}

type BoardFrameProps = {
  kind: string
  ariaLabel: string
  stage?: number
  progress: number
  reveal: boolean
  paused?: boolean
  supported?: boolean
  width?: number
  height?: number
  children: ReactNode
}

export function BoardFrame({
  kind,
  ariaLabel,
  stage,
  progress,
  reveal,
  paused = false,
  supported = true,
  width = BOARD_W,
  height = BOARD_H,
  children,
}: BoardFrameProps) {
  const p = clampProgress(progress)
  return (
    <div
      className="cs-root cs-poly-board"
      data-scene-kind={kind}
      data-supported={supported ? 'true' : 'false'}
      data-stage={stage === undefined ? 'all' : String(stage)}
      data-progress={p.toFixed(3)}
      data-reveal={reveal ? 'true' : 'false'}
      data-paused={paused ? 'true' : 'false'}
    >
      <div className="cs-frame">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="cs-svg"
          role="group"
          aria-label={ariaLabel}
        >
          {children}
        </svg>
      </div>
    </div>
  )
}

type SelectableTargetProps = {
  id: string
  ariaLabel: string
  active: boolean
  onPoint: (id: string) => void
  hitRect?: {x: number; y: number; width: number; height: number; rx?: number}
  children: ReactNode
}

export function SelectableTarget({id, ariaLabel, active, onPoint, hitRect, children}: SelectableTargetProps) {
  return (
    <g
      role="button"
      tabIndex={0}
      className="cs-target"
      data-target={id}
      data-active={active ? 'true' : 'false'}
      aria-label={ariaLabel}
      onClick={() => onPoint(id)}
      onKeyDown={e => handleTargetKey(e, id, onPoint)}
    >
      {hitRect && (
        <>
          <rect
            x={hitRect.x}
            y={hitRect.y}
            width={Math.max(hitRect.width, 36)}
            height={Math.max(hitRect.height, 36)}
            rx={hitRect.rx ?? 8}
            className="cs-hit"
          />
          <rect
            x={hitRect.x + 2}
            y={hitRect.y + 2}
            width={Math.max(hitRect.width - 4, 32)}
            height={Math.max(hitRect.height - 4, 32)}
            rx={hitRect.rx ?? 8}
            className="cs-focus-ring"
          />
          <rect
            x={hitRect.x + 2}
            y={hitRect.y + 2}
            width={Math.max(hitRect.width - 4, 32)}
            height={Math.max(hitRect.height - 4, 32)}
            rx={hitRect.rx ?? 8}
            strokeWidth={6}
            className="cs-hover-glow"
          />
        </>
      )}
      {children}
    </g>
  )
}

type ProgressiveHighlightProps = {
  x: number
  y: number
  width: number
  height: number
  progress: number
  tone?: 'gold' | 'teal' | 'accent' | 'navy'
  rx?: number
}

export function ProgressiveHighlight({
  x,
  y,
  width,
  height,
  progress,
  tone = 'gold',
  rx = 7,
}: ProgressiveHighlightProps) {
  const t = clampProgress(progress)
  if (t <= 0.001) return null
  return (
    <rect
      x={x}
      y={y}
      width={Math.max(2, width * t)}
      height={height}
      rx={rx}
      className={`cs-hl cs-hl-${tone}`}
      data-highlight-progress={t.toFixed(3)}
      pointerEvents="none"
    />
  )
}

type ProgressiveUnderlineProps = {
  x1: number
  x2: number
  y: number
  progress: number
  tone?: 'navy' | 'teal' | 'accent' | 'gold'
}

export function ProgressiveUnderline({x1, x2, y, progress, tone = 'teal'}: ProgressiveUnderlineProps) {
  const t = clampProgress(progress)
  if (t <= 0.001) return null
  return (
    <line
      x1={x1}
      y1={y}
      x2={x2}
      y2={y}
      pathLength={1}
      strokeDasharray="1"
      strokeDashoffset={1 - t}
      className={`cs-underline cs-underline-${tone}`}
      data-underline-progress={t.toFixed(3)}
      pointerEvents="none"
    />
  )
}

type CancellationStrokeProps = {
  x1: number
  y1: number
  x2: number
  y2: number
  progress: number
  tone?: 'accent' | 'gold'
}

export function CancellationStroke({x1, y1, x2, y2, progress, tone = 'accent'}: CancellationStrokeProps) {
  const t = clampProgress(progress)
  if (t <= 0.001) return null
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      pathLength={1}
      strokeDasharray="1"
      strokeDashoffset={1 - t}
      className={`cs-cancel-stroke cs-cancel-${tone}`}
      data-cancel-stroke="true"
      data-cancel-progress={t.toFixed(3)}
      pointerEvents="none"
    />
  )
}

type ProgressiveConnectorProps = {
  d: string
  progress: number
  tone?: 'navy' | 'teal' | 'accent' | 'gold'
  dashed?: boolean
}

export function ProgressiveConnector({d, progress, tone = 'navy', dashed = false}: ProgressiveConnectorProps) {
  const t = clampProgress(progress)
  if (t <= 0.001) return null
  return (
    <path
      d={d}
      pathLength={1}
      strokeDasharray={dashed ? '0.06 0.04' : '1'}
      strokeDashoffset={dashed ? 0 : 1 - t}
      opacity={dashed ? t : 1}
      className={`cs-connector cs-connector-${tone}`}
      pointerEvents="none"
    />
  )
}

type HybridPointerProps = {
  target: string | null
  selected?: boolean
  pointers: Record<string, Point2D>
  livePointer: {id: string; point: Point2D} | null
  progress: number
}

export function HybridPointer({target, selected, pointers, livePointer, progress}: HybridPointerProps) {
  let active = target && pointers[target] ? {id: target, point: pointers[target]} : null
  if (!selected && livePointer) {
    active = livePointer
  }
  if (!active) return null
  return <TeacherPointer targetId={active.id} point={active.point} progress={clampProgress(progress)}/>
}
