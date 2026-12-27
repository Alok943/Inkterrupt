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

export type ConstructPolynomialBoardProps = BoardPlaybackProps & {
  alpha?: number
  beta?: number
}

export function ConstructPolynomialBoard({
  alpha = -1,
  beta = 4,
  stage,
  progress,
  reveal,
  target,
  selected,
  paused,
  onPoint,
}: ConstructPolynomialBoardProps) {
  const sum = alpha + beta
  const prod = alpha * beta

  const s0 = stageProgress(stage, 0, progress)
  const s1 = stageProgress(stage, 1, progress)
  const s2 = stageProgress(stage, 2, progress)
  const s3 = stageProgress(stage, 3, progress)

  const bCoef = -sum
  const bStr = bCoef === 0 ? '' : bCoef > 0 ? ` + ${bCoef === 1 ? '' : fmtSigned(bCoef)}x` : ` − ${Math.abs(bCoef) === 1 ? '' : fmtSigned(Math.abs(bCoef))}x`
  const cStr = prod === 0 ? '' : prod > 0 ? ` + ${fmtSigned(prod)}` : ` − ${fmtSigned(Math.abs(prod))}`
  const builtText = `x²${bStr}${cStr}`

  const row0Y = 74
  const row1Y = 142
  const row2Y = 204
  const row3Y = 268

  const pointers: Record<string, Point2D> = {
    givenZeros: {x: 240, y: row0Y},
    sumCalc: {x: 136, y: row1Y},
    productCalc: {x: 344, y: row1Y},
    templateSlot: {x: 240, y: row2Y},
    builtPoly: {x: 240, y: row3Y},
  }

  let livePointer: {id: string; point: Point2D} | null = null
  if (stage === 0) {
    livePointer = {id: 'givenZeros', point: lerpPoint({x: 136, y: row0Y}, {x: 344, y: row0Y}, s0)}
  } else if (stage === 1) {
    livePointer = {
      id: s1 < 0.5 ? 'sumCalc' : 'productCalc',
      point: lerpPoint(pointers.sumCalc, pointers.productCalc, s1),
    }
  } else if (stage === 2) {
    livePointer = {id: 'templateSlot', point: lerpPoint({x: 112, y: row2Y}, {x: 368, y: row2Y}, s2)}
  } else if (stage === 3) {
    livePointer = {id: 'builtPoly', point: lerpPoint({x: 112, y: row3Y + 14}, {x: 368, y: row3Y + 14}, s3)}
  }

  return (
    <BoardFrame
      kind="construct-polynomial"
      ariaLabel="Constructing a quadratic polynomial from its zeros"
      stage={stage}
      progress={progress}
      reveal={reveal}
      paused={paused}
      width={BOARD_W}
      height={BOARD_H}
    >
      <text x={24} y={30} className="cs-board-kicker">BUILD POLYNOMIAL FROM ZEROS</text>
      <line x1={24} y1={40} x2={456} y2={40} className="cs-board-rule"/>

      {/* Stage 0: Given zeros */}
      <SelectableTarget
        id="givenZeros"
        ariaLabel={`Given zeros alpha equals ${fmtSigned(alpha)} and beta equals ${fmtSigned(beta)}`}
        active={target === 'givenZeros'}
        onPoint={onPoint}
        hitRect={{x: 68, y: row0Y - 22, width: 344, height: 44}}
      >
        <g opacity={Math.max(0.25, stepSpan(s0, 0, 0.55))}>
          <rect x={88} y={row0Y - 18} width={128} height={34} rx={10} className="cs-pill-bg-accent"/>
          <text x={152} y={row0Y + 5} textAnchor="middle" className="cs-label-accent">α = {fmtSigned(alpha)}</text>
        </g>
        <g opacity={stepSpan(s0, 0.35, 0.9)}>
          <rect x={264} y={row0Y - 18} width={128} height={34} rx={10} className="cs-pill-bg-accent"/>
          <text x={328} y={row0Y + 5} textAnchor="middle" className="cs-label-accent">β = {fmtSigned(beta)}</text>
        </g>
      </SelectableTarget>

      {/* Stage 1: Compute S and P */}
      {isStageVisible(stage, 1) && (
        <g data-retained-stage="1">
          <ProgressiveConnector d={`M 152 ${row0Y + 18} L 136 ${row1Y - 20}`} progress={stepSpan(s1, 0.05, 0.45)} tone="gold"/>
          <ProgressiveConnector d={`M 328 ${row0Y + 18} L 344 ${row1Y - 20}`} progress={stepSpan(s1, 0.4, 0.82)} tone="teal"/>

          <SelectableTarget
            id="sumCalc"
            ariaLabel={`Sum S equals alpha plus beta equals ${fmtSigned(sum)}`}
            active={target === 'sumCalc'}
            onPoint={onPoint}
            hitRect={{x: 34, y: row1Y - 22, width: 200, height: 44}}
          >
            <g opacity={stepSpan(s1, 0.1, 0.55)}>
              <rect x={38} y={row1Y - 18} width={192} height={36} rx={9} className="cs-pill-bg"/>
              <text x={134} y={row1Y + 5} textAnchor="middle" className="cs-label">
                S = α + β = {fmtSigned(sum)}
              </text>
            </g>
          </SelectableTarget>

          <SelectableTarget
            id="productCalc"
            ariaLabel={`Product P equals alpha times beta equals ${fmtSigned(prod)}`}
            active={target === 'productCalc'}
            onPoint={onPoint}
            hitRect={{x: 246, y: row1Y - 22, width: 200, height: 44}}
          >
            <g opacity={stepSpan(s1, 0.45, 0.92)}>
              <rect x={250} y={row1Y - 18} width={192} height={36} rx={9} className="cs-pill-bg-teal"/>
              <text x={346} y={row1Y + 5} textAnchor="middle" className="cs-label-teal">
                P = αβ = {fmtSigned(prod)}
              </text>
            </g>
          </SelectableTarget>
        </g>
      )}

      {/* Stage 2: Template x² - Sx + P with highlighted S & P slots */}
      {isStageVisible(stage, 2) && (
        <g data-retained-stage="2">
          <SelectableTarget
            id="templateSlot"
            ariaLabel="Quadratic template x squared minus S x plus P"
            active={target === 'templateSlot'}
            onPoint={onPoint}
            hitRect={{x: 56, y: row2Y - 24, width: 368, height: 46}}
          >
            <ProgressiveHighlight x={218} y={row2Y - 17} width={44} height={30} progress={stepSpan(s2, 0.3, 0.8)} tone="gold"/>
            <ProgressiveHighlight x={294} y={row2Y - 17} width={34} height={30} progress={stepSpan(s2, 0.5, 0.95)} tone="teal"/>
            <text x={240} y={row2Y + 5} textAnchor="middle" className="cs-math-eq" opacity={stepSpan(s2, 0.05, 0.6)}>
              p(x) = x² − S·x + P
            </text>
            <ProgressiveUnderline x1={206} x2={222} y={row2Y + 14} progress={stepSpan(s2, 0.45, 0.9)} tone="accent"/>
          </SelectableTarget>
        </g>
      )}

      {/* Stage 3: Final constructed polynomial (masked before reveal) */}
      {isStageVisible(stage, 3) && (
        <g data-retained-stage="3">
          <SelectableTarget
            id="builtPoly"
            ariaLabel={reveal ? `Constructed polynomial p of x equals ${builtText}` : 'Constructed polynomial result'}
            active={target === 'builtPoly'}
            onPoint={onPoint}
            hitRect={{x: 48, y: row3Y - 26, width: 384, height: 50}}
          >
            <rect x={54} y={row3Y - 22} width={372} height={44} rx={11} className="cs-result-box" opacity={stepSpan(s3, 0.05, 0.55)}/>
            <text x={240} y={row3Y + 5} textAnchor="middle" className="cs-math-result" opacity={stepSpan(s3, 0.05, 0.6)}>
              p(x) = {reveal ? builtText : 'x² − (?)x + (?)'}
            </text>
            <ProgressiveUnderline x1={120} x2={360} y={row3Y + 15} progress={stepSpan(s3, 0.5, 0.98)} tone="teal"/>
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
