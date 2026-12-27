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

export type SumProductBoardProps = BoardPlaybackProps & {
  a?: number
  b?: number
  c?: number
  /** Optional cubic constant term d (activates cubic three-zeros mode with alternating signs). */
  d?: number
  expandedLabel?: string
}

export function SumProductBoard({
  a = 1,
  b = -5,
  c = 6,
  d,
  expandedLabel,
  stage,
  progress,
  reveal,
  target,
  selected,
  paused,
  onPoint,
}: SumProductBoardProps) {
  const isCubic = d !== undefined
  const s0 = stageProgress(stage, 0, progress)
  const s1 = stageProgress(stage, 1, progress)
  const s2 = stageProgress(stage, 2, progress)

  const sumVal = Math.abs(a) > 1e-9 ? -b / a : 0
  const prodOrPairVal = Math.abs(a) > 1e-9 ? c / a : 0
  const cubicProdVal = isCubic && Math.abs(a) > 1e-9 ? -d / a : 0

  const defaultExpanded = isCubic
    ? '(x − 1)(x − 2)(x − 3) = x³ − 6x² + 11x − 6'
    : '(x − 2)(x − 3) = x² − 5x + 6'
  const headerExpr = expandedLabel ?? defaultExpanded

  const row0Y = 78
  const row1Y = 148
  const row2Y = 236

  const pointers: Record<string, Point2D> = {
    expandedForm: {x: 240, y: row0Y},
    standardForm: {x: 240, y: row1Y},
    sumFormula: {x: isCubic ? 94 : 138, y: row2Y},
    productFormula: {x: isCubic ? 240 : 342, y: row2Y},
  }
  if (isCubic) {
    pointers.cubicTriple = {x: 386, y: row2Y}
  }

  let livePointer: {id: string; point: Point2D} | null = null
  if (stage === 0) {
    livePointer = {id: 'expandedForm', point: lerpPoint({x: 48, y: row0Y}, {x: 430, y: row0Y}, s0)}
  } else if (stage === 1) {
    livePointer = {id: 'sumFormula', point: lerpPoint({x: 186, y: row1Y}, pointers.sumFormula, s1)}
  } else if (stage === 2) {
    livePointer = {
      id: isCubic && s2 > 0.55 ? 'cubicTriple' : 'productFormula',
      point: lerpPoint(pointers.productFormula, isCubic ? pointers.cubicTriple : {x: 392, y: row2Y + 14}, s2),
    }
  }

  return (
    <BoardFrame
      kind="sum-product"
      ariaLabel={isCubic ? 'Sum and product of three cubic zeros' : 'Sum and product of quadratic zeros'}
      stage={stage}
      progress={progress}
      reveal={reveal}
      paused={paused}
      width={BOARD_W}
      height={BOARD_H}
    >
      <text x={24} y={30} className="cs-board-kicker">
        {isCubic ? 'CUBIC ZEROS · ALTERNATING SIGNS' : 'ZEROS & COEFFICIENTS'}
      </text>
      <line x1={24} y1={40} x2={456} y2={40} className="cs-board-rule"/>

      {/* Stage 0: Expanded factors & standard form */}
      <SelectableTarget
        id="expandedForm"
        ariaLabel={`Expanded polynomial ${headerExpr}`}
        active={target === 'expandedForm'}
        onPoint={onPoint}
        hitRect={{x: 20, y: row0Y - 22, width: 440, height: 42}}
      >
        <text x={240} y={row0Y + 4} textAnchor="middle" className="cs-math-sub" opacity={Math.max(0.25, stepSpan(s0, 0, 0.6))}>
          {headerExpr}
        </text>
      </SelectableTarget>

      <SelectableTarget
        id="standardForm"
        ariaLabel={isCubic ? 'Standard cubic form a x cubed plus b x squared plus c x plus d' : 'Standard quadratic form a x squared plus b x plus c'}
        active={target === 'standardForm'}
        onPoint={onPoint}
        hitRect={{x: 56, y: row1Y - 24, width: 368, height: 46}}
      >
        <ProgressiveHighlight x={118} y={row1Y - 17} width={244} height={32} progress={stepSpan(s0, 0.4, 0.96)} tone="gold"/>
        <text x={240} y={row1Y + 5} textAnchor="middle" className="cs-math-eq" opacity={stepSpan(s0, 0.3, 0.85)}>
          {isCubic ? 'ax³ + bx² + cx + d,  a ≠ 0' : 'ax² + bx + c,  a ≠ 0'}
        </text>
      </SelectableTarget>

      {/* Stage 1: Sum of zeros */}
      {isStageVisible(stage, 1) && (
        <g data-retained-stage="1">
          <ProgressiveConnector
            d={`M 180 ${row1Y + 18} Q 140 ${row2Y - 46} ${pointers.sumFormula.x} ${row2Y - 34}`}
            progress={stepSpan(s1, 0.05, 0.48)}
            tone="accent"
          />
          <SelectableTarget
            id="sumFormula"
            ariaLabel={reveal ? `Sum of zeros equals negative b over a, which is ${fmtSigned(sumVal)}` : 'Sum of zeros equals negative b over a'}
            active={target === 'sumFormula'}
            onPoint={onPoint}
            hitRect={{
              x: isCubic ? 18 : 34,
              y: row2Y - 36,
              width: isCubic ? 148 : 204,
              height: 76,
              rx: 10,
            }}
          >
            <g opacity={stepSpan(s1, 0.25, 0.85)}>
              <rect
                x={isCubic ? 20 : 38}
                y={row2Y - 32}
                width={isCubic ? 144 : 196}
                height={68}
                rx={10}
                className="cs-pill-bg-accent"
              />
              <text x={pointers.sumFormula.x} y={row2Y - 8} textAnchor="middle" className="cs-label-soft">
                {isCubic ? 'α + β + γ' : 'α + β'}
              </text>
              <text x={pointers.sumFormula.x} y={row2Y + 18} textAnchor="middle" className="cs-label-accent">
                = −b/a {reveal ? `= ${fmtSigned(sumVal)}` : '= ?'}
              </text>
              <ProgressiveUnderline
                x1={pointers.sumFormula.x - 54}
                x2={pointers.sumFormula.x + 54}
                y={row2Y + 26}
                progress={stepSpan(s1, 0.55, 0.98)}
                tone="accent"
              />
            </g>
          </SelectableTarget>
        </g>
      )}

      {/* Stage 2: Product (and cubic triple product) */}
      {isStageVisible(stage, 2) && (
        <g data-retained-stage="2">
          <ProgressiveConnector
            d={`M 294 ${row1Y + 18} Q 318 ${row2Y - 46} ${pointers.productFormula.x} ${row2Y - 34}`}
            progress={stepSpan(s2, 0.05, 0.45)}
            tone="teal"
          />
          <SelectableTarget
            id="productFormula"
            ariaLabel={
              reveal
                ? `${isCubic ? 'Pairwise sum' : 'Product of zeros'} equals c over a, which is ${fmtSigned(prodOrPairVal)}`
                : `${isCubic ? 'Pairwise sum' : 'Product of zeros'} equals c over a`
            }
            active={target === 'productFormula'}
            onPoint={onPoint}
            hitRect={{
              x: isCubic ? 170 : 246,
              y: row2Y - 36,
              width: isCubic ? 140 : 204,
              height: 76,
              rx: 10,
            }}
          >
            <g opacity={stepSpan(s2, 0.2, 0.72)}>
              <rect
                x={isCubic ? 172 : 250}
                y={row2Y - 32}
                width={isCubic ? 136 : 196}
                height={68}
                rx={10}
                className="cs-pill-bg-teal"
              />
              <text x={pointers.productFormula.x} y={row2Y - 8} textAnchor="middle" className="cs-label-soft">
                {isCubic ? 'αβ + βγ + γα' : 'αβ'}
              </text>
              <text x={pointers.productFormula.x} y={row2Y + 18} textAnchor="middle" className="cs-label-teal">
                = +c/a {reveal ? `= ${fmtSigned(prodOrPairVal)}` : '= ?'}
              </text>
              <ProgressiveUnderline
                x1={pointers.productFormula.x - 52}
                x2={pointers.productFormula.x + 52}
                y={row2Y + 26}
                progress={stepSpan(s2, 0.48, 0.88)}
                tone="teal"
              />
            </g>
          </SelectableTarget>

          {isCubic && (
            <SelectableTarget
              id="cubicTriple"
              ariaLabel={reveal ? `Product of three zeros equals negative d over a, which is ${fmtSigned(cubicProdVal)}` : 'Product of three zeros equals negative d over a'}
              active={target === 'cubicTriple'}
              onPoint={onPoint}
              hitRect={{x: 316, y: row2Y - 36, width: 146, height: 76, rx: 10}}
            >
              <g opacity={stepSpan(s2, 0.5, 0.96)}>
                <rect x={318} y={row2Y - 32} width={142} height={68} rx={10} className="cs-pill-bg-accent"/>
                <text x={389} y={row2Y - 8} textAnchor="middle" className="cs-label-soft">αβγ</text>
                <text x={389} y={row2Y + 18} textAnchor="middle" className="cs-label-accent">
                  = −d/a {reveal ? `= ${fmtSigned(cubicProdVal)}` : '= ?'}
                </text>
                <ProgressiveUnderline x1={336} x2={442} y={row2Y + 26} progress={stepSpan(s2, 0.7, 1)} tone="accent"/>
              </g>
            </SelectableTarget>
          )}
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
