import {
  BOARD_H,
  BOARD_W,
  BoardFrame,
  HybridPointer,
  ProgressiveUnderline,
  SelectableTarget,
  isStageVisible,
  lerpPoint,
  stageProgress,
  stepSpan,
  type BoardPlaybackProps,
} from './BoardPrimitives'
import {computePolynomialGeometry, formatNum} from '../geometry'
import type {Point2D} from '../types'

export type QuadraticZerosMode = 'two' | 'one' | 'none' | 'compare'

export type QuadraticZerosBoardProps = BoardPlaybackProps & {
  mode?: QuadraticZerosMode
  /** Optional custom params for single-mode ('two' | 'one' | 'none'). */
  params?: {a: number; b: number; c: number; xMin: number; xMax: number}
}

const PRESETS: Record<'two' | 'one' | 'none', {a: number; b: number; c: number; xMin: number; xMax: number; label: string; count: number}> = {
  two: {a: 1, b: 0, c: -4, xMin: -3, xMax: 3, label: 'x² − 4', count: 2},
  one: {a: 1, b: 0, c: 0, xMin: -3, xMax: 3, label: 'x²', count: 1},
  none: {a: 1, b: 0, c: 4, xMin: -3, xMax: 3, label: 'x² + 4', count: 0},
}

function buildMiniCurve(
  a: number,
  b: number,
  c: number,
  xMin: number,
  xMax: number,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  traceT: number,
) {
  const evalY = (x: number) => a * x * x + b * x + c
  const yMin = -5.5
  const yMax = 9.5
  const mapX = (x: number) => boxX + 12 + ((x - xMin) / (xMax - xMin)) * (boxW - 24)
  const mapY = (y: number) => boxY + 14 + ((yMax - y) / (yMax - yMin)) * (boxH - 28)

  const samples = 48
  const pts: Point2D[] = []
  for (let i = 0; i <= samples; i++) {
    const x = xMin + ((xMax - xMin) * i) / samples
    const y = Math.max(yMin, Math.min(yMax, evalY(x)))
    pts.push({x: mapX(x), y: mapY(y)})
  }
  const count = Math.max(1, Math.ceil(traceT * (pts.length - 1)))
  const vis = pts.slice(0, count + 1)
  const d = vis.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ')
  return {
    d,
    tip: vis[vis.length - 1],
    xAxisY: mapY(0),
    yAxisX: mapX(0),
    mapX,
    mapY,
  }
}

export function QuadraticZerosBoard({
  mode = 'compare',
  params,
  stage,
  progress,
  reveal,
  target,
  selected,
  paused,
  onPoint,
}: QuadraticZerosBoardProps) {
  if (mode === 'compare') {
    const s0 = stageProgress(stage, 0, progress)
    const s1 = stageProgress(stage, 1, progress)
    const s2 = stageProgress(stage, 2, progress)

    const cases: Array<{
      key: 'two' | 'one' | 'none'
      id: string
      title: string
      stageIdx: number
      s: number
      boxX: number
    }> = [
      {key: 'two', id: 'caseTwo', title: '2 real zeros', stageIdx: 0, s: s0, boxX: 16},
      {key: 'one', id: 'caseOne', title: '1 real zero', stageIdx: 1, s: s1, boxX: 168},
      {key: 'none', id: 'caseNone', title: '0 real zeros', stageIdx: 2, s: s2, boxX: 320},
    ]

    const boxY = 66
    const boxW = 144
    const boxH = 196

    const pointers: Record<string, Point2D> = {}
    let livePointer: {id: string; point: Point2D} | null = null

    const renderedCases = cases.map(item => {
      const cfg = PRESETS[item.key]
      const visible = isStageVisible(stage, item.stageIdx)
      const traceT = stepSpan(item.s, 0.06, 0.72)
      const markT = stepSpan(item.s, 0.65, 0.98)
      const mini = buildMiniCurve(cfg.a, cfg.b, cfg.c, cfg.xMin, cfg.xMax, item.boxX, boxY, boxW, boxH, traceT)
      pointers[item.id] = {x: item.boxX + boxW / 2, y: mini.xAxisY}

      if (stage === item.stageIdx && visible) {
        livePointer = {
          id: item.id,
          point: item.s < 0.72 ? mini.tip : {x: item.boxX + boxW / 2, y: mini.xAxisY},
        }
      }

      return {item, cfg, visible, traceT, markT, mini}
    })

    return (
      <BoardFrame
        kind="quadratic-zeros"
        ariaLabel="Quadratic graphs with two, one, and no real zeros"
        stage={stage}
        progress={progress}
        reveal={reveal}
        paused={paused}
        width={BOARD_W}
        height={BOARD_H}
      >
        <text x={20} y={30} className="cs-board-kicker">COUNT DISTINCT REAL ZEROS (x-AXIS CONTACTS)</text>
        <line x1={20} y1={42} x2={460} y2={42} className="cs-board-rule"/>

        {renderedCases.map(({item, cfg, visible, traceT, markT, mini}) => {
          if (!visible) {
            return (
              <rect
                key={item.id}
                x={item.boxX}
                y={boxY}
                width={boxW}
                height={boxH}
                rx={10}
                className="cs-slot-pending"
              />
            )
          }

          return (
            <SelectableTarget
              key={item.id}
              id={item.id}
              ariaLabel={reveal ? `${cfg.label}: ${item.title}` : `Quadratic case ${item.stageIdx + 1}: ${cfg.label}`}
              active={target === item.id}
              onPoint={onPoint}
              hitRect={{x: item.boxX, y: boxY, width: boxW, height: boxH + 40, rx: 10}}
            >
              <rect x={item.boxX} y={boxY} width={boxW} height={boxH} rx={10} className="cs-mini-panel"/>
              <text x={item.boxX + boxW / 2} y={boxY + 20} textAnchor="middle" className="cs-label">
                {cfg.label}
              </text>

              {/* Mini axes */}
              <line x1={item.boxX + 10} y1={mini.xAxisY} x2={item.boxX + boxW - 10} y2={mini.xAxisY} className="cs-axis-line"/>
              <line x1={mini.yAxisX} y1={boxY + 28} x2={mini.yAxisX} y2={boxY + boxH - 12} className="cs-axis-line"/>

              {/* Progressive curve */}
              <path d={mini.d} className="cs-curve-stroke" data-case-trace={traceT.toFixed(3)}/>

              {/* Case-specific x-axis contacts */}
              {item.key === 'two' && markT > 0.05 && (
                <g opacity={markT}>
                  <circle cx={mini.mapX(-2)} cy={mini.xAxisY} r={5.5} className="cs-root-dot"/>
                  <circle cx={mini.mapX(2)} cy={mini.xAxisY} r={5.5} className="cs-root-dot"/>
                </g>
              )}
              {item.key === 'one' && markT > 0.05 && (
                <g opacity={markT}>
                  <circle cx={mini.mapX(0)} cy={mini.xAxisY} r={10} className="cs-landmark-halo"/>
                  <circle cx={mini.mapX(0)} cy={mini.xAxisY} r={5.5} className="cs-root-dot"/>
                </g>
              )}
              {item.key === 'none' && markT > 0.05 && (
                <g opacity={markT}>
                  {/* Gap indicator between vertex (0, 4) and x-axis */}
                  <line
                    x1={mini.yAxisX}
                    y1={mini.mapY(4) + 5}
                    x2={mini.yAxisX}
                    y2={mini.xAxisY - 4}
                    className="cs-gap-line"
                  />
                  <circle cx={mini.yAxisX} cy={mini.mapY(4)} r={4.5} className="cs-intercept-dot"/>
                  <text x={item.boxX + boxW / 2} y={mini.xAxisY + 18} textAnchor="middle" className="cs-label-soft">
                    no contact
                  </text>
                </g>
              )}

              {/* Count badge below panel */}
              <g opacity={markT}>
                <rect
                  x={item.boxX + 10}
                  y={boxY + boxH + 10}
                  width={boxW - 20}
                  height={28}
                  rx={8}
                  className={item.key === 'none' ? 'cs-pill-bg' : 'cs-pill-bg-accent'}
                />
                <text
                  x={item.boxX + boxW / 2}
                  y={boxY + boxH + 29}
                  textAnchor="middle"
                  className={item.key === 'none' ? 'cs-label-soft' : 'cs-label-accent'}
                >
                  {reveal ? item.title : '? zeros'}
                </text>
              </g>
            </SelectableTarget>
          )
        })}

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

  // Single-mode detailed quadratic graph (two, one, or no real zeros)
  const cfg = params ?? PRESETS[mode]
  const geo = computePolynomialGeometry(cfg)
  const disc = cfg.b * cfg.b - 4 * cfg.a * cfg.c
  const realZeroCount = !geo.supported ? 0 : disc > 1e-9 ? 2 : Math.abs(disc) <= 1e-9 ? 1 : 0

  const s0 = stageProgress(stage, 0, progress)
  const s1 = stageProgress(stage, 1, progress)
  const s2 = stageProgress(stage, 2, progress)

  const traceT = stage === 0 ? stepSpan(s0, 0.08, 0.94) : 1
  const count = Math.ceil(traceT * Math.max(0, geo.trace.length - 1))
  const visibleTrace = geo.trace.slice(0, count + 1)
  const curvePath = stage === 0
    ? visibleTrace.map((pt, i) => `${i ? 'L' : 'M'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ')
    : geo.curvePath

  const vx = geo.supported ? -cfg.b / (2 * cfg.a) : 0
  const vy = geo.supported ? cfg.a * vx * vx + cfg.b * vx + cfg.c : 0
  const vertexPt: Point2D = {
    x: 48 + ((vx - geo.xMin) / Math.max(1e-6, geo.xMax - geo.xMin)) * (BOARD_W - 74),
    y: 26 + ((geo.yMax - vy) / Math.max(1e-6, geo.yMax - geo.yMin)) * (BOARD_H - 60),
  }

  const pointers: Record<string, Point2D> = {
    ...geo.pointers,
    vertex: vertexPt,
    zeroCount: {x: 386, y: 24},
  }
  if (realZeroCount === 1 && geo.leftRoot) {
    pointers.touchRoot = {x: geo.leftRoot.sx, y: geo.leftRoot.sy}
  }

  let livePointer: {id: string; point: Point2D} | null = null
  if (geo.supported) {
    if (stage === 0 && visibleTrace.length) {
      livePointer = {id: 'curve', point: visibleTrace[visibleTrace.length - 1]}
    } else if (stage === 1 && geo.xAxisY !== null) {
      livePointer = {id: 'xAxis', point: lerpPoint({x: 48, y: geo.xAxisY}, {x: BOARD_W - 26, y: geo.xAxisY}, s1)}
    } else if (stage === 2) {
      if (realZeroCount === 1 && geo.leftRoot) {
        livePointer = {id: 'touchRoot', point: {x: geo.leftRoot.sx, y: geo.leftRoot.sy}}
      } else if (realZeroCount === 2 && geo.leftRoot && geo.rightRoot) {
        livePointer = s2 < 0.5
          ? {id: 'leftRoot', point: {x: geo.leftRoot.sx, y: geo.leftRoot.sy}}
          : {id: 'rightRoot', point: {x: geo.rightRoot.sx, y: geo.rightRoot.sy}}
      } else if (geo.xAxisY !== null) {
        livePointer = {id: 'vertex', point: lerpPoint(vertexPt, {x: vertexPt.x, y: geo.xAxisY}, s2)}
      }
    }
  }

  return (
    <BoardFrame
      kind={`quadratic-zeros-${mode}`}
      ariaLabel={`Quadratic graph with ${mode} real zeros`}
      stage={stage}
      progress={progress}
      reveal={reveal}
      paused={paused}
      supported={geo.supported}
      width={BOARD_W}
      height={BOARD_H}
    >
      {!geo.supported ? (
        <text x={BOARD_W / 2} y={BOARD_H / 2} textAnchor="middle" className="cs-empty-text" data-unsupported-note="true">
          Unsupported quadratic parameters
        </text>
      ) : (
        <>
          {/* Grid */}
          <g aria-hidden="true">
            {geo.xTicks.map(t => (
              <g key={`qxt-${t.value}`}>
                <line x1={t.pos} y1={26} x2={t.pos} y2={BOARD_H - 34} className="cs-grid-line"/>
                <text x={t.pos} y={BOARD_H - 12} textAnchor="middle" className="cs-tick">{formatNum(t.value)}</text>
              </g>
            ))}
            {geo.yTicks.map(t => (
              <g key={`qyt-${t.value}`}>
                <line x1={48} y1={t.pos} x2={BOARD_W - 26} y2={t.pos} className="cs-grid-line"/>
                <text x={40} y={t.pos + 4} textAnchor="end" className="cs-tick">{formatNum(t.value)}</text>
              </g>
            ))}
          </g>

          {/* Axes */}
          {geo.xAxisY !== null && (
            <SelectableTarget id="xAxis" ariaLabel="Horizontal x-axis" active={target === 'xAxis'} onPoint={onPoint}>
              <line x1={48} y1={geo.xAxisY} x2={BOARD_W - 26} y2={geo.xAxisY} strokeWidth={28} className="cs-hit"/>
              <line x1={48} y1={geo.xAxisY} x2={BOARD_W - 26} y2={geo.xAxisY} className="cs-axis-line"/>
              {stage === 1 && (
                <line
                  x1={48}
                  y1={geo.xAxisY}
                  x2={BOARD_W - 26}
                  y2={geo.xAxisY}
                  pathLength={1}
                  strokeDasharray="1"
                  strokeDashoffset={1 - s1}
                  className="cs-axis-active"
                />
              )}
              <text x={BOARD_W - 15} y={geo.xAxisY + 5} textAnchor="middle" className="cs-axis-name">x</text>
            </SelectableTarget>
          )}
          {geo.yAxisX !== null && (
            <SelectableTarget id="yAxis" ariaLabel="Vertical y-axis" active={target === 'yAxis'} onPoint={onPoint}>
              <line x1={geo.yAxisX} y1={26} x2={geo.yAxisX} y2={BOARD_H - 34} strokeWidth={28} className="cs-hit"/>
              <line x1={geo.yAxisX} y1={26} x2={geo.yAxisX} y2={BOARD_H - 34} className="cs-axis-line"/>
              <text x={geo.yAxisX} y={17} textAnchor="middle" className="cs-axis-name">y</text>
            </SelectableTarget>
          )}

          {/* Curve */}
          <SelectableTarget id="curve" ariaLabel="Quadratic parabola curve" active={target === 'curve'} onPoint={onPoint}>
            <path d={curvePath} strokeWidth={28} className="cs-hit"/>
            <path d={curvePath} className="cs-curve-stroke" data-curve-trace={traceT.toFixed(3)}/>
          </SelectableTarget>

          {/* Stage 2 landmarks */}
          {isStageVisible(stage, 2) && realZeroCount === 2 && geo.leftRoot && (
            <SelectableTarget
              id="leftRoot"
              ariaLabel={reveal ? `Left zero at ${geo.leftRoot.coordText}` : 'Left zero on x-axis'}
              active={target === 'leftRoot'}
              onPoint={onPoint}
            >
              <circle cx={geo.leftRoot.sx} cy={geo.leftRoot.sy} r={22} className="cs-hit"/>
              <circle cx={geo.leftRoot.sx} cy={geo.leftRoot.sy} r={7} className="cs-root-dot"/>
              <rect x={geo.leftRoot.sx - 30} y={geo.leftRoot.sy - 36} width={60} height={22} rx={6} className="cs-pill-bg-accent"/>
              <text x={geo.leftRoot.sx} y={geo.leftRoot.sy - 20} textAnchor="middle" className="cs-label-accent">
                {reveal ? geo.leftRoot.coordText : '?'}
              </text>
            </SelectableTarget>
          )}
          {isStageVisible(stage, 2) && realZeroCount === 2 && geo.rightRoot && s2 >= 0.45 && (
            <SelectableTarget
              id="rightRoot"
              ariaLabel={reveal ? `Right zero at ${geo.rightRoot.coordText}` : 'Right zero on x-axis'}
              active={target === 'rightRoot'}
              onPoint={onPoint}
            >
              <circle cx={geo.rightRoot.sx} cy={geo.rightRoot.sy} r={22} className="cs-hit"/>
              <circle cx={geo.rightRoot.sx} cy={geo.rightRoot.sy} r={7} className="cs-root-dot"/>
              <rect x={geo.rightRoot.sx - 30} y={geo.rightRoot.sy - 36} width={60} height={22} rx={6} className="cs-pill-bg-accent"/>
              <text x={geo.rightRoot.sx} y={geo.rightRoot.sy - 20} textAnchor="middle" className="cs-label-accent">
                {reveal ? geo.rightRoot.coordText : '?'}
              </text>
            </SelectableTarget>
          )}
          {isStageVisible(stage, 2) && realZeroCount === 1 && geo.leftRoot && (
            <SelectableTarget
              id="touchRoot"
              ariaLabel={reveal ? `Single repeated zero touching x-axis at ${geo.leftRoot.coordText}` : 'Single zero touching x-axis'}
              active={target === 'touchRoot'}
              onPoint={onPoint}
            >
              <circle cx={geo.leftRoot.sx} cy={geo.leftRoot.sy} r={24} className="cs-hit"/>
              <circle cx={geo.leftRoot.sx} cy={geo.leftRoot.sy} r={14} className="cs-landmark-halo"/>
              <circle cx={geo.leftRoot.sx} cy={geo.leftRoot.sy} r={7} className="cs-root-dot"/>
              <rect x={geo.leftRoot.sx - 34} y={geo.leftRoot.sy - 38} width={68} height={22} rx={6} className="cs-pill-bg-accent"/>
              <text x={geo.leftRoot.sx} y={geo.leftRoot.sy - 22} textAnchor="middle" className="cs-label-accent">
                {reveal ? geo.leftRoot.coordText : 'touch?'}
              </text>
            </SelectableTarget>
          )}
          {isStageVisible(stage, 2) && realZeroCount === 0 && geo.xAxisY !== null && (
            <SelectableTarget
              id="vertex"
              ariaLabel={reveal ? 'Vertex stays clear of the x-axis, giving zero real zeros' : 'Vertex clear of the x-axis'}
              active={target === 'vertex'}
              onPoint={onPoint}
            >
              <circle cx={vertexPt.x} cy={vertexPt.y} r={22} className="cs-hit"/>
              <line x1={vertexPt.x} y1={vertexPt.y} x2={vertexPt.x} y2={geo.xAxisY} className="cs-gap-line"/>
              <circle cx={vertexPt.x} cy={vertexPt.y} r={6} className="cs-intercept-dot"/>
            </SelectableTarget>
          )}

          {/* Zero count badge */}
          {isStageVisible(stage, 2) && (
            <SelectableTarget
              id="zeroCount"
              ariaLabel={reveal ? `${realZeroCount} real zeros` : 'Count of real zeros'}
              active={target === 'zeroCount'}
              onPoint={onPoint}
              hitRect={{x: 318, y: 8, width: 146, height: 34}}
            >
              <rect x={324} y={10} width={136} height={28} rx={8} className="cs-pill-bg-teal"/>
              <text x={392} y={29} textAnchor="middle" className="cs-label-teal">
                {reveal ? `${realZeroCount} real ${realZeroCount === 1 ? 'zero' : 'zeros'}` : '? real zeros'}
              </text>
              <ProgressiveUnderline x1={334} x2={450} y={40} progress={s2} tone="teal"/>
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
