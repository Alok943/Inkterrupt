import type {Point2D} from './types'

type TeacherPointerProps = {
  targetId: string
  point: Point2D
  progress: number
}

export function TeacherPointer({targetId, point, progress}: TeacherPointerProps){
  const dashOffset = Math.max(0, Math.min(1, 1 - progress))

  return (
    <g
      className="cs-pointer"
      transform={`translate(${point.x.toFixed(1)}, ${point.y.toFixed(1)})`}
      data-pointer-target={targetId}
      data-pointer-x={point.x.toFixed(1)}
      data-pointer-y={point.y.toFixed(1)}
      aria-hidden="true"
    >
      <circle cx={0} cy={0} r={16} className="cs-pointer-ring-bg"/>
      <circle
        cx={0}
        cy={0}
        r={16}
        pathLength={1}
        strokeDasharray="1"
        strokeDashoffset={dashOffset}
        transform="rotate(-90)"
        className="cs-pointer-ring-progress"
      />
      <circle cx={0} cy={0} r={3.5} className="cs-pointer-dot"/>
      <path d="M 5 5 L 20 11 L 14 14 L 11 20 Z" className="cs-pointer-arrow"/>
    </g>
  )
}
