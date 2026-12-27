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

export type SubstitutionBoardProps = BoardPlaybackProps & {
  fnName?: string
  a?: number
  b?: number
  c?: number
  inputValue?: number
}

export function SubstitutionBoard({
  fnName = 'q',
  a = 1,
  b = 0,
  c = -4,
  inputValue = 2,
  stage,
  progress,
  reveal,
  target,
  selected,
  paused,
  onPoint,
}: SubstitutionBoardProps) {
  const s0 = stageProgress(stage, 0, progress)
  const s1 = stageProgress(stage, 1, progress)
  const s2 = stageProgress(stage, 2, progress)

  const valA = a * inputValue * inputValue
  const valB = b * inputValue
  const total = valA + valB + c
  const isZero = Math.abs(total) < 1e-9
  const xStr = fmtSigned(inputValue)
  const wrappedX = inputValue < 0 ? `(${xStr})` : xStr

  const aPrefix = a === 1 ? '' : a === -1 ? '−' : `${fmtSigned(a)}·`
  const bPart = b === 0 ? '' : b > 0 ? ` + ${b === 1 ? '' : b}x` : ` − ${Math.abs(b) === 1 ? '' : Math.abs(b)}x`
  const cPart = c === 0 ? '' : c > 0 ? ` + ${c}` : ` − ${Math.abs(c)}`

  const subB = b === 0 ? '' : b > 0 ? ` + ${b === 1 ? '' : `${b}·`}${wrappedX}` : ` − ${Math.abs(b) === 1 ? '' : `${Math.abs(b)}·`}${wrappedX}`
  const evalParts: string[] = [fmtSigned(valA)]
  if (b !== 0) evalParts.push(valB >= 0 ? `+ ${fmtSigned(valB)}` : `− ${fmtSigned(Math.abs(valB))}`)
  if (c !== 0) evalParts.push(c >= 0 ? `+ ${fmtSigned(c)}` : `− ${fmtSigned(Math.abs(c))}`)
  const evalExpr = evalParts.join(' ')

  const row0Y = 90
  const row1Y = 172
  const row2Y = 252

  const writeDef = stepSpan(s0, 0.0, 0.55)
  const hlVars = stepSpan(s0, 0.45, 0.96)
  const subArrow = stepSpan(s1, 0.05, 0.5)
  const subWrite = stepSpan(s1, 0.4, 0.95)
  const evalWrite = stepSpan(s2, 0.05, 0.58)
  const evalUl = stepSpan(s2, 0.54, 0.96)

  const pointers: Record<string, Point2D> = {
    polyDef: {x: 240, y: row0Y},
    varSlot: {x: 196, y: row0Y},
    subLine: {x: 240, y: row1Y},
    evalLine: {x: 240, y: row2Y},
    zeroVerdict: {x: 348, y: row2Y},
  }

  let livePointer: {id: string; point: Point2D} | null = null
  if (stage === 0) {
    livePointer = {
      id: s0 < 0.5 ? 'polyDef' : 'varSlot',
      point: lerpPoint({x: 92, y: row0Y}, {x: 222, y: row0Y}, s0),
    }
  } else if (stage === 1) {
    livePointer = {
      id: 'subLine',
      point: lerpPoint({x: 386, y: 58}, {x: 230, y: row1Y}, subWrite || subArrow),
    }
  } else if (stage === 2) {
    livePointer = {
      id: s2 < 0.6 ? 'evalLine' : 'zeroVerdict',
      point: lerpPoint({x: 112, y: row2Y + 14}, {x: 374, y: row2Y + 14}, evalUl || evalWrite),
    }
  }

  return (
    <BoardFrame
      kind="substitution"
      ariaLabel="Polynomial substitution with highlighted variables"
      stage={stage}
      progress={progress}
      reveal={reveal}
      paused={paused}
      width={BOARD_W}
      height={BOARD_H}
    >
      <text x={24} y={32} className="cs-board-kicker">SUBSTITUTE x = {xStr}</text>
      <rect x={352} y={14} width={104} height={24} rx={12} className="cs-pill-bg-accent"/>
      <text x={404} y={31} textAnchor="middle" className="cs-label-accent">x = {xStr}</text>
      <line x1={24} y1={44} x2={456} y2={44} className="cs-board-rule"/>

      {/* Stage 0: Polynomial definition with highlighted x slots */}
      <SelectableTarget
        id="polyDef"
        ariaLabel={`Polynomial ${fnName} of x`}
        active={target === 'polyDef'}
        onPoint={onPoint}
        hitRect={{x: 32, y: row0Y - 26, width: 416, height: 50}}
      >
        <text x={60} y={row0Y + 6} className="cs-math-eq" opacity={Math.max(0.25, writeDef)}>
          {fnName}(x) = {aPrefix}x²{bPart}{cPart}
        </text>
      </SelectableTarget>

      <SelectableTarget
        id="varSlot"
        ariaLabel="Highlighted variable x slots to replace"
        active={target === 'varSlot'}
        onPoint={onPoint}
        hitRect={{x: 78, y: row0Y - 22, width: 162, height: 42}}
      >
        <ProgressiveHighlight x={80} y={row0Y - 17} width={22} height={30} progress={hlVars} tone="gold" rx={6}/>
        <ProgressiveHighlight x={160} y={row0Y - 17} width={28} height={30} progress={hlVars} tone="gold" rx={6}/>
      </SelectableTarget>

      {/* Stage 1: Substitution step with highlighted input values */}
      {isStageVisible(stage, 1) && (
        <g data-retained-stage="1">
          <ProgressiveConnector
            d={`M 404 40 Q 404 128 242 ${row1Y - 26}`}
            progress={subArrow}
            tone="accent"
            dashed
          />
          <SelectableTarget
            id="subLine"
            ariaLabel={`Substitute x equals ${xStr} into ${fnName} of x`}
            active={target === 'subLine'}
            onPoint={onPoint}
            hitRect={{x: 32, y: row1Y - 26, width: 416, height: 52}}
          >
            <ProgressiveHighlight x={74} y={row1Y - 18} width={34} height={32} progress={subWrite} tone="accent" rx={6}/>
            <ProgressiveHighlight x={156} y={row1Y - 18} width={44} height={32} progress={subWrite} tone="accent" rx={6}/>
            <text x={60} y={row1Y + 6} className="cs-math-eq" opacity={subWrite}>
              {fnName}({xStr}) = {aPrefix}({xStr})²{subB}{cPart}
            </text>
          </SelectableTarget>
        </g>
      )}

      {/* Stage 2: Evaluation and zero verdict */}
      {isStageVisible(stage, 2) && (
        <g data-retained-stage="2">
          <SelectableTarget
            id="evalLine"
            ariaLabel={reveal ? `Evaluated result ${evalExpr} equals ${fmtSigned(total)}` : 'Evaluated result'}
            active={target === 'evalLine'}
            onPoint={onPoint}
            hitRect={{x: 32, y: row2Y - 28, width: 250, height: 54}}
          >
            <rect x={40} y={row2Y - 24} width={400} height={46} rx={11} className="cs-result-box" opacity={evalWrite}/>
            <text x={58} y={row2Y + 5} className="cs-math-result" opacity={evalWrite}>
              = {evalExpr} = {reveal ? fmtSigned(total) : '?'}
            </text>
            <ProgressiveUnderline
              x1={56}
              x2={262}
              y={row2Y + 15}
              progress={evalUl}
              tone={isZero ? 'teal' : 'accent'}
            />
          </SelectableTarget>

          <SelectableTarget
            id="zeroVerdict"
            ariaLabel={reveal ? (isZero ? 'This input is a zero' : 'Not a zero') : 'Zero check verdict'}
            active={target === 'zeroVerdict'}
            onPoint={onPoint}
            hitRect={{x: 292, y: row2Y - 22, width: 142, height: 42}}
          >
            <g opacity={evalUl}>
              <rect
                x={298}
                y={row2Y - 16}
                width={132}
                height={30}
                rx={8}
                className={isZero ? 'cs-pill-bg-teal' : 'cs-pill-bg-accent'}
              />
              <text
                x={364}
                y={row2Y + 4}
                textAnchor="middle"
                className={isZero ? 'cs-label-teal' : 'cs-label-accent'}
              >
                {reveal ? (isZero ? 'Zero ✓' : 'Not zero ✗') : '?'}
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
