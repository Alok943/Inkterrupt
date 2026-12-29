import {
  BOARD_H,
  BOARD_W,
  BoardFrame,
  CancellationStroke,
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

export type LikeTermSpec = {
  id: string
  coef: number
  power: number
  label: string
}

export type LikeTermsBoardProps = BoardPlaybackProps & {
  fnName?: string
  terms?: LikeTermSpec[]
}

const DEFAULT_TERMS: LikeTermSpec[] = [
  {id: 'term-0', coef: 3, power: 2, label: '3x²'},
  {id: 'term-1', coef: 2, power: 1, label: '+ 2x'},
  {id: 'term-2', coef: -1, power: 2, label: '− x²'},
  {id: 'term-3', coef: 5, power: 0, label: '+ 5'},
]

function powerText(power: number): string {
  if (power === 0) return ''
  if (power === 1) return 'x'
  if (power === 2) return 'x²'
  if (power === 3) return 'x³'
  return `x^${power}`
}

export function LikeTermsBoard({
  fnName = 'p(x)',
  terms = DEFAULT_TERMS,
  stage,
  progress,
  reveal,
  target,
  selected,
  paused,
  onPoint,
}: LikeTermsBoardProps) {
  const s0 = stageProgress(stage, 0, progress)
  const s1 = stageProgress(stage, 1, progress)
  const s2 = stageProgress(stage, 2, progress)

  // Find the highest-power group that has 2+ like terms to combine/cancel.
  const powerMap = new Map<number, number[]>()
  terms.forEach((t, idx) => {
    const arr = powerMap.get(t.power) ?? []
    arr.push(idx)
    powerMap.set(t.power, arr)
  })
  let pairIndices: number[] = []
  let pairPower = -1
  for (const [pw, idxs] of powerMap.entries()) {
    if (idxs.length >= 2 && pw > pairPower) {
      pairPower = pw
      pairIndices = idxs.slice(0, 2)
    }
  }

  // Compute simplified terms after combining like powers.
  const combinedMap = new Map<number, number>()
  for (const t of terms) {
    combinedMap.set(t.power, (combinedMap.get(t.power) ?? 0) + t.coef)
  }
  const simplifiedList = Array.from(combinedMap.entries())
    .sort((a, b) => b[0] - a[0])
    .filter(([, c]) => Math.abs(c) > 1e-9)

  const pairSum = pairPower >= 0 ? (combinedMap.get(pairPower) ?? 0) : 0
  const cancelsToZero = pairIndices.length === 2 && Math.abs(pairSum) < 1e-9

  const simplifiedText = simplifiedList.length
    ? simplifiedList
        .map(([pw, c], idx) => {
          const abs = Math.abs(c)
          const sign = c < 0 ? (idx === 0 ? '−' : ' − ') : idx === 0 ? '' : ' + '
          const v = powerText(pw)
          const num = v && abs === 1 ? '' : fmtSigned(abs)
          return `${sign}${num}${v}`
        })
        .join('')
    : '0'

  // Layout coordinates for up to 4 terms cleanly inside 480x320.
  const startX = 112
  const slotW = Math.min(86, Math.floor(336 / Math.max(1, terms.length)))
  const row0Y = 92
  const row1Y = 178
  const row2Y = 258

  const termPositions = terms.map((t, idx) => ({
    ...t,
    x: startX + idx * slotW + slotW / 2,
    y: row0Y,
    w: slotW - 10,
  }))

  const pA = pairIndices.length >= 1 ? termPositions[pairIndices[0]] : null
  const pB = pairIndices.length >= 2 ? termPositions[pairIndices[1]] : null

  const writeProgress = stepSpan(s0, 0.0, 0.55)
  const highlightPair = stepSpan(s0, 0.45, 0.95)
  const cancelFirst = stepSpan(s1, 0.08, 0.52)
  const cancelSecond = stepSpan(s1, 0.46, 0.92)
  const combineArc = stepSpan(s1, 0.58, 1.0)
  const resultWrite = stepSpan(s2, 0.05, 0.58)
  const resultUnderline = stepSpan(s2, 0.52, 0.96)

  const pointers: Record<string, Point2D> = {
    originalExpr: {x: 240, y: row0Y},
    likePair: pA && pB ? {x: (pA.x + pB.x) / 2, y: row0Y - 26} : {x: 240, y: row0Y - 24},
    cancelStroke: pB ? {x: pB.x, y: row0Y} : {x: 240, y: row0Y},
    simplifiedExpr: {x: 246, y: row2Y},
  }
  termPositions.forEach(tp => {
    pointers[tp.id] = {x: tp.x, y: tp.y}
  })

  // Hybrid live pointer tracks the active pen/chalk stroke!
  let livePointer: {id: string; point: Point2D} | null = null
  if (stage === 0) {
    if (s0 < 0.55) {
      livePointer = {
        id: 'originalExpr',
        point: lerpPoint({x: 68, y: row0Y}, {x: startX + terms.length * slotW - 14, y: row0Y}, writeProgress),
      }
    } else if (pA && pB) {
      livePointer = {
        id: 'likePair',
        point: lerpPoint({x: pA.x, y: row0Y - 22}, {x: pB.x, y: row0Y - 22}, highlightPair),
      }
    }
  } else if (stage === 1 && pA && pB) {
    if (s1 < 0.52) {
      livePointer = {
        id: 'cancelStroke',
        point: lerpPoint(
          {x: pA.x - pA.w / 2 + 4, y: row0Y + 14},
          {x: pA.x + pA.w / 2 - 4, y: cancelsToZero?row0Y - 16:row0Y + 14},
          cancelFirst,
        ),
      }
    } else {
      livePointer = {
        id: 'cancelStroke',
        point: lerpPoint(
          {x: pB.x - pB.w / 2 + 4, y: row0Y + 14},
          {x: pB.x + pB.w / 2 - 4, y: cancelsToZero?row0Y - 16:row0Y + 14},
          cancelSecond,
        ),
      }
    }
  } else if (stage === 2) {
    livePointer = {
      id: 'simplifiedExpr',
      point: lerpPoint({x: 118, y: row2Y + 14}, {x: 366, y: row2Y + 14}, resultUnderline || resultWrite),
    }
  }

  return (
    <BoardFrame
      kind="like-terms"
      ariaLabel="Combining like terms with cancellation strokes"
      stage={stage}
      progress={progress}
      reveal={reveal}
      paused={paused}
      width={BOARD_W}
      height={stage===0?144:stage===1?224:BOARD_H}
    >
      {/* Header badge */}
      <text x={24} y={32} className="cs-board-kicker">{stage===0?'SPOT THE MATCHING POWERS':'COMBINE LIKE TERMS'}</text>
      <line x1={24} y1={42} x2={456} y2={42} className="cs-board-rule"/>

      {/* Row 0: Original expression (always retained) */}
      <SelectableTarget
        id="originalExpr"
        ariaLabel={`Original expression ${fnName}`}
        active={target === 'originalExpr'}
        onPoint={onPoint}
        hitRect={{x: 24, y: row0Y - 28, width: 432, height: 54}}
      >
        <text x={32} y={row0Y + 6} className="cs-math-eq" opacity={Math.max(0.2, writeProgress)}>
          {fnName} =
        </text>
      </SelectableTarget>

      {termPositions.map((tp, idx) => {
        const termVis = stepSpan(writeProgress, idx / terms.length, (idx + 0.85) / terms.length)
        const isPair = pairIndices.includes(idx)
        return (
          <SelectableTarget
            key={tp.id}
            id={tp.id}
            ariaLabel={`Term ${idx + 1}: ${tp.label}`}
            active={target === tp.id}
            onPoint={onPoint}
            hitRect={{x: tp.x - tp.w / 2 - 4, y: row0Y - 24, width: tp.w + 8, height: 48}}
          >
            {isPair && (
              <ProgressiveHighlight
                x={tp.x - tp.w / 2}
                y={row0Y - 20}
                width={tp.w}
                height={36}
                progress={highlightPair}
                tone={cancelsToZero ? 'accent' : 'gold'}
              />
            )}
            <text
              x={tp.x}
              y={row0Y + 6}
              textAnchor="middle"
              className={`cs-math-term ${isPair ? 'cs-math-emphasis' : ''}`}
              opacity={stage === undefined ? 1 : termVis}
            >
              {tp.label}
            </text>
          </SelectableTarget>
        )
      })}

      {/* Connecting arc above like terms */}
      {pA && pB && highlightPair > 0.05 && (
        <SelectableTarget
          id="likePair"
          ariaLabel="Matching like terms with the same exponent"
          active={target === 'likePair'}
          onPoint={onPoint}
          hitRect={{x: Math.min(pA.x, pB.x) - 10, y: row0Y - 46, width: Math.abs(pB.x - pA.x) + 20, height: 38}}
        >
          <ProgressiveConnector
            d={`M ${pA.x.toFixed(1)} ${(row0Y - 22).toFixed(1)} Q ${((pA.x + pB.x) / 2).toFixed(1)} ${(row0Y - 46).toFixed(1)} ${pB.x.toFixed(1)} ${(row0Y - 22).toFixed(1)}`}
            progress={highlightPair}
            tone={cancelsToZero ? 'accent' : 'gold'}
          />
          <text
            x={(pA.x + pB.x) / 2}
            y={row0Y - 38}
            textAnchor="middle"
            className="cs-label-soft"
            opacity={highlightPair}
          >
            same power ({powerText(pairPower) || 'const'})
          </text>
        </SelectableTarget>
      )}

      {/* Stage 1: Cancellation strokes & intermediate combination line (retained in stage 2) */}
      {isStageVisible(stage, 1) && pA && pB && (
        <g data-retained-stage="1">
          <SelectableTarget
            id="cancelStroke"
            ariaLabel={cancelsToZero ? 'Cancellation strokes eliminating opposite terms' : 'Cancellation strokes combining like terms'}
            active={target === 'cancelStroke'}
            onPoint={onPoint}
            hitRect={{x: 84, y: row1Y - 22, width: 312, height: 40}}
          >
            <CancellationStroke
              x1={pA.x - pA.w / 2 + 4}
              y1={row0Y + 14}
              x2={pA.x + pA.w / 2 - 4}
              y2={cancelsToZero?row0Y - 16:row0Y + 14}
              progress={cancelFirst}
              tone={cancelsToZero ? 'accent' : 'gold'}
            />
            <CancellationStroke
              x1={pB.x - pB.w / 2 + 4}
              y1={row0Y + 14}
              x2={pB.x + pB.w / 2 - 4}
              y2={cancelsToZero?row0Y - 16:row0Y + 14}
              progress={cancelSecond}
              tone={cancelsToZero ? 'accent' : 'gold'}
            />
          </SelectableTarget>

          {/* Retained working card showing the combination */}
          <ProgressiveConnector
            d={`M ${((pA.x + pB.x) / 2).toFixed(1)} ${(row0Y + 20).toFixed(1)} L ${((pA.x + pB.x) / 2).toFixed(1)} ${(row1Y - 24).toFixed(1)}`}
            progress={combineArc}
            tone={cancelsToZero ? 'accent' : 'teal'}
          />
          <g opacity={combineArc}>
            <rect
              x={84}
              y={row1Y - 22}
              width={312}
              height={40}
              rx={10}
              className={cancelsToZero ? 'cs-pill-bg-accent' : 'cs-pill-bg-teal'}
            />
            <text x={240} y={row1Y + 4} textAnchor="middle" className="cs-math-sub">
              {pA.label} {pB.label.startsWith('+') || pB.label.startsWith('−') ? pB.label : `+ ${pB.label}`} ={' '}
              {reveal
                ? cancelsToZero
                  ? '0 (cancelled!)'
                  : `${fmtSigned(pairSum)}${powerText(pairPower)}`
                : '?'}
            </text>
          </g>
        </g>
      )}

      {/* Stage 2: Final simplified polynomial with progressive underline */}
      {isStageVisible(stage, 2) && (
        <SelectableTarget
          id="simplifiedExpr"
          ariaLabel={reveal ? `Simplified polynomial ${fnName} equals ${simplifiedText}` : 'Simplified polynomial result'}
          active={target === 'simplifiedExpr'}
          onPoint={onPoint}
          hitRect={{x: 42, y: row2Y - 28, width: 396, height: 54}}
        >
          <rect
            x={48}
            y={row2Y - 24}
            width={384}
            height={46}
            rx={11}
            className="cs-result-box"
            opacity={resultWrite}
          />
          <text x={240} y={row2Y + 5} textAnchor="middle" className="cs-math-result" opacity={resultWrite}>
            {fnName} = {reveal ? simplifiedText : '?'}
          </text>
          <ProgressiveUnderline x1={116} x2={364} y={row2Y + 15} progress={resultUnderline} tone="teal"/>
        </SelectableTarget>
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
