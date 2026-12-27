import type {Point2D} from './types'

export const MIRROR_W = 480
export const MIRROR_H = 310
export const MIRROR_SURFACE_Y = 246
export const MIRROR_X_LEFT = 42
export const MIRROR_X_RIGHT = 438
export const MIRROR_ORIGIN: Point2D = {x: 240, y: MIRROR_SURFACE_Y}
export const MIRROR_NORMAL_TOP_Y = 44

export type MirrorGeometry = {
  supported: boolean
  surfaceDeg: number
  normalDeg: number
  origin: Point2D
  normalTop: Point2D
  incidentStart: Point2D
  incidentMid: Point2D
  incidentArrow: string
  reflectedEnd: Point2D
  reflectedMid: Point2D
  reflectedArrow: string
  surfaceArcPath: string
  surfaceArcLabelPos: Point2D
  reflectionArcPath: string
  reflectionArcWedgePath: string
  reflectionArcLabelPos: Point2D
  reflectionArcMid: Point2D
  incidenceArcPath: string
  incidenceArcWedgePath: string
  incidenceArcLabelPos: Point2D
  pointers: Record<string, Point2D>
}

// Shared by the SVG and the tutor's interruption context.
export function crossingTarget(stage:number|undefined,progress:number){
  if(stage!==2||progress<.18)return null
  return progress<.56?'leftRoot':'rightRoot'
}

export function clampProgress(value: number): number {
  if (!Number.isFinite(value)) return 1
  if (value <= 0) return 0
  if (value >= 1) return 1
  return value
}

export function formatNum(value: number): string {
  if (Math.abs(value) < 1e-9) return '0'
  const rounded = Number(value.toFixed(2))
  return String(rounded).replace('-', '−')
}

export function formatDeg(value: number): string {
  return `${formatNum(value)}°`
}

function makeArrowhead(tip: Point2D, dx: number, dy: number, size = 11): string {
  const len = Math.hypot(dx, dy) || 1
  const ux = dx / len
  const uy = dy / len
  const px = -uy
  const py = ux
  const baseX = tip.x - ux * size
  const baseY = tip.y - uy * size
  const leftX = baseX + px * (size * 0.56)
  const leftY = baseY + py * (size * 0.56)
  const rightX = baseX - px * (size * 0.56)
  const rightY = baseY - py * (size * 0.56)
  return `M ${leftX.toFixed(1)} ${leftY.toFixed(1)} L ${tip.x.toFixed(1)} ${tip.y.toFixed(1)} L ${rightX.toFixed(1)} ${rightY.toFixed(1)}`
}

function arcPoint(origin: Point2D, radius: number, rad: number): Point2D {
  return {
    x: origin.x + radius * Math.cos(rad),
    y: origin.y + radius * Math.sin(rad),
  }
}

export function computeMirrorGeometry(params: Record<string, number>): MirrorGeometry {
  const rawSurface = params?.surfaceDeg
  const supported = Number.isFinite(rawSurface) && rawSurface > 0 && rawSurface < 90
  const surfaceDeg = supported ? rawSurface : 0
  const normalDeg = supported ? Number((90 - surfaceDeg).toFixed(4)) : 0

  const origin = MIRROR_ORIGIN
  const normalTop: Point2D = {x: origin.x, y: MIRROR_NORMAL_TOP_Y}

  if (!supported) {
    return {
      supported: false,
      surfaceDeg: 0,
      normalDeg: 0,
      origin,
      normalTop,
      incidentStart: origin,
      incidentMid: origin,
      incidentArrow: '',
      reflectedEnd: origin,
      reflectedMid: origin,
      reflectedArrow: '',
      surfaceArcPath: '',
      surfaceArcLabelPos: origin,
      reflectionArcPath: '',
      reflectionArcWedgePath: '',
      reflectionArcLabelPos: origin,
      reflectionArcMid: origin,
      incidenceArcPath: '',
      incidenceArcWedgePath: '',
      incidenceArcLabelPos: origin,
      pointers: {
        surface: {x: origin.x - 115, y: origin.y},
        normal: {x: origin.x, y: 118},
      },
    }
  }

  const rad = (surfaceDeg * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)

  // Fit ray comfortably inside the drawing frame for any angle in (0, 90).
  const maxX = 182
  const maxY = 180
  const rayLen = Math.min(186, maxX / Math.max(cos, 0.05), maxY / Math.max(sin, 0.05))

  const incidentStart: Point2D = {
    x: origin.x - rayLen * cos,
    y: origin.y - rayLen * sin,
  }
  const reflectedEnd: Point2D = {
    x: origin.x + rayLen * cos,
    y: origin.y - rayLen * sin,
  }

  // Incident ray travels from incidentStart toward origin.
  const incidentMid: Point2D = {
    x: incidentStart.x + (origin.x - incidentStart.x) * 0.5,
    y: incidentStart.y + (origin.y - incidentStart.y) * 0.5,
  }
  const incidentArrowTip: Point2D = {
    x: incidentStart.x + (origin.x - incidentStart.x) * 0.56,
    y: incidentStart.y + (origin.y - incidentStart.y) * 0.56,
  }
  const incidentArrow = makeArrowhead(incidentArrowTip, cos, sin, 11)

  // Reflected ray travels from origin toward reflectedEnd.
  const reflectedMid: Point2D = {
    x: origin.x + (reflectedEnd.x - origin.x) * 0.5,
    y: origin.y + (reflectedEnd.y - origin.y) * 0.5,
  }
  const reflectedArrowTip: Point2D = {
    x: origin.x + (reflectedEnd.x - origin.x) * 0.56,
    y: origin.y + (reflectedEnd.y - origin.y) * 0.56,
  }
  const reflectedArrow = makeArrowhead(reflectedArrowTip, cos, -sin, 11)

  // Given angle arc between left mirror surface (angle = pi) and incident ray (angle = pi + rad).
  const rSurf = 64
  const surfA = arcPoint(origin, rSurf, Math.PI)
  const surfB = arcPoint(origin, rSurf, Math.PI + rad)
  const surfaceArcPath = `M ${surfA.x.toFixed(1)} ${surfA.y.toFixed(1)} A ${rSurf} ${rSurf} 0 0 1 ${surfB.x.toFixed(1)} ${surfB.y.toFixed(1)}`
  const surfLabelR = surfaceDeg < 22 ? rSurf + 34 : rSurf + 26
  const surfBisector = Math.PI + rad / 2
  const surfaceArcLabelPos: Point2D = {
    x: origin.x + surfLabelR * Math.cos(surfBisector),
    y: Math.min(origin.y - 10, origin.y + surfLabelR * Math.sin(surfBisector) + 4),
  }

  // Reflection angle arc between normal (-pi/2) and reflected ray (-rad).
  const rRefl = 60
  const normAngle = -Math.PI / 2
  const reflRayAngle = -rad
  const reflA = arcPoint(origin, rRefl, normAngle)
  const reflB = arcPoint(origin, rRefl, reflRayAngle)
  const reflectionArcPath = `M ${reflA.x.toFixed(1)} ${reflA.y.toFixed(1)} A ${rRefl} ${rRefl} 0 0 1 ${reflB.x.toFixed(1)} ${reflB.y.toFixed(1)}`
  const reflectionArcWedgePath = `M ${origin.x.toFixed(1)} ${origin.y.toFixed(1)} L ${reflA.x.toFixed(1)} ${reflA.y.toFixed(1)} A ${rRefl} ${rRefl} 0 0 1 ${reflB.x.toFixed(1)} ${reflB.y.toFixed(1)} Z`
  const reflBisector = (normAngle + reflRayAngle) / 2
  const reflectionArcMid = arcPoint(origin, rRefl, reflBisector)
  const reflLabelR = normalDeg < 24 ? rRefl + 38 : rRefl + 34
  const reflectionArcLabelPos = arcPoint(origin, reflLabelR, reflBisector)

  // Matching incidence angle arc between incident ray (-pi + rad) and normal (-pi/2), shown on reveal.
  const rInc = 52
  const incRayAngle = -Math.PI + rad
  const incA = arcPoint(origin, rInc, incRayAngle)
  const incB = arcPoint(origin, rInc, normAngle)
  const incidenceArcPath = `M ${incA.x.toFixed(1)} ${incA.y.toFixed(1)} A ${rInc} ${rInc} 0 0 1 ${incB.x.toFixed(1)} ${incB.y.toFixed(1)}`
  const incidenceArcWedgePath = `M ${origin.x.toFixed(1)} ${origin.y.toFixed(1)} L ${incA.x.toFixed(1)} ${incA.y.toFixed(1)} A ${rInc} ${rInc} 0 0 1 ${incB.x.toFixed(1)} ${incB.y.toFixed(1)} Z`
  const incBisector = (incRayAngle + normAngle) / 2
  const incLabelR = normalDeg < 24 ? rInc + 28 : rInc + 22
  const incidenceArcLabelPos = arcPoint(origin, incLabelR, incBisector)

  const pointers: Record<string, Point2D> = {
    surface: {x: origin.x + 112, y: origin.y},
    normal: {x: origin.x, y: 112},
    incident: incidentMid,
    reflected: reflectedMid,
    angle: reflectionArcMid,
  }

  return {
    supported: true,
    surfaceDeg,
    normalDeg,
    origin,
    normalTop,
    incidentStart,
    incidentMid,
    incidentArrow,
    reflectedEnd,
    reflectedMid,
    reflectedArrow,
    surfaceArcPath,
    surfaceArcLabelPos,
    reflectionArcPath,
    reflectionArcWedgePath,
    reflectionArcLabelPos,
    reflectionArcMid,
    incidenceArcPath,
    incidenceArcWedgePath,
    incidenceArcLabelPos,
    pointers,
  }
}

export const POLY_W = 480
export const POLY_H = 320
export const POLY_PAD_L = 48
export const POLY_PAD_R = 26
export const POLY_PAD_T = 26
export const POLY_PAD_B = 34
export const POLY_INNER_W = POLY_W - POLY_PAD_L - POLY_PAD_R
export const POLY_INNER_H = POLY_H - POLY_PAD_T - POLY_PAD_B

export type PolyLandmark = {
  id: 'leftRoot' | 'rightRoot' | 'intercept'
  mathX: number
  mathY: number
  sx: number
  sy: number
  coordText: string
}

export type PolynomialGeometry = {
  supported: boolean
  a: number
  b: number
  c: number
  xMin: number
  xMax: number
  yMin: number
  yMax: number
  xTicks: Array<{value: number; pos: number}>
  yTicks: Array<{value: number; pos: number}>
  xAxisY: number | null
  yAxisX: number | null
  curvePath: string
  trace: Point2D[]
  leftRoot: PolyLandmark | null
  rightRoot: PolyLandmark | null
  intercept: PolyLandmark | null
  pointers: Record<string, Point2D>
}

function niceStep(span: number, targetCount: number): number {
  const rough = span / Math.max(1, targetCount)
  const pow = Math.pow(10, Math.floor(Math.log10(rough)))
  const norm = rough / pow
  if (norm <= 1.2) return 1 * pow
  if (norm <= 2.4) return 2 * pow
  if (norm <= 3.5) return 3 * pow
  if (norm <= 6) return 5 * pow
  return 10 * pow
}

function buildTicks(min: number, max: number, step: number): number[] {
  const start = Math.ceil((min - 1e-9) / step) * step
  const ticks: number[] = []
  for (let v = start; v <= max + 1e-9; v += step) {
    const clean = Math.abs(v) < 1e-9 ? 0 : Number(v.toFixed(6))
    ticks.push(clean)
    if (ticks.length > 30) break
  }
  return ticks
}

export function computePolynomialGeometry(params: Record<string, number>): PolynomialGeometry {
  const a = params?.a
  const b = params?.b
  const c = params?.c
  const xMin = params?.xMin
  const xMax = params?.xMax

  const valid =
    Number.isFinite(a) &&
    Number.isFinite(b) &&
    Number.isFinite(c) &&
    Number.isFinite(xMin) &&
    Number.isFinite(xMax) &&
    xMax > xMin &&
    Math.abs(a) > 1e-9

  if (!valid) {
    return {
      supported: false,
      a: 0,
      b: 0,
      c: 0,
      xMin: -3,
      xMax: 3,
      yMin: -5,
      yMax: 5,
      xTicks: [],
      yTicks: [],
      xAxisY: null,
      yAxisX: null,
      curvePath: '', trace: [],
      leftRoot: null,
      rightRoot: null,
      intercept: null,
      pointers: {},
    }
  }

  const evalY = (x: number) => a * x * x + b * x + c
  const samples = 120
  const pts: Point2D[] = []
  let rawMinY = 0
  let rawMaxY = 0

  for (let i = 0; i <= samples; i++) {
    const x = xMin + ((xMax - xMin) * i) / samples
    const y = evalY(x)
    pts.push({x, y})
    if (y < rawMinY) rawMinY = y
    if (y > rawMaxY) rawMaxY = y
  }

  const vx = -b / (2 * a)
  if (vx >= xMin && vx <= xMax) {
    const vy = evalY(vx)
    if (vy < rawMinY) rawMinY = vy
    if (vy > rawMaxY) rawMaxY = vy
  }
  if (xMin <= 0 && 0 <= xMax) {
    if (c < rawMinY) rawMinY = c
    if (c > rawMaxY) rawMaxY = c
  }

  const rawSpanY = Math.max(2, rawMaxY - rawMinY)
  const padY = rawSpanY * 0.16
  const yMin = rawMinY - padY
  const yMax = rawMaxY + padY

  const mapX = (x: number) => POLY_PAD_L + ((x - xMin) / (xMax - xMin)) * POLY_INNER_W
  const mapY = (y: number) => POLY_PAD_T + ((yMax - y) / (yMax - yMin)) * POLY_INNER_H

  const xStep = xMax - xMin <= 10 ? 1 : niceStep(xMax - xMin, 6)
  const yStep = niceStep(yMax - yMin, 5)

  const xTicks = buildTicks(xMin, xMax, xStep).map(value => ({value, pos: mapX(value)}))
  const yTicks = buildTicks(yMin, yMax, yStep).map(value => ({value, pos: mapY(value)}))

  const xAxisY = yMin <= 0 && 0 <= yMax ? mapY(0) : null
  const yAxisX = xMin <= 0 && 0 <= xMax ? mapX(0) : null

  const curvePath = pts
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${mapX(p.x).toFixed(1)} ${mapY(p.y).toFixed(1)}`)
    .join(' ')

  // Roots
  let leftRoot: PolyLandmark | null = null
  let rightRoot: PolyLandmark | null = null
  const disc = b * b - 4 * a * c
  if (disc > 1e-9) {
    const sq = Math.sqrt(disc)
    const r1 = (-b - sq) / (2 * a)
    const r2 = (-b + sq) / (2 * a)
    const lo = Math.min(r1, r2)
    const hi = Math.max(r1, r2)
    if (lo >= xMin - 1e-9 && lo <= xMax + 1e-9) {
      leftRoot = {
        id: 'leftRoot',
        mathX: lo,
        mathY: 0,
        sx: mapX(lo),
        sy: mapY(0),
        coordText: `(${formatNum(lo)}, 0)`,
      }
    }
    if (hi >= xMin - 1e-9 && hi <= xMax + 1e-9) {
      rightRoot = {
        id: 'rightRoot',
        mathX: hi,
        mathY: 0,
        sx: mapX(hi),
        sy: mapY(0),
        coordText: `(${formatNum(hi)}, 0)`,
      }
    }
  } else if (Math.abs(disc) <= 1e-9) {
    const r = -b / (2 * a)
    if (r >= xMin - 1e-9 && r <= xMax + 1e-9) {
      leftRoot = {
        id: 'leftRoot',
        mathX: r,
        mathY: 0,
        sx: mapX(r),
        sy: mapY(0),
        coordText: `(${formatNum(r)}, 0)`,
      }
    }
  }

  // Y-intercept
  let intercept: PolyLandmark | null = null
  if (xMin <= 0 && 0 <= xMax && c >= yMin && c <= yMax) {
    intercept = {
      id: 'intercept',
      mathX: 0,
      mathY: c,
      sx: mapX(0),
      sy: mapY(c),
      coordText: `(0, ${formatNum(c)})`,
    }
  }

  // Curve pointer sits on an uncluttered point along the right branch of the parabola.
  const curveSampleX = xMin + (xMax - xMin) * 0.78
  const curvePointer: Point2D = {
    x: mapX(curveSampleX),
    y: mapY(evalY(curveSampleX)),
  }

  const pointers: Record<string, Point2D> = {
    curve: curvePointer,
  }
  if (xAxisY !== null) {
    pointers.xAxis = {x: POLY_W - POLY_PAD_R - 46, y: xAxisY}
  }
  if (yAxisX !== null) {
    pointers.yAxis = {x: yAxisX, y: POLY_PAD_T + 34}
  }
  if (leftRoot) {
    pointers.leftRoot = {x: leftRoot.sx, y: leftRoot.sy}
  }
  if (rightRoot) {
    pointers.rightRoot = {x: rightRoot.sx, y: rightRoot.sy}
  }
  if (intercept) {
    pointers.intercept = {x: intercept.sx, y: intercept.sy}
  }

  return {
    supported: true,
    a,
    b,
    c,
    xMin,
    xMax,
    yMin,
    yMax,
    xTicks,
    yTicks,
    xAxisY,
    yAxisX,
    curvePath, trace: pts.map(pt=>({x:mapX(pt.x),y:mapY(pt.y)})),
    leftRoot,
    rightRoot,
    intercept,
    pointers,
  }
}
