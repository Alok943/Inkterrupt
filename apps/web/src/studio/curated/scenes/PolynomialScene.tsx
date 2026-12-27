import type {KeyboardEvent} from 'react'
import {
  POLY_H,
  POLY_PAD_B,
  POLY_PAD_L,
  POLY_PAD_R,
  POLY_PAD_T,
  POLY_W,
  clampProgress,
  crossingTarget,
  computePolynomialGeometry,
  formatNum,
} from './geometry'
import type {PolyLandmark} from './geometry'
import {TeacherPointer} from './TeacherPointer'

type PolynomialSceneProps = {
  params: Record<string, number>
  target: string | null
  stage?: number
  selected?: boolean
  progress: number
  reveal: boolean
  onPoint: (id: string) => void
}

function handleKey(e: KeyboardEvent<SVGGElement>, id: string, onPoint: (id: string) => void){
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    onPoint(id)
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v))
}

function landmarkAria(lm: PolyLandmark, reveal: boolean): string {
  if (lm.id === 'leftRoot') {
    return reveal ? `Left zero on the x-axis at ${lm.coordText}` : 'Left zero on the x-axis'
  }
  if (lm.id === 'rightRoot') {
    return reveal ? `Right zero on the x-axis at ${lm.coordText}` : 'Right zero on the x-axis'
  }
  return reveal ? `y-intercept on the y-axis at ${lm.coordText}` : 'y-intercept on the y-axis'
}

export function PolynomialScene({params, target, progress, reveal, onPoint, stage, selected}: PolynomialSceneProps){
  const p = clampProgress(progress)
  const geo = computePolynomialGeometry(params)
  const drawing=stage===0
  const trace=drawing?clamp((p-.14)/.82,0,1):1
  const count=Math.ceil(trace*Math.max(0,geo.trace.length-1))
  const visible=geo.trace.slice(0,count+1)
  const path=drawing?visible.map(({x,y},i)=> (i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)).join(' '):geo.curvePath
  const crossing=crossingTarget(stage,p)
  const left=stage===undefined||stage>2||!!crossing
  const right=stage===undefined||stage>2||crossing==='rightRoot'
  const root=crossing&&geo[crossing]
  let activePointer = target && geo.pointers[target] ? {id: target, point: geo.pointers[target]} : null

  if(!selected&&geo.supported){
    if(drawing&&visible.length)activePointer={id:'curve',point:visible[visible.length-1]}
    if(root)activePointer={id:root.id,point:{x:root.sx,y:root.sy}}
    if(stage===1&&geo.xAxisY!==null)activePointer={id:'xAxis',point:{x:POLY_PAD_L+(POLY_W-POLY_PAD_L-POLY_PAD_R)*p,y:geo.xAxisY}}
  }
  const plotRight = POLY_W - POLY_PAD_R
  const plotBottom = POLY_H - POLY_PAD_B

  const renderLandmark = (lm: PolyLandmark) => {
    const isRoot = lm.id !== 'intercept'
    const isActive = target === lm.id
    const badgeW = reveal ? 64 : 26
    const badgeH = 22

    let labelX = lm.sx
    let labelY = lm.sy - 24
    if (lm.id === 'leftRoot') {
      labelX = clamp(lm.sx - 22, POLY_PAD_L + badgeW / 2 + 2, plotRight - badgeW / 2 - 2)
      labelY = clamp(lm.sy - 30, POLY_PAD_T + 14, plotBottom - 16)
    } else if (lm.id === 'rightRoot') {
      labelX = clamp(lm.sx + 22, POLY_PAD_L + badgeW / 2 + 2, plotRight - badgeW / 2 - 2)
      labelY = clamp(lm.sy - 30, POLY_PAD_T + 14, plotBottom - 16)
    } else {
      labelX = clamp(lm.sx + badgeW / 2 + 22, POLY_PAD_L + badgeW / 2 + 2, plotRight - badgeW / 2 - 2)
      labelY = clamp(lm.sy + 2, POLY_PAD_T + 14, plotBottom - 14)
    }

    return (
      <g
        key={lm.id}
        role="button"
        tabIndex={0}
        className="cs-target"
        data-target={lm.id}
        data-active={isActive ? 'true' : 'false'}
        aria-label={landmarkAria(lm, reveal)}
        onClick={() => onPoint(lm.id)}
        onKeyDown={e => handleKey(e, lm.id, onPoint)}
      >
        <circle cx={lm.sx} cy={lm.sy} r={24} className="cs-hit"/>
        <circle cx={lm.sx} cy={lm.sy} r={14} strokeWidth={8} className="cs-hover-glow"/>
        <circle cx={lm.sx} cy={lm.sy} r={14} className="cs-focus-ring"/>
        {isActive && (
          <circle
            cx={lm.sx}
            cy={lm.sy}
            r={12}
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={1 - p}
            transform={`rotate(-90 ${lm.sx.toFixed(1)} ${lm.sy.toFixed(1)})`}
            className="cs-landmark-halo"
            pointerEvents="none"
          />
        )}
        <circle
          cx={lm.sx}
          cy={lm.sy}
          r={isActive ? 8 : 6.8}
          className={isRoot ? 'cs-root-dot' : 'cs-intercept-dot'}
        />
        <rect
          x={labelX - badgeW / 2}
          y={labelY - badgeH / 2}
          width={badgeW}
          height={badgeH}
          rx={6}
          className={isRoot ? 'cs-pill-bg-accent' : 'cs-pill-bg-teal'}
        />
        <text
          x={labelX}
          y={labelY + 5}
          textAnchor="middle"
          className={isRoot ? 'cs-label-accent' : 'cs-label-teal'}
        >
          {reveal ? lm.coordText : '?'}
        </text>
      </g>
    )
  }

  return (
    <div
      className="cs-root"
      data-scene-kind="polynomial"
      data-supported={geo.supported ? 'true' : 'false'}
      data-progress={p.toFixed(3)}
      data-reveal={reveal ? 'true' : 'false'}
    >
      <div className="cs-frame">
        <svg
          viewBox={`0 0 ${POLY_W} ${POLY_H}`}
          className="cs-svg"
          role="group"
          aria-label="Quadratic polynomial graph"
        >
          {!geo.supported ? (
            <text
              x={POLY_W / 2}
              y={POLY_H / 2}
              textAnchor="middle"
              className="cs-empty-text"
              data-unsupported-note="true"
            >
              Unsupported polynomial parameters
            </text>
          ) : (
            <>
              {/* Grid and scale ticks */}
              <g aria-hidden="true">
                {geo.xTicks.map(t => (
                  <g key={`xt-${t.value}`}>
                    <line x1={t.pos} y1={POLY_PAD_T} x2={t.pos} y2={plotBottom} className="cs-grid-line"/>
                    <text x={t.pos} y={POLY_H - 12} textAnchor="middle" className="cs-tick">
                      {formatNum(t.value)}
                    </text>
                  </g>
                ))}
                {geo.yTicks.map(t => (
                  <g key={`yt-${t.value}`}>
                    <line x1={POLY_PAD_L} y1={t.pos} x2={plotRight} y2={t.pos} className="cs-grid-line"/>
                    <text x={POLY_PAD_L - 8} y={t.pos + 4.5} textAnchor="end" className="cs-tick">
                      {formatNum(t.value)}
                    </text>
                  </g>
                ))}
              </g>

              {/* x-axis */}
              {geo.xAxisY !== null && (
                <g
                  role="button"
                  tabIndex={0}
                  className="cs-target"
                  data-target="xAxis"
                  data-active={target === 'xAxis' ? 'true' : 'false'}
                  aria-label="Horizontal x-axis"
                  onClick={() => onPoint('xAxis')}
                  onKeyDown={e => handleKey(e, 'xAxis', onPoint)}
                >
                  <line
                    x1={POLY_PAD_L}
                    y1={geo.xAxisY}
                    x2={plotRight}
                    y2={geo.xAxisY}
                    strokeWidth={30}
                    className="cs-hit"
                  />
                  <line
                    x1={POLY_PAD_L}
                    y1={geo.xAxisY}
                    x2={plotRight}
                    y2={geo.xAxisY}
                    strokeWidth={12}
                    className="cs-hover-glow"
                  />
                  <rect
                    x={POLY_PAD_L - 2}
                    y={geo.xAxisY - 10}
                    width={plotRight - POLY_PAD_L + 6}
                    height={20}
                    rx={6}
                    className="cs-focus-ring"
                  />
                  <line
                    x1={POLY_PAD_L}
                    y1={geo.xAxisY}
                    x2={plotRight}
                    y2={geo.xAxisY}
                    className="cs-axis-line"
                  />
                  {target === 'xAxis' && (
                    <line
                      x1={POLY_PAD_L}
                      y1={geo.xAxisY}
                      x2={plotRight}
                      y2={geo.xAxisY}
                      pathLength={1}
                      strokeDasharray="1"
                      strokeDashoffset={1 - p}
                      className="cs-axis-active"
                      pointerEvents="none"
                    />
                  )}
                  <path
                    d={`M ${plotRight - 7} ${geo.xAxisY - 4} L ${plotRight} ${geo.xAxisY} L ${plotRight - 7} ${geo.xAxisY + 4}`}
                    fill="none"
                    stroke="#4d5665"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <text x={plotRight + 11} y={geo.xAxisY + 5} textAnchor="middle" className="cs-axis-name">
                    x
                  </text>
                </g>
              )}

              {/* y-axis */}
              {geo.yAxisX !== null && (
                <g
                  role="button"
                  tabIndex={0}
                  className="cs-target"
                  data-target="yAxis"
                  data-active={target === 'yAxis' ? 'true' : 'false'}
                  aria-label="Vertical y-axis"
                  onClick={() => onPoint('yAxis')}
                  onKeyDown={e => handleKey(e, 'yAxis', onPoint)}
                >
                  <line
                    x1={geo.yAxisX}
                    y1={POLY_PAD_T}
                    x2={geo.yAxisX}
                    y2={plotBottom}
                    strokeWidth={30}
                    className="cs-hit"
                  />
                  <line
                    x1={geo.yAxisX}
                    y1={POLY_PAD_T}
                    x2={geo.yAxisX}
                    y2={plotBottom}
                    strokeWidth={12}
                    className="cs-hover-glow"
                  />
                  <rect
                    x={geo.yAxisX - 10}
                    y={POLY_PAD_T - 2}
                    width={20}
                    height={plotBottom - POLY_PAD_T + 4}
                    rx={6}
                    className="cs-focus-ring"
                  />
                  <line
                    x1={geo.yAxisX}
                    y1={POLY_PAD_T}
                    x2={geo.yAxisX}
                    y2={plotBottom}
                    className="cs-axis-line"
                  />
                  {target === 'yAxis' && (
                    <line
                      x1={geo.yAxisX}
                      y1={plotBottom}
                      x2={geo.yAxisX}
                      y2={POLY_PAD_T}
                      pathLength={1}
                      strokeDasharray="1"
                      strokeDashoffset={1 - p}
                      className="cs-axis-active"
                      pointerEvents="none"
                    />
                  )}
                  <path
                    d={`M ${geo.yAxisX - 4} ${POLY_PAD_T + 7} L ${geo.yAxisX} ${POLY_PAD_T} L ${geo.yAxisX + 4} ${POLY_PAD_T + 7}`}
                    fill="none"
                    stroke="#4d5665"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <text x={geo.yAxisX} y={POLY_PAD_T - 9} textAnchor="middle" className="cs-axis-name">
                    y
                  </text>
                </g>
              )}

              {/* Parabola curve */}
              {path && (
                <g
                  role="button"
                  tabIndex={0}
                  className="cs-target"
                  data-target="curve"
                  data-active={target === 'curve' ? 'true' : 'false'}
                  aria-label="Parabola curve"
                  onClick={() => onPoint('curve')}
                  onKeyDown={e => handleKey(e, 'curve', onPoint)}
                >
                  <path d={path} strokeWidth={30} className="cs-hit"/>
                  <path d={path} strokeWidth={12} className="cs-hover-glow"/>
                  <path d={path} className="cs-curve-base"/>
                  <path
                    d={path}
                    pathLength={1}
                    strokeDasharray="1"
                    strokeDashoffset={stage===undefined&&target === 'curve' ? 1 - p : 0}
                    className="cs-curve-stroke"
                  />
                  {geo.pointers.curve && (
                    <circle
                      cx={geo.pointers.curve.x}
                      cy={geo.pointers.curve.y}
                      r={16}
                      className="cs-focus-ring"
                    />
                  )}
                </g>
              )}

              {/* Landmarks (drawn above curve and axes for reliable click/touch) */}
              {left && geo.leftRoot && renderLandmark(geo.leftRoot)}
              {right && geo.rightRoot && renderLandmark(geo.rightRoot)}
              {(stage===undefined||stage>=3) && geo.intercept && renderLandmark(geo.intercept)}

              {/* Teacher pointer positioned at exact geometry coordinate */}
              {activePointer && (
                <TeacherPointer targetId={activePointer.id} point={activePointer.point} progress={p}/>
              )}
            </>
          )}
        </svg>
      </div>
    </div>
  )
}
