import {
  BOARD_H,
  BOARD_W,
  BoardFrame,
  HybridPointer,
  ProgressiveConnector,
  ProgressiveHighlight,
  ProgressiveUnderline,
  SelectableTarget,
  fmtSigned,
  isStageVisible,
  lerpPoint,
  stageProgress,
  stepSpan,
  type BoardPlaybackProps,
} from './BoardPrimitives'
import type {Point2D} from '../types'

export type FactorisationBoardProps = BoardPlaybackProps & {
  /** Monic or general quadratic x² + bx + c = (x - r1)(x - r2). Default x² − 5x + 6. */
  r1?: number
  r2?: number
}

function fmtFactor(r: number): string {
  if (Math.abs(r) < 1e-9) return 'x'
  return r > 0 ? `(x − ${fmtSigned(r)})` : `(x + ${fmtSigned(Math.abs(r))})`
}

function signedX(k: number, isFirst: boolean): string {
  const abs = Math.abs(k)
  const sign = k < 0 ? (isFirst ? '−' : ' − ') : isFirst ? '' : ' + '
  return `${sign}${abs === 1 ? '' : fmtSigned(abs)}x`
}

export function FactorisationBoard({
  r1 = 2,
  r2 = 3,
  stage,
  progress,
  reveal,
  target,
  selected,
  paused,
  onPoint,
}: FactorisationBoardProps) {
  // (x - r1)(x - r2) = x² + bx + c, where p = -r1, q = -r2, b = p + q, c = p * q
  const pVal = -r1
  const qVal = -r2
  const b = pVal + qVal
  const c = pVal * qVal

  const s0 = stageProgress(stage, 0, progress)
  const s1 = stageProgress(stage, 1, progress)
  const s2 = stageProgress(stage, 2, progress)
  const s3 = stageProgress(stage, 3, progress)

  const row0Y = 76
  const row1Y = 142
  const row2Y = 204
  const row3Y = 268

  const exprText = `x²${b === 0 ? '' : signedX(b, false)}${c === 0 ? '' : c > 0 ? ` + ${fmtSigned(c)}` : ` − ${fmtSigned(Math.abs(c))}`}`
  const splitText = `x²${signedX(pVal, false)}${signedX(qVal, false)}${c === 0 ? '' : c > 0 ? ` + ${fmtSigned(c)}` : ` − ${fmtSigned(Math.abs(c))}`}`
  const groupText = `x${fmtFactor(r1)} ${qVal >= 0 ? '+' : '−'} ${fmtSigned(Math.abs(qVal))}${fmtFactor(r1)}`
  const factoredText = `${fmtFactor(r1)}${fmtFactor(r2)} = 0`

  const pointers: Record<string, Point2D> = {
    quadExpr: {x: 184, y: row0Y},
    splitPair: {x: 214, y: row1Y},
    groupedExpr: {x: 224, y: row2Y},
    factoredExpr: {x: 184, y: row3Y},
    rootsResult: {x: 382, y: row3Y},
  }

  let livePointer: {id: string; point: Point2D} | null = null
  if (stage === 0) {
    livePointer = {id: 'quadExpr', point: lerpPoint({x: 68, y: row0Y}, {x: 374, y: row0Y}, s0)}
  } else if (stage === 1) {
    livePointer = {id: 'splitPair', point: lerpPoint({x: 146, y: row0Y + 14}, {x: 242, y: row1Y}, s1)}
  } else if (stage === 2) {
    livePointer = {id: 'groupedExpr', point: lerpPoint({x: 78, y: row2Y + 12}, {x: 332, y: row2Y + 12}, s2)}
  } else if (stage === 3) {
    livePointer = {
      id: s3 < 0.55 ? 'factoredExpr' : 'rootsResult',
      point: lerpPoint({x: 84, y: row3Y + 12}, {x: 404, y: row3Y + 12}, s3),
    }
  }

  return (
    <BoardFrame
      kind="factorisation"
      ariaLabel="Step-by-step quadratic factorisation by splitting the middle term"
      stage={stage}
      progress={progress}
      reveal={reveal}
      paused={paused}
      width={BOARD_W}
      height={BOARD_H}
    >
      <text x={24} y={30} className="cs-board-kicker">FACTORISE STEP BY STEP</text>
      <line x1={24} y1={40} x2={456} y2={40} className="cs-board-rule"/>

      {/* Stage 0: Original quadratic + sum/product hint */}
      <SelectableTarget
        id="quadExpr"
        ariaLabel={`Quadratic polynomial ${exprText}`}
        active={target === 'quadExpr'}
        onPoint={onPoint}
        hitRect={{x: 24, y: row0Y - 24, width: 432, height: 46}}
      >
        <ProgressiveHighlight x={118} y={row0Y - 17} width={56} height={30} progress={stepSpan(s0, 0.35, 0.9)} tone="gold"/>
        <text x={44} y={row0Y + 5} className="cs-math-eq" opacity={Math.max(0.25, stepSpan(s0, 0, 0.45))}>
          1. {exprText}
        </text>
        <g opacity={stepSpan(s0, 0.45, 0.95)}>
          <rect x={286} y={row0Y - 16} width={166} height={28} rx={8} className="cs-pill-bg"/>
          <text x={369} y={row0Y + 3} textAnchor="middle" className="cs-label-soft">
            sum {fmtSigned(b)}, prod {fmtSigned(c)}
          </text>
        </g>
      </SelectableTarget>

      {/* Stage 1: Split middle term (retains line 1) */}
      {isStageVisible(stage, 1) && (
        <g data-retained-stage="1">
          <ProgressiveConnector
            d={`M 146 ${row0Y + 16} L 146 ${row1Y - 18}`}
            progress={stepSpan(s1, 0.05, 0.45)}
            tone="gold"
          />
          <SelectableTarget
            id="splitPair"
            ariaLabel={`Middle term split into ${signedX(pVal, true)} and ${signedX(qVal, true)}`}
            active={target === 'splitPair'}
            onPoint={onPoint}
            hitRect={{x: 24, y: row1Y - 24, width: 432, height: 46}}
          >
            <ProgressiveHighlight x={112} y={row1Y - 17} width={118} height={30} progress={stepSpan(s1, 0.3, 0.92)} tone="gold"/>
            <text x={44} y={row1Y + 5} className="cs-math-eq" opacity={stepSpan(s1, 0.2, 0.85)}>
              2. {splitText}
            </text>
          </SelectableTarget>
        </g>
      )}

      {/* Stage 2: Group pairs and pull common factor (retains lines 1-2) */}
      {isStageVisible(stage, 2) && (
        <g data-retained-stage="2">
          <SelectableTarget
            id="groupedExpr"
            ariaLabel={`Grouped expression ${groupText}`}
            active={target === 'groupedExpr'}
            onPoint={onPoint}
            hitRect={{x: 24, y: row2Y - 24, width: 432, height: 46}}
          >
            <text x={44} y={row2Y + 5} className="cs-math-eq" opacity={stepSpan(s2, 0.05, 0.6)}>
              3. {groupText}
            </text>
            <ProgressiveUnderline x1={86} x2={164} y={row2Y + 14} progress={stepSpan(s2, 0.4, 0.8)} tone="teal"/>
            <ProgressiveUnderline x1={216} x2={294} y={row2Y + 14} progress={stepSpan(s2, 0.6, 0.98)} tone="teal"/>
          </SelectableTarget>
        </g>
      )}

      {/* Stage 3: Factored form & zeros (retains lines 1-3, hides zeros until reveal) */}
      {isStageVisible(stage, 3) && (
        <g data-retained-stage="3">
          <SelectableTarget
            id="factoredExpr"
            ariaLabel={reveal ? `Factored form ${factoredText}` : 'Factored binomial form'}
            active={target === 'factoredExpr'}
            onPoint={onPoint}
            hitRect={{x: 24, y: row3Y - 26, width: 256, height: 50}}
          >
            <rect x={32} y={row3Y - 22} width={246} height={42} rx={10} className="cs-result-box" opacity={stepSpan(s3, 0.05, 0.5)}/>
            <text x={48} y={row3Y + 5} className="cs-math-result" opacity={stepSpan(s3, 0.05, 0.55)}>
              {reveal ? factoredText : '(x − ?)(x − ?) = 0'}
            </text>
            <ProgressiveUnderline x1={48} x2={252} y={row3Y + 14} progress={stepSpan(s3, 0.4, 0.8)} tone="teal"/>
          </SelectableTarget>

          <SelectableTarget
            id="rootsResult"
            ariaLabel={reveal ? `Zeros are ${fmtSigned(r1)} and ${fmtSigned(r2)}` : 'Zeros from factors'}
            active={target === 'rootsResult'}
            onPoint={onPoint}
            hitRect={{x: 294, y: row3Y - 24, width: 162, height: 48}}
          >
            <g opacity={stepSpan(s3, 0.5, 0.96)}>
              <rect x={298} y={row3Y - 20} width={154} height={38} rx={10} className="cs-pill-bg-accent"/>
              <text x={375} y={row3Y + 4} textAnchor="middle" className="cs-label-accent">
                x = {reveal ? `${fmtSigned(r1)}, ${fmtSigned(r2)}` : '?'}
              </text>
            </g>
          </SelectableTarget>
        </g>
      )}

      <HybridPointer
        target={target}
        selected={selected}
        pointers={pointers}
        livePointer={livePointer}
        progress={progress}
      />
    </BoardFrame>
  )
}
