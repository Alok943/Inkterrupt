import {
  BOARD_H,
  BOARD_W,
  BoardFrame,
  HybridPointer,
  ProgressiveUnderline,
  SelectableTarget,
  fmtSigned,
  isStageVisible,
  lerpPoint,
  stageProgress,
  stepSpan,
  type BoardPlaybackProps,
} from './BoardPrimitives'
import {POLY_PAD_B, POLY_PAD_L, POLY_PAD_R, POLY_PAD_T, formatNum} from '../geometry'
import type {Point2D} from '../types'

export type LinearGraphBoardProps = BoardPlaybackProps & {
  /** Slope m in y = mx + c (must be non-zero). */
  m?: number
  /** Intercept c in y = mx + c. */
  c?: number
  xMin?: number
  xMax?: number
}

export function LinearGraphBoard({
  m = 2,
  c = -6,
  xMin = -1,
  xMax = 5,
  stage,
  progress,
  reveal,
  target,
  selected,
  paused,
  onPoint,
}: LinearGraphBoardProps) {
  const supported =
    Number.isFinite(m) &&
    Number.isFinite(c) &&
    Number.isFinite(xMin) &&
    Number.isFinite(xMax) &&
    xMax > xMin &&
    Math.abs(m) > 1e-9

  const s0 = stageProgress(stage, 0, progress)
  const s1 = stageProgress(stage, 1, progress)
  const s2 = stageProgress(stage, 2, progress)

  const padT = POLY_PAD_T + 22
  const innerW = BOARD_W - POLY_PAD_L - POLY_PAD_R
  const innerH = BOARD_H - padT - POLY_PAD_B
  const plotRight = BOARD_W - POLY_PAD_R
  const plotBottom = BOARD_H - POLY_PAD_B

  const y1 = m * xMin + c
  const y2 = m * xMax + c
  const rawMinY = Math.min(0, y1, y2, c)
  const rawMaxY = Math.max(0, y1, y2, c)
  const spanY = Math.max(4, rawMaxY - rawMinY)
  const yMin = rawMinY - spanY * 0.16
  const yMax = rawMaxY + spanY * 0.16

  const mapX = (x: number) => POLY_PAD_L + ((x - xMin) / (xMax - xMin)) * innerW
  const mapY = (y: number) => padT + ((yMax - y) / (yMax - yMin)) * innerH

  const xAxisY = yMin <= 0 && 0 <= yMax ? mapY(0) : null
  const yAxisX = xMin <= 0 && 0 <= xMax ? mapX(0) : null

  const rootX = supported ? -c / m : 0
  const hasRootInView = supported && rootX >= xMin - 1e-9 && rootX <= xMax + 1e-9
  const hasYIntInView = supported && xMin <= 0 && 0 <= xMax

  const lineStart: Point2D = {x: mapX(xMin), y: mapY(y1)}
  const lineEnd: Point2D = {x: mapX(xMax), y: mapY(y2)}
  const yIntPt: Point2D = {x: mapX(0), y: mapY(c)}
  const rootPt: Point2D = {x: mapX(rootX), y: mapY(0)}

  const axesT = stepSpan(s0, 0.0, 0.6)
  const interceptT = stepSpan(s0, 0.55, 1.0)
  const lineTrace = stepSpan(s1, 0.08, 0.94)
  const currentLineEnd = lerpPoint(lineStart, lineEnd, stage === 1 ? lineTrace : 1)
  const xScan = stepSpan(s2, 0.05, 0.55)
  const rootMark = stepSpan(s2, 0.45, 0.95)

  const eqLabel = `y = ${m === 1 ? '' : m === -1 ? '−' : fmtSigned(m)}x${c === 0 ? '' : c > 0 ? ` + ${fmtSigned(c)}` : ` − ${fmtSigned(Math.abs(c))}`}`

  const pointers: Record<string, Point2D> = {
    eqStrip: {x: 138, y: 24},
    line: lerpPoint(lineStart, lineEnd, 0.65),
  }
  if (xAxisY !== null) pointers.xAxis = {x: plotRight - 42, y: xAxisY}
  if (yAxisX !== null) pointers.yAxis = {x: yAxisX, y: padT + 26}
  if (hasYIntInView) pointers.yIntercept = yIntPt
  if (hasRootInView) pointers.xZero = rootPt

  let livePointer: {id: string; point: Point2D} | null = null
  if (supported) {
    if (stage === 0) {
      livePointer = hasYIntInView && s0 > 0.55
        ? {id: 'yIntercept', point: yIntPt}
        : xAxisY !== null
          ? {id: 'xAxis', point: lerpPoint({x: POLY_PAD_L, y: xAxisY}, {x: plotRight, y: xAxisY}, axesT)}
          : null
    } else if (stage === 1) {
      livePointer = {id: 'line', point: currentLineEnd}
    } else if (stage === 2 && hasRootInView) {
      livePointer = s2 < 0.48 && xAxisY !== null
        ? {id: 'xAxis', point: lerpPoint({x: POLY_PAD_L, y: xAxisY}, rootPt, xScan)}
        : {id: 'xZero', point: rootPt}
    }
  }

  const xTicks: number[] = []
  for (let v = Math.ceil(xMin); v <= Math.floor(xMax); v++) xTicks.push(v)
  const yStep = spanY > 12 ? 4 : 2
  const yTicks: number[] = []
  for (let v = Math.ceil(yMin / yStep) * yStep; v <= yMax; v += yStep) yTicks.push(v)

  return (
    <BoardFrame
      kind="linear-graph"
      ariaLabel="Linear polynomial graph construction"
      stage={stage}
      progress={progress}
      reveal={reveal}
      paused={paused}
      supported={supported}
      width={BOARD_W}
      height={BOARD_H}
    >
      {!supported ? (
        <text x={BOARD_W / 2} y={BOARD_H / 2} textAnchor="middle" className="cs-empty-text" data-unsupported-note="true">
          Unsupported linear parameters
        </text>
      ) : (
        <>
          {/* Retained equation strip */}
          <SelectableTarget
            id="eqStrip"
            ariaLabel={`Linear equation ${eqLabel}`}
            active={target === 'eqStrip'}
            onPoint={onPoint}
            hitRect={{x: 20, y: 6, width: 440, height: 36}}
          >
            <text x={26} y={28} className="cs-board-kicker">{eqLabel}</text>
            {isStageVisible(stage, 2) && (
              <g opacity={rootMark}>
                <text x={454} y={28} textAnchor="end" className="cs-label-accent">
                  y = 0 → x = {reveal ? formatNum(rootX) : '?'}
                </text>
                <ProgressiveUnderline x1={336} x2={454} y={34} progress={rootMark} tone="accent"/>
              </g>
            )}
          </SelectableTarget>

          {/* Grid and ticks */}
          <g aria-hidden="true" opacity={Math.max(0.35, axesT)}>
            {xTicks.map(v => (
              <g key={`lxt-${v}`}>
                <line x1={mapX(v)} y1={padT} x2={mapX(v)} y2={plotBottom} className="cs-grid-line"/>
                <text x={mapX(v)} y={BOARD_H - 10} textAnchor="middle" className="cs-tick">{formatNum(v)}</text>
              </g>
            ))}
            {yTicks.map(v => (
              <g key={`lyt-${v}`}>
                <line x1={POLY_PAD_L} y1={mapY(v)} x2={plotRight} y2={mapY(v)} className="cs-grid-line"/>
                <text x={POLY_PAD_L - 8} y={mapY(v) + 4} textAnchor="end" className="cs-tick">{formatNum(v)}</text>
              </g>
            ))}
          </g>

          {/* x-axis */}
          {xAxisY !== null && (
            <SelectableTarget
              id="xAxis"
              ariaLabel="Horizontal x-axis where y equals zero"
              active={target === 'xAxis'}
              onPoint={onPoint}
            >
              <line x1={POLY_PAD_L} y1={xAxisY} x2={plotRight} y2={xAxisY} strokeWidth={28} className="cs-hit"/>
              <line x1={POLY_PAD_L} y1={xAxisY} x2={plotRight} y2={xAxisY} strokeWidth={10} className="cs-hover-glow"/>
              <rect x={POLY_PAD_L - 2} y={xAxisY - 10} width={innerW + 4} height={20} rx={6} className="cs-focus-ring"/>
              <line
                x1={POLY_PAD_L}
                y1={xAxisY}
                x2={plotRight}
                y2={xAxisY}
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset={stage === 0 ? 1 - axesT : 0}
                className="cs-axis-line"
              />
              {target === 'xAxis' && (
                <line
                  x1={POLY_PAD_L}
                  y1={xAxisY}
                  x2={plotRight}
                  y2={xAxisY}
                  pathLength={1}
                  strokeDasharray="1"
                  strokeDashoffset={1 - (stage === 2 ? xScan : progress)}
                  className="cs-axis-active"
                />
              )}
              <text x={plotRight + 10} y={xAxisY + 5} textAnchor="middle" className="cs-axis-name">x</text>
            </SelectableTarget>
          )}

          {/* y-axis */}
          {yAxisX !== null && (
            <SelectableTarget
              id="yAxis"
              ariaLabel="Vertical y-axis"
              active={target === 'yAxis'}
              onPoint={onPoint}
            >
              <line x1={yAxisX} y1={padT} x2={yAxisX} y2={plotBottom} strokeWidth={28} className="cs-hit"/>
              <line x1={yAxisX} y1={padT} x2={yAxisX} y2={plotBottom} strokeWidth={10} className="cs-hover-glow"/>
              <rect x={yAxisX - 10} y={padT - 2} width={20} height={innerH + 4} rx={6} className="cs-focus-ring"/>
              <line
                x1={yAxisX}
                y1={plotBottom}
                x2={yAxisX}
                y2={padT}
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset={stage === 0 ? 1 - axesT : 0}
                className="cs-axis-line"
              />
              <text x={yAxisX} y={padT - 6} textAnchor="middle" className="cs-axis-name">y</text>
            </SelectableTarget>
          )}

          {/* Stage 1+: Progressive linear line trace (never revealed immediately at stage 0!) */}
          {isStageVisible(stage, 1) && (
            <SelectableTarget
              id="line"
              ariaLabel={`Straight line graph of ${eqLabel}`}
              active={target === 'line'}
              onPoint={onPoint}
            >
              <line x1={lineStart.x} y1={lineStart.y} x2={currentLineEnd.x} y2={currentLineEnd.y} strokeWidth={28} className="cs-hit"/>
              <line x1={lineStart.x} y1={lineStart.y} x2={currentLineEnd.x} y2={currentLineEnd.y} strokeWidth={12} className="cs-hover-glow"/>
              <line
                x1={lineStart.x}
                y1={lineStart.y}
                x2={currentLineEnd.x}
                y2={currentLineEnd.y}
                className="cs-curve-stroke"
                data-line-progress={(stage === 1 ? lineTrace : 1).toFixed(3)}
              />
            </SelectableTarget>
          )}

          {/* Stage 0+: y-intercept point */}
          {hasYIntInView && interceptT > 0.05 && (
            <SelectableTarget
              id="yIntercept"
              ariaLabel={reveal ? `y-intercept at (0, ${formatNum(c)})` : 'y-intercept on the y-axis'}
              active={target === 'yIntercept'}
              onPoint={onPoint}
            >
              <circle cx={yIntPt.x} cy={yIntPt.y} r={22} className="cs-hit"/>
              <circle cx={yIntPt.x} cy={yIntPt.y} r={14} className="cs-focus-ring"/>
              <circle cx={yIntPt.x} cy={yIntPt.y} r={6.5} className="cs-intercept-dot" opacity={interceptT}/>
              <g opacity={interceptT}>
                <rect x={yIntPt.x + 12} y={yIntPt.y - 12} width={reveal ? 62 : 26} height={22} rx={6} className="cs-pill-bg-teal"/>
                <text x={yIntPt.x + 12 + (reveal ? 31 : 13)} y={yIntPt.y + 4} textAnchor="middle" className="cs-label-teal">
                  {reveal ? `(0, ${formatNum(c)})` : '?'}
                </text>
              </g>
            </SelectableTarget>
          )}

          {/* Stage 2: Single x-axis zero */}
          {isStageVisible(stage, 2) && hasRootInView && rootMark > 0.05 && (
            <SelectableTarget
              id="xZero"
              ariaLabel={reveal ? `Unique zero on the x-axis at (${formatNum(rootX)}, 0)` : 'Unique zero on the x-axis'}
              active={target === 'xZero'}
              onPoint={onPoint}
            >
              <circle cx={rootPt.x} cy={rootPt.y} r={24} className="cs-hit"/>
              <circle cx={rootPt.x} cy={rootPt.y} r={14} className="cs-focus-ring"/>
              <circle cx={rootPt.x} cy={rootPt.y} r={7.5} className="cs-root-dot" opacity={rootMark}/>
              <g opacity={rootMark}>
                <rect x={rootPt.x - (reveal ? 32 : 14)} y={rootPt.y - 36} width={reveal ? 64 : 28} height={22} rx={6} className="cs-pill-bg-accent"/>
                <text x={rootPt.x} y={rootPt.y - 20} textAnchor="middle" className="cs-label-accent">
                  {reveal ? `(${formatNum(rootX)}, 0)` : '?'}
                </text>
              </g>
            </SelectableTarget>
          )}

          <HybridPointer
            target={target}
            selected={selected}
            pointers={pointers}
            livePointer={livePointer}
            progress={progress}
          />
        </>
      )}
    </BoardFrame>
  )
}
