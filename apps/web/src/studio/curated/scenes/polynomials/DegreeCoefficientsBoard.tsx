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

export type DegreeCoefficientsBoardProps = BoardPlaybackProps & {
  a?: number
  b?: number
  c?: number
  /** Optional cubic coefficient d (if present, renders ax³ + bx² + cx + d). */
  d?: number
  fnName?: string
}

export function DegreeCoefficientsBoard({
  a = 2,
  b = 2,
  c = 5,
  d,
  fnName = 'p(x)',
  stage,
  progress,
  reveal,
  target,
  selected,
  paused,
  onPoint,
}: DegreeCoefficientsBoardProps) {
  const isCubic = d !== undefined
  const s0 = stageProgress(stage, 0, progress)
  const s1 = stageProgress(stage, 1, progress)
  const s2 = stageProgress(stage, 2, progress)

  const terms = isCubic
    ? [
        {key: 'coeffA', sym: 'a', val: a, deg: 3, text: `${fmtSigned(a)}x³`, x: 146},
        {key: 'coeffB', sym: 'b', val: b, deg: 2, text: `${b >= 0 ? '+ ' : '− '}${Math.abs(b)}x²`, x: 230},
        {key: 'coeffC', sym: 'c', val: c, deg: 1, text: `${c >= 0 ? '+ ' : '− '}${Math.abs(c)}x`, x: 314},
        {key: 'coeffD', sym: 'd', val: d, deg: 0, text: `${d >= 0 ? '+ ' : '− '}${Math.abs(d)}`, x: 392},
      ]
    : [
        {key: 'coeffA', sym: 'a', val: a, deg: 2, text: `${fmtSigned(a)}x²`, x: 174},
        {key: 'coeffB', sym: 'b', val: b, deg: 1, text: `${b >= 0 ? '+ ' : '− '}${Math.abs(b)}x`, x: 274},
        {key: 'coeffC', sym: 'c', val: c, deg: 0, text: `${c >= 0 ? '+ ' : '− '}${Math.abs(c)}`, x: 368},
      ]

  const leading = terms.find(t => Math.abs(t.val) > 1e-9) ?? terms[terms.length - 1]
  const degree = leading.deg

  const exprY = 98
  const degY = 178
  const coeffY = 258

  const scanT = stepSpan(s0, 0.05, 0.92)
  const leadHl = stepSpan(s1, 0.05, 0.55)
  const leadUl = stepSpan(s1, 0.45, 0.95)
  const coeffDrop = stepSpan(s2, 0.05, 0.92)

  const pointers: Record<string, Point2D> = {
    polyExpr: {x: 240, y: exprY},
    leadingTerm: {x: leading.x, y: exprY - 4},
    degreeBadge: {x: 240, y: degY},
  }
  terms.forEach(t => {
    pointers[t.key] = {x: t.x, y: coeffY}
  })

  let livePointer: {id: string; point: Point2D} | null = null
  if (stage === 0) {
    livePointer = {
      id: 'polyExpr',
      point: lerpPoint({x: terms[0].x - 20, y: exprY}, {x: terms[terms.length - 1].x + 20, y: exprY}, scanT),
    }
  } else if (stage === 1) {
    livePointer = {
      id: s1 < 0.55 ? 'leadingTerm' : 'degreeBadge',
      point: lerpPoint({x: leading.x + 14, y: exprY - 12}, {x: 240, y: degY}, s1),
    }
  } else if (stage === 2) {
    const idx = Math.min(terms.length - 1, Math.floor(coeffDrop * terms.length))
    livePointer = {
      id: terms[idx].key,
      point: {x: terms[idx].x, y: coeffY},
    }
  }

  return (
    <BoardFrame
      kind="degree-coefficients"
      ariaLabel="Identifying polynomial degree and coefficients"
      stage={stage}
      progress={progress}
      reveal={reveal}
      paused={paused}
      width={BOARD_W}
      height={BOARD_H}
    >
      <text x={24} y={32} className="cs-board-kicker">DEGREE &amp; COEFFICIENTS</text>
      <line x1={24} y1={42} x2={456} y2={42} className="cs-board-rule"/>

      {/* Row 0: Simplified polynomial */}
      <SelectableTarget
        id="polyExpr"
        ariaLabel={`Simplified polynomial ${fnName}`}
        active={target === 'polyExpr'}
        onPoint={onPoint}
        hitRect={{x: 24, y: exprY - 28, width: 432, height: 54}}
      >
        <text x={42} y={exprY + 7} className="cs-math-eq" opacity={Math.max(0.25, scanT)}>
          {fnName} =
        </text>
        {terms.map((t, idx) => {
          const tVis = stepSpan(scanT, idx / terms.length, (idx + 0.8) / terms.length)
          return (
            <text
              key={t.key}
              x={t.x}
              y={exprY + 7}
              textAnchor="middle"
              className="cs-math-term"
              opacity={stage === undefined ? 1 : tVis}
            >
              {t.text}
            </text>
          )
        })}
      </SelectableTarget>

      {/* Stage 1: Leading term highlight + degree badge */}
      {isStageVisible(stage, 1) && (
        <g data-retained-stage="1">
          <SelectableTarget
            id="leadingTerm"
            ariaLabel={reveal ? `Leading term with highest exponent ${degree}` : 'Leading term with highest exponent'}
            active={target === 'leadingTerm'}
            onPoint={onPoint}
            hitRect={{x: leading.x - 42, y: exprY - 26, width: 84, height: 48}}
          >
            <ProgressiveHighlight
              x={leading.x - 36}
              y={exprY - 20}
              width={72}
              height={36}
              progress={leadHl}
              tone="gold"
            />
            <ProgressiveUnderline
              x1={leading.x - 32}
              x2={leading.x + 32}
              y={exprY + 18}
              progress={leadUl}
              tone="accent"
            />
          </SelectableTarget>

          <SelectableTarget
            id="degreeBadge"
            ariaLabel={reveal ? `Polynomial degree is ${degree}` : 'Polynomial degree'}
            active={target === 'degreeBadge'}
            onPoint={onPoint}
            hitRect={{x: 112, y: degY - 22, width: 256, height: 44}}
          >
            <ProgressiveConnector
              d={`M ${leading.x} ${exprY + 20} Q ${leading.x} ${degY - 26} 240 ${degY - 22}`}
              progress={leadUl}
              tone="accent"
            />
            <g opacity={leadUl}>
              <rect x={118} y={degY - 20} width={244} height={38} rx={10} className="cs-pill-bg-accent"/>
              <text x={240} y={degY + 5} textAnchor="middle" className="cs-label-accent">
                Highest exponent → Degree = {reveal ? degree : '?'}
              </text>
            </g>
          </SelectableTarget>
        </g>
      )}

      {/* Stage 2: Coefficient cards (a, b, c[, d]) */}
      {isStageVisible(stage, 2) && (
        <g data-retained-stage="2">
          {terms.map((t, idx) => {
            const cardT = stepSpan(coeffDrop, idx / terms.length, (idx + 0.85) / terms.length)
            const cardW = isCubic ? 76 : 88
            return (
              <SelectableTarget
                key={t.key}
                id={t.key}
                ariaLabel={reveal ? `Coefficient ${t.sym} equals ${fmtSigned(t.val)}` : `Coefficient ${t.sym}`}
                active={target === t.key}
                onPoint={onPoint}
                hitRect={{x: t.x - cardW / 2 - 2, y: coeffY - 24, width: cardW + 4, height: 48}}
              >
                <ProgressiveConnector
                  d={`M ${t.x} ${exprY + 20} L ${t.x} ${coeffY - 24}`}
                  progress={cardT}
                  tone="teal"
                  dashed
                />
                <g opacity={cardT}>
                  <rect
                    x={t.x - cardW / 2}
                    y={coeffY - 22}
                    width={cardW}
                    height={42}
                    rx={10}
                    className="cs-pill-bg-teal"
                  />
                  <text x={t.x} y={coeffY + 5} textAnchor="middle" className="cs-label-teal">
                    {t.sym} = {reveal ? fmtSigned(t.val) : '?'}
                  </text>
                </g>
              </SelectableTarget>
            )
          })}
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
