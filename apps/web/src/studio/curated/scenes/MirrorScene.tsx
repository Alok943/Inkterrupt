import type {KeyboardEvent} from 'react'
import {
  MIRROR_H,
  MIRROR_SURFACE_Y,
  MIRROR_W,
  MIRROR_X_LEFT,
  MIRROR_X_RIGHT,
  clampProgress,
  computeMirrorGeometry,
  formatDeg,
} from './geometry'
import {TeacherPointer} from './TeacherPointer'

type MirrorSceneProps = {
  params: Record<string, number>
  target: string | null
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

export function MirrorScene({params, target, progress, reveal, onPoint}: MirrorSceneProps){
  const p = clampProgress(progress)
  const geo = computeMirrorGeometry(params)
  const activePointer = target && geo.pointers[target] ? {id: target, point: geo.pointers[target]} : null

  const hatchLines: number[] = []
  for (let x = MIRROR_X_LEFT + 10; x <= MIRROR_X_RIGHT - 6; x += 14) {
    hatchLines.push(x)
  }

  const incidentLabelX = Math.max(24, geo.incidentStart.x - 16)
  const incidentLabelY = Math.max(54, geo.incidentStart.y - 16)
  const reflectedLabelX = Math.min(MIRROR_W - 24, geo.reflectedEnd.x + 16)
  const reflectedLabelY = Math.max(54, geo.reflectedEnd.y - 16)

  const angleAria = reveal
    ? `Angle of reflection from the normal, ${formatDeg(geo.normalDeg)}`
    : 'Angle of reflection from the normal'

  return (
    <div
      className="cs-root"
      data-scene-kind="mirror"
      data-supported={geo.supported ? 'true' : 'false'}
      data-progress={p.toFixed(3)}
      data-reveal={reveal ? 'true' : 'false'}
    >
      <div className="cs-frame">
        <svg
          viewBox={`0 0 ${MIRROR_W} ${MIRROR_H}`}
          className="cs-svg"
          role="group"
          aria-label="Plane mirror reflection diagram"
        >
          {/* Plane mirror surface */}
          <g
            role="button"
            tabIndex={0}
            className="cs-target"
            data-target="surface"
            data-active={target === 'surface' ? 'true' : 'false'}
            aria-label="Plane mirror surface"
            onClick={() => onPoint('surface')}
            onKeyDown={e => handleKey(e, 'surface', onPoint)}
          >
            <rect
              x={MIRROR_X_LEFT - 6}
              y={MIRROR_SURFACE_Y - 18}
              width={MIRROR_X_RIGHT - MIRROR_X_LEFT + 12}
              height={46}
              className="cs-hit"
            />
            <rect
              x={MIRROR_X_LEFT - 4}
              y={MIRROR_SURFACE_Y - 8}
              width={MIRROR_X_RIGHT - MIRROR_X_LEFT + 8}
              height={32}
              rx={6}
              className="cs-focus-ring"
            />
            <line
              x1={MIRROR_X_LEFT}
              y1={MIRROR_SURFACE_Y}
              x2={MIRROR_X_RIGHT}
              y2={MIRROR_SURFACE_Y}
              strokeWidth={14}
              className="cs-hover-glow"
            />
            <rect
              x={MIRROR_X_LEFT}
              y={MIRROR_SURFACE_Y}
              width={MIRROR_X_RIGHT - MIRROR_X_LEFT}
              height={16}
              className="cs-mirror-back"
            />
            {hatchLines.map(x => (
              <line
                key={x}
                x1={x}
                y1={MIRROR_SURFACE_Y + 1}
                x2={x - 9}
                y2={MIRROR_SURFACE_Y + 15}
                className="cs-mirror-hatch"
              />
            ))}
            <line
              x1={MIRROR_X_LEFT}
              y1={MIRROR_SURFACE_Y}
              x2={MIRROR_X_RIGHT}
              y2={MIRROR_SURFACE_Y}
              className="cs-mirror-face"
            />
            {target === 'surface' && (
              <line
                x1={MIRROR_X_LEFT}
                y1={MIRROR_SURFACE_Y}
                x2={MIRROR_X_RIGHT}
                y2={MIRROR_SURFACE_Y}
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset={1 - p}
                stroke="#cf9f42"
                strokeWidth={4.5}
                strokeLinecap="round"
                pointerEvents="none"
              />
            )}
            <text x={geo.origin.x} y={MIRROR_SURFACE_Y + 38} textAnchor="middle" className="cs-label">
              Plane mirror
            </text>
          </g>

          {/* Dashed normal above the mirror */}
          <g
            role="button"
            tabIndex={0}
            className="cs-target"
            data-target="normal"
            data-active={target === 'normal' ? 'true' : 'false'}
            aria-label="Normal line perpendicular to the mirror"
            onClick={() => onPoint('normal')}
            onKeyDown={e => handleKey(e, 'normal', onPoint)}
          >
            <line
              x1={geo.origin.x}
              y1={geo.origin.y}
              x2={geo.normalTop.x}
              y2={geo.normalTop.y}
              strokeWidth={34}
              className="cs-hit"
            />
            <rect
              x={geo.origin.x - 14}
              y={geo.normalTop.y - 4}
              width={28}
              height={geo.origin.y - geo.normalTop.y + 8}
              rx={8}
              className="cs-focus-ring"
            />
            <line
              x1={geo.origin.x}
              y1={geo.origin.y}
              x2={geo.normalTop.x}
              y2={geo.normalTop.y}
              strokeWidth={12}
              className="cs-hover-glow"
            />
            <path
              d={`M ${geo.origin.x - 11} ${geo.origin.y} L ${geo.origin.x - 11} ${geo.origin.y - 11} L ${geo.origin.x} ${geo.origin.y - 11}`}
              fill="none"
              stroke="#4d5665"
              strokeWidth={1.6}
            />
            <line
              x1={geo.origin.x}
              y1={geo.origin.y}
              x2={geo.normalTop.x}
              y2={geo.normalTop.y}
              className="cs-normal-line"
            />
            {target === 'normal' && (
              <line
                x1={geo.origin.x}
                y1={geo.origin.y}
                x2={geo.normalTop.x}
                y2={geo.normalTop.y}
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset={1 - p}
                className="cs-normal-active"
                pointerEvents="none"
              />
            )}
            <text x={geo.origin.x} y={geo.normalTop.y - 13} textAnchor="middle" className="cs-label">
              Normal
            </text>
          </g>

          {/* Supported rays and angle arcs */}
          {geo.supported ? (
            <>
              {/* Given angle with mirror surface (non-answer context) */}
              <g aria-hidden="true">
                <path d={geo.surfaceArcPath} className="cs-arc-given"/>
                <rect
                  x={geo.surfaceArcLabelPos.x - 22}
                  y={geo.surfaceArcLabelPos.y - 13}
                  width={44}
                  height={22}
                  rx={6}
                  className="cs-pill-bg"
                />
                <text
                  x={geo.surfaceArcLabelPos.x}
                  y={geo.surfaceArcLabelPos.y + 3}
                  textAnchor="middle"
                  className="cs-label-soft"
                >
                  {formatDeg(geo.surfaceDeg)}
                </text>
              </g>

              {/* Revealed matching angle of incidence from the normal */}
              {reveal && (
                <g data-revealed-incidence="true" aria-hidden="true">
                  <path d={geo.incidenceArcWedgePath} className="cs-arc-inc-wedge"/>
                  <path d={geo.incidenceArcPath} className="cs-arc-inc"/>
                  <rect
                    x={geo.incidenceArcLabelPos.x - 22}
                    y={geo.incidenceArcLabelPos.y - 12}
                    width={44}
                    height={22}
                    rx={6}
                    className="cs-pill-bg-teal"
                  />
                  <text
                    x={geo.incidenceArcLabelPos.x}
                    y={geo.incidenceArcLabelPos.y + 4}
                    textAnchor="middle"
                    className="cs-label-teal"
                  >
                    {formatDeg(geo.normalDeg)}
                  </text>
                </g>
              )}

              {/* Reflection angle arc from the normal */}
              <g
                role="button"
                tabIndex={0}
                className="cs-target"
                data-target="angle"
                data-active={target === 'angle' ? 'true' : 'false'}
                aria-label={angleAria}
                onClick={() => onPoint('angle')}
                onKeyDown={e => handleKey(e, 'angle', onPoint)}
              >
                <path d={geo.reflectionArcWedgePath} className="cs-hit"/>
                <path d={geo.reflectionArcPath} strokeWidth={34} className="cs-hit"/>
                <circle
                  cx={geo.reflectionArcLabelPos.x}
                  cy={geo.reflectionArcLabelPos.y}
                  r={24}
                  className="cs-hit"
                />
                <path d={geo.reflectionArcWedgePath} className="cs-arc-refl-wedge"/>
                <path d={geo.reflectionArcPath} strokeWidth={10} className="cs-hover-glow"/>
                <path
                  d={geo.reflectionArcPath}
                  pathLength={1}
                  strokeDasharray="1"
                  strokeDashoffset={target === 'angle' ? 1 - p : 0}
                  className="cs-arc-refl"
                />
                <rect
                  x={geo.reflectionArcLabelPos.x - 24}
                  y={geo.reflectionArcLabelPos.y - 13}
                  width={48}
                  height={24}
                  rx={7}
                  className="cs-pill-bg-accent"
                />
                <rect
                  x={geo.reflectionArcLabelPos.x - 28}
                  y={geo.reflectionArcLabelPos.y - 17}
                  width={56}
                  height={32}
                  rx={10}
                  className="cs-focus-ring"
                />
                <text
                  x={geo.reflectionArcLabelPos.x}
                  y={geo.reflectionArcLabelPos.y + 4}
                  textAnchor="middle"
                  className="cs-label-accent"
                >
                  {reveal ? formatDeg(geo.normalDeg) : '?'}
                </text>
              </g>

              {/* Incident ray pointing toward contact point */}
              <g
                role="button"
                tabIndex={0}
                className="cs-target"
                data-target="incident"
                data-active={target === 'incident' ? 'true' : 'false'}
                aria-label="Incident ray pointing toward the mirror"
                onClick={() => onPoint('incident')}
                onKeyDown={e => handleKey(e, 'incident', onPoint)}
              >
                <line
                  x1={geo.incidentStart.x}
                  y1={geo.incidentStart.y}
                  x2={geo.origin.x}
                  y2={geo.origin.y}
                  strokeWidth={34}
                  className="cs-hit"
                />
                <line
                  x1={geo.incidentStart.x}
                  y1={geo.incidentStart.y}
                  x2={geo.origin.x}
                  y2={geo.origin.y}
                  strokeWidth={14}
                  className="cs-hover-glow"
                />
                <line
                  x1={geo.incidentStart.x}
                  y1={geo.incidentStart.y}
                  x2={geo.origin.x}
                  y2={geo.origin.y}
                  className="cs-ray-base"
                />
                <line
                  x1={geo.incidentStart.x}
                  y1={geo.incidentStart.y}
                  x2={geo.origin.x}
                  y2={geo.origin.y}
                  pathLength={1}
                  strokeDasharray="1"
                  strokeDashoffset={target === 'incident' ? 1 - p : 0}
                  className="cs-ray-stroke"
                />
                <path
                  d={geo.incidentArrow}
                  className="cs-ray-arrow"
                  opacity={target === 'incident' && p < 0.45 ? 0.35 : 1}
                />
                <circle
                  cx={geo.incidentMid.x}
                  cy={geo.incidentMid.y}
                  r={18}
                  className="cs-focus-ring"
                />
                <text
                  x={incidentLabelX}
                  y={incidentLabelY}
                  textAnchor="start"
                  className="cs-label"
                >
                  Incident ray
                </text>
              </g>

              {/* Reflected ray leaving contact point */}
              <g
                role="button"
                tabIndex={0}
                className="cs-target"
                data-target="reflected"
                data-active={target === 'reflected' ? 'true' : 'false'}
                aria-label="Reflected ray leaving the mirror"
                onClick={() => onPoint('reflected')}
                onKeyDown={e => handleKey(e, 'reflected', onPoint)}
              >
                <line
                  x1={geo.origin.x}
                  y1={geo.origin.y}
                  x2={geo.reflectedEnd.x}
                  y2={geo.reflectedEnd.y}
                  strokeWidth={34}
                  className="cs-hit"
                />
                <line
                  x1={geo.origin.x}
                  y1={geo.origin.y}
                  x2={geo.reflectedEnd.x}
                  y2={geo.reflectedEnd.y}
                  strokeWidth={14}
                  className="cs-hover-glow"
                />
                <line
                  x1={geo.origin.x}
                  y1={geo.origin.y}
                  x2={geo.reflectedEnd.x}
                  y2={geo.reflectedEnd.y}
                  className="cs-ray-base"
                />
                <line
                  x1={geo.origin.x}
                  y1={geo.origin.y}
                  x2={geo.reflectedEnd.x}
                  y2={geo.reflectedEnd.y}
                  pathLength={1}
                  strokeDasharray="1"
                  strokeDashoffset={target === 'reflected' ? 1 - p : 0}
                  className="cs-ray-reflected"
                />
                <path
                  d={geo.reflectedArrow}
                  className="cs-ray-arrow-reflected"
                  opacity={target === 'reflected' && p < 0.45 ? 0.35 : 1}
                />
                <circle
                  cx={geo.reflectedMid.x}
                  cy={geo.reflectedMid.y}
                  r={18}
                  className="cs-focus-ring"
                />
                <text
                  x={reflectedLabelX}
                  y={reflectedLabelY}
                  textAnchor="end"
                  className="cs-label-accent"
                >
                  Reflected ray
                </text>
              </g>

              {/* Contact point dot */}
              <circle
                cx={geo.origin.x}
                cy={geo.origin.y}
                r={4.5}
                fill="#192f52"
                stroke="#fffdf5"
                strokeWidth={2}
                pointerEvents="none"
              />
            </>
          ) : (
            <text
              x={geo.origin.x}
              y={146}
              textAnchor="middle"
              className="cs-empty-text"
              data-unsupported-note="true"
            >
              Angle must be between 0° and 90°
            </text>
          )}

          {/* Teacher pointer positioned at exact geometry coordinate */}
          {activePointer && (
            <TeacherPointer targetId={activePointer.id} point={activePointer.point} progress={p}/>
          )}
        </svg>
      </div>
    </div>
  )
}
