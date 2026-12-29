import {useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent} from 'react'
import './refraction.css'

type RefractionProps = {
  onBack: () => void
}

type StageId = 'lesson' | 'predict' | 'example' | 'check' | 'transfer'
type TargetId = 'slab' | 'normal1' | 'incident' | 'refracted' | 'normal2' | 'emergent' | 'displacement'

type LessonStep = {
  id: string
  title: string
  durationMs: number
  target: TargetId
  hinglish: string
  formula?: string
}

const LESSON_STEPS: LessonStep[] = [
  {
    id: 'slab-normal',
    title: 'Draw the normal',
    durationMs: 7400,
    target: 'normal1',
    hinglish: 'किरण जहाँ काँच से टकराती है, वहाँ सतह से 90° पर एक रेखा खींचो। इसे normal कहते हैं।',
    formula: 'Air (n₁ = 1.00)  →  Glass (n₂ = 1.50)  →  Air (n₁ = 1.00)',
  },
  {
    id: 'incident-ray',
    title: 'Angle of incidence',
    durationMs: 7400,
    target: 'incident',
    hinglish: 'आती हुई किरण और normal के बीच का angle देखो। यही angle of incidence है। इसे i लिखते हैं।',
    formula: '∠i = angle between Incident ray and Normal N₁',
  },
  {
    id: 'refraction-snell',
    title: 'Into glass',
    durationMs: 8600,
    target: 'refracted',
    hinglish: 'काँच में रोशनी धीमी हो जाती है। तिरछी आती किरण normal की ओर मुड़ती है। देखो, r छोटा है और i बड़ा।',
    formula: 'sin i / sin r = n₂ / n₁ = n   ⇒   r = sin⁻¹(sin i / n)',
  },
  {
    id: 'emergent-ray',
    title: 'Back into air',
    durationMs: 8600,
    target: 'emergent',
    hinglish: 'बाहर निकलते वक्त किरण normal से दूर मुड़ती है। दोनों सतहें parallel हैं, इसलिए निकलने का angle फिर से i है।',
    formula: 'sin e = n · sin r = sin i   ⇒   ∠e = ∠i  (Emergent ∥ Incident)',
  },
  {
    id: 'lateral-displacement',
    title: 'Lateral displacement (d)',
    durationMs: 9400,
    target: 'displacement',
    hinglish: 'बिंदीदार रेखा वो रास्ता है जहाँ किरण बिना काँच के जाती। उससे निकली किरण की लंबवत दूरी d को lateral displacement कहते हैं।',
    formula: 'd = t · sin(i − r) / cos r',
  },
  {
    id: 'explore',
    title: 'Try different angles',
    durationMs: 5000,
    target: 'slab',
    hinglish: 'अब angle बदलो। फिर उसी angle पर अलग-अलग माध्यम चुनो। किसमें किरण सबसे ज़्यादा खिसकती है?',
    formula: 'i = 0° ⇒ r = 0°, e = 0°, d = 0 (no bending, no shift)',
  },
]

const INSPECT_HINTS: Record<TargetId, string> = {
  slab: 'Parallel-sided slab: opposite faces strictly parallel hone ke karan ray ki final direction nahi badalti.',
  normal1: 'Normal N₁N₁′ top face par exact 90° perpendicular line hai. Angle i aur r dono isi normal se measure hote hain.',
  incident: 'Incident ray air se glass ke point P₁ par aati hai aur normal ke saath angle of incidence i banati hai.',
  refracted: 'Refracted ray glass ke andar normal ki taraf mud jaati hai (r < i) kyunki glass optically denser hai.',
  normal2: 'Normal N₂N₂′ bottom face P₂ par 90° perpendicular hai, aur N₁N₁′ ke parallel hai.',
  emergent: 'Emergent ray glass se air mein normal se door bend hoti hai, isliye ∠e = ∠i aur yeh incident ray ke parallel hoti hai.',
  displacement: 'Lateral displacement d = t · sin(i − r) / cos r, jo extended incident ray aur emergent ray ke beech ka exact perpendicular distance hai.',
}

const EXAMPLE_STEPS = [
  'Given: i = 45°, refractive index n = 1.50 (glass), slab thickness t = 4.0 cm.',
  'Snell’s Law: sin r = sin 45° / 1.50 = 0.7071 / 1.50 ≈ 0.4714  ⇒  r ≈ 28.1°.',
  'Parallel faces par emergence: sin e = 1.50 × sin 28.1° = sin 45°  ⇒  e = 45° (= i).',
  'Lateral displacement: d = 4.0 × sin(45° − 28.1°) / cos(28.1°) = 4.0 × 0.2907 / 0.8821 ≈ 1.32 cm.',
]

const SVG_W = 520
const SVG_H = 360
const SLAB_X = 76
const SLAB_W = 368
const SLAB_TOP = 114
const SLAB_H = 118
const SLAB_BOT = SLAB_TOP + SLAB_H
const SLAB_THICKNESS_CM = 4.0
const P1_X = 204

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v))
}

function span(p: number, a: number, b: number): number {
  if (b <= a) return p >= a ? 1 : 0
  return clamp01((p - a) / (b - a))
}

function degToRad(d: number): number {
  return (d * Math.PI) / 180
}

function radToDeg(r: number): number {
  return (r * 180) / Math.PI
}

function arrowHead(tipX: number, tipY: number, dx: number, dy: number, size = 10): string {
  const len = Math.hypot(dx, dy) || 1
  const ux = dx / len
  const uy = dy / len
  const px = -uy
  const py = ux
  const bx = tipX - ux * size
  const by = tipY - uy * size
  return `M ${(bx + px * size * 0.55).toFixed(1)} ${(by + py * size * 0.55).toFixed(1)} L ${tipX.toFixed(1)} ${tipY.toFixed(1)} L ${(bx - px * size * 0.55).toFixed(1)} ${(by - py * size * 0.55).toFixed(1)}`
}

function angleWedge(cx: number, cy: number, r: number, startRad: number, endRad: number): string {
  const x1 = cx + r * Math.cos(startRad)
  const y1 = cy + r * Math.sin(startRad)
  const x2 = cx + r * Math.cos(endRad)
  const y2 = cy + r * Math.sin(endRad)
  const sweep = endRad >= startRad ? 1 : 0
  return `M ${cx.toFixed(1)} ${cy.toFixed(1)} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 ${sweep} ${x2.toFixed(1)} ${y2.toFixed(1)} Z`
}

function computeSlabGeometry(angleDeg: number, n: number) {
  const iDeg = Math.max(0, Math.min(75, angleDeg))
  const iRad = degToRad(iDeg)
  const sinR = Math.min(0.9999, Math.sin(iRad) / n)
  const rRad = Math.asin(sinR)
  const rDeg = radToDeg(rRad)
  const eDeg = iDeg
  const dCm = iDeg < 0.01 ? 0 : (SLAB_THICKNESS_CM * Math.sin(iRad - rRad)) / Math.cos(rRad)

  // Unit direction vector of incident & emergent rays (pointing down-right)
  const ux = Math.sin(iRad)
  const uy = Math.cos(iRad)

  // Incident ray starts above the slab and hits P1(P1_X, SLAB_TOP)
  const topLen = Math.min(106, (SLAB_TOP - 20) / Math.max(uy, 0.25))
  const p1 = {x: P1_X, y: SLAB_TOP}
  const incStart = {x: p1.x - topLen * ux, y: p1.y - topLen * uy}
  const incMid = {x: (incStart.x + p1.x) / 2, y: (incStart.y + p1.y) / 2}

  // Refracted ray travels from P1 to P2 on SLAB_BOT
  const p2 = {x: p1.x + SLAB_H * Math.tan(rRad), y: SLAB_BOT}
  const refMid = {x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2}

  // Emergent ray exits P2 parallel to incident ray
  const botLen = Math.min(112, (SVG_H - 22 - SLAB_BOT) / Math.max(uy, 0.25))
  const emEnd = {x: p2.x + botLen * ux, y: p2.y + botLen * uy}
  const emMid = {x: (p2.x + emEnd.x) / 2, y: (p2.y + emEnd.y) / 2}

  // Extended incident ray continues straight from P1 along (ux, uy) to bottom edge
  const extLen = (emEnd.y - p1.y) / Math.max(uy, 0.25)
  const extEnd = {x: p1.x + extLen * ux, y: p1.y + extLen * uy}

  // Exact perpendicular lateral displacement segment from Q on emergent ray to F on extended incident ray
  const qDist = botLen * 0.62
  const dispQ = {x: p2.x + qDist * ux, y: p2.y + qDist * uy}
  const projS = (dispQ.x - p1.x) * ux + (dispQ.y - p1.y) * uy
  const dispF = {x: p1.x + projS * ux, y: p1.y + projS * uy}
  const dispMid = {x: (dispQ.x + dispF.x) / 2, y: (dispQ.y + dispF.y) / 2}

  // Right-angle corner marker at dispF
  const sq = 8
  const dx = dispQ.x - dispF.x
  const dy = dispQ.y - dispF.y
  const dLen = Math.hypot(dx, dy)
  let rightAnglePath = ''
  if (dLen > 12) {
    const nx = dx / dLen
    const ny = dy / dLen
    const a = {x: dispF.x + nx * sq, y: dispF.y + ny * sq}
    const b = {x: a.x - ux * sq, y: a.y - uy * sq}
    const c = {x: dispF.x - ux * sq, y: dispF.y - uy * sq}
    rightAnglePath = `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} L ${b.x.toFixed(1)} ${b.y.toFixed(1)} L ${c.x.toFixed(1)} ${c.y.toFixed(1)}`
  }

  // Angle arcs (measured from normals!)
  // Normal 1 upper ray is -PI/2; incident ray leaves P1 at (-PI/2 - iRad)
  const arcI = iDeg >= 4 ? angleWedge(p1.x, p1.y, 40, -Math.PI / 2 - iRad, -Math.PI / 2) : ''
  // Normal 1 lower ray is +PI/2; refracted ray leaves P1 at (+PI/2 - rRad)
  const arcR = rDeg >= 3 ? angleWedge(p1.x, p1.y, 40, Math.PI / 2 - rRad, Math.PI / 2) : ''
  // Normal 2 lower ray is +PI/2; emergent ray leaves P2 at (+PI/2 - iRad)
  const arcE = iDeg >= 4 ? angleWedge(p2.x, p2.y, 40, Math.PI / 2 - iRad, Math.PI / 2) : ''

  return {
    iDeg,
    rDeg,
    eDeg,
    dCm,
    ux,
    uy,
    p1,
    p2,
    incStart,
    incMid,
    refMid,
    emEnd,
    emMid,
    extEnd,
    dispQ,
    dispF,
    dispMid,
    dLen,
    rightAnglePath,
    arcI,
    arcR,
    arcE,
    iRad,
    rRad,
  }
}

export default function Refraction({onBack}: RefractionProps) {
  const [stage, setStage] = useState<StageId>('lesson')
  const [angleDeg, setAngleDeg] = useState(45)
  const [nIndex, setNIndex] = useState(1.5)

  // Timed lesson playback state
  const [started, setStarted] = useState(false)
  const [stepIdx, setStepIdx] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const progressRef = useRef(0)
  const [selectedTarget, setSelectedTarget] = useState<TargetId | null>(null)
  const [completedStages, setCompletedStages] = useState<Record<StageId, boolean>>({
    lesson: false,
    predict: false,
    example: false,
    check: false,
    transfer: false,
  })

  // Predict state
  const [predictChoice, setPredictChoice] = useState<string | null>(null)

  // Worked example step state
  const [exampleStep, setExampleStep] = useState(0)

  // Adaptive check state
  const [checkQ, setCheckQ] = useState(0)
  const [checkPick, setCheckPick] = useState<string | null>(null)
  const [checkFeedback, setCheckFeedback] = useState<{tone: 'ok' | 'hint'; text: string} | null>(null)
  const [needsRemedial, setNeedsRemedial] = useState(false)
  const [remedialDone, setRemedialDone] = useState(false)
  const [remedialPick, setRemedialPick] = useState<string | null>(null)

  // Transfer state
  const [transferPick, setTransferPick] = useState<string | null>(null)
  const [transferFeedback, setTransferFeedback] = useState<{tone: 'ok' | 'hint'; text: string} | null>(null)

  const currentStep = LESSON_STEPS[stepIdx]
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    const box = panel.current
    if (!box) return
    // Keep the diagram stationary when the response adds a follow-up question.
    const follow = box.querySelector<HTMLElement>('.rf-mini-remedial, .rf-feedback')
    box.scrollTop = follow || exampleStep && stage === 'example' ? box.scrollHeight : 0
  }, [stage, stepIdx, exampleStep, checkQ, checkFeedback, transferFeedback, predictChoice, remedialPick])

  // Synchronized requestAnimationFrame clock for timed Hinglish steps
  useEffect(() => {
    if (stage !== 'lesson' || !started || !playing) return
    let raf = 0
    let last = performance.now()
    const duration = LESSON_STEPS[stepIdx].durationMs

    const tick = (now: number) => {
      const dt = Math.max(0, now - last)
      last = now
      const next = Math.min(1, progressRef.current + dt / duration)
      progressRef.current = next
      setProgress(next)
      if (next >= 1) {
        if (stepIdx < LESSON_STEPS.length - 1) {
          progressRef.current = 0
          setProgress(0)
          setStepIdx(s => s + 1)
        } else {
          setPlaying(false)
          setCompletedStages(prev => ({...prev, lesson: true}))
        }
        return
      }
      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [stage, started, playing, stepIdx])

  const startLesson = useCallback(() => {
    setStage('lesson')
    setStarted(true)
    setPredictChoice(null)
    setExampleStep(0)
    setCheckQ(0)
    setCheckFeedback(null)
    setCheckPick(null)
    setNeedsRemedial(false)
    setRemedialPick(null)
    setRemedialDone(false)
    setTransferPick(null)
    setTransferFeedback(null)
    setCompletedStages({lesson:false, predict:false, example:false, check:false, transfer:false})
    setAngleDeg(45)
    setNIndex(1.5)
    setStepIdx(0)
    progressRef.current = 0
    setProgress(0)
    setSelectedTarget(null)
    setPlaying(true)
  }, [])

  const togglePlay = useCallback(() => {
    if (!started) {
      startLesson()
      return
    }
    if (progressRef.current >= 1 && stepIdx === LESSON_STEPS.length - 1) {
      startLesson()
      return
    }
    setSelectedTarget(null)
    setPlaying(p => !p)
  }, [started, startLesson, stepIdx])

  const replayStep = useCallback(() => {
    setStarted(true)
    setSelectedTarget(null)
    progressRef.current = 0
    setProgress(0)
    setPlaying(true)
  }, [])

  const goStep = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(LESSON_STEPS.length - 1, idx))
    setStarted(true)
    setSelectedTarget(null)
    if (clamped < 5) { setAngleDeg(45); setNIndex(1.5) }
    setStepIdx(clamped)
    progressRef.current = 0
    setProgress(0)
    setPlaying(true)
  }, [])

  const switchStage = useCallback((next: StageId) => {
    setPlaying(false)
    setSelectedTarget(null)
    setStage(next)
    if (next === 'lesson') {
      setAngleDeg(45)
      setNIndex(1.5)
    } else if (next === 'predict') {
      setAngleDeg(50)
      setNIndex(1.5)
    } else if (next === 'example') {
      setAngleDeg(45)
      setNIndex(1.5)
      setExampleStep(0)
    } else if (next === 'check') {
      setAngleDeg(60)
      setNIndex(1.5)
    } else if (next === 'transfer') {
      setAngleDeg(0)
      setNIndex(1.5)
    }
  }, [])

  const handlePoint = useCallback((id: TargetId) => {
    setPlaying(false)
    setSelectedTarget(id)
  }, [])

  const handleKey = (e: KeyboardEvent<SVGGElement>, id: TargetId) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      handlePoint(id)
    }
  }

  // Geometry computed purely from angleDeg & nIndex (zero external dependencies)
  const geo = useMemo(() => computeSlabGeometry(angleDeg, nIndex), [angleDeg, nIndex])

  // Determine progressive draw factors for every ray/normal/displacement based on active stage & stepProgress
  const p = started ? progress : 0
  const inLesson = stage === 'lesson'
  const hideEmergent = stage === 'predict' && !predictChoice
  const hideAnswerMetrics =
    (stage === 'predict' && !predictChoice) ||
    (stage === 'check' && checkQ === 0 && checkFeedback?.tone !== 'ok') ||
    (stage === 'transfer' && transferFeedback?.tone !== 'ok')

  const normal1T = !inLesson ? 1 : !started ? 0.35 : stepIdx === 0 ? span(p, 0.1, 0.9) : 1
  const incT = !inLesson ? 1 : !started ? 0 : stepIdx < 1 ? 0 : stepIdx === 1 ? span(p, 0.08, 0.92) : 1
  const refT = !inLesson ? 1 : !started ? 0 : stepIdx < 2 ? 0 : stepIdx === 2 ? span(p, 0.08, 0.92) : 1
  const normal2T = !inLesson
    ? 1
    : !started
      ? 0
      : stepIdx < 3
        ? 0
        : stepIdx === 3
          ? span(p, 0.05, 0.4)
          : 1
  const emT = hideEmergent
    ? 0
    : !inLesson
      ? 1
      : !started
        ? 0
        : stepIdx < 3
          ? 0
          : stepIdx === 3
            ? span(p, 0.35, 0.95)
            : 1
  const dispT = hideEmergent
    ? 0
    : !inLesson
      ? 1
      : !started
        ? 0
        : stepIdx < 4
          ? 0
          : stepIdx === 4
            ? span(p, 0.1, 0.95)
            : 1

  // Live animated points for progressive rays
  const incTip = {
    x: geo.incStart.x + (geo.p1.x - geo.incStart.x) * incT,
    y: geo.incStart.y + (geo.p1.y - geo.incStart.y) * incT,
  }
  const refTip = {
    x: geo.p1.x + (geo.p2.x - geo.p1.x) * refT,
    y: geo.p1.y + (geo.p2.y - geo.p1.y) * refT,
  }
  const emTip = {
    x: geo.p2.x + (geo.emEnd.x - geo.p2.x) * emT,
    y: geo.p2.y + (geo.emEnd.y - geo.p2.y) * emT,
  }
  const extTip = {
    x: geo.p1.x + (geo.extEnd.x - geo.p1.x) * span(dispT, 0, 0.55),
    y: geo.p1.y + (geo.extEnd.y - geo.p1.y) * span(dispT, 0, 0.55),
  }
  const dispLineT = span(dispT, 0.5, 1)

  // Teacher pointer follows active drawing tip or snaps to learner-selected target
  const targetCoords: Record<TargetId, {x: number; y: number}> = {
    slab: {x: SLAB_X + 54, y: SLAB_TOP + SLAB_H / 2},
    normal1: {x: geo.p1.x, y: SLAB_TOP - 42},
    incident: geo.incMid,
    refracted: geo.refMid,
    normal2: {x: geo.p2.x, y: SLAB_BOT + 44},
    emergent: geo.emMid,
    displacement: geo.dispMid,
  }

  let pointerPt: {x: number; y: number} | null = null
  if (selectedTarget) {
    pointerPt = targetCoords[selectedTarget]
  } else if (inLesson && started) {
    if (stepIdx === 0) pointerPt = {x: geo.p1.x, y: SLAB_TOP - 76 + 132 * normal1T}
    else if (stepIdx === 1) pointerPt = incTip
    else if (stepIdx === 2) pointerPt = refTip
    else if (stepIdx === 3) pointerPt = p < 0.38 ? {x: geo.p2.x, y: SLAB_BOT - 40 + 115 * normal2T} : emTip
    else if (stepIdx === 4) pointerPt = dispT < 0.55 ? extTip : geo.dispMid
    else pointerPt = geo.emMid
  }

  // Handlers for Predict, Adaptive Check, and Transfer
  function submitPredict(choice: string) {
    setPredictChoice(choice)
    setCompletedStages(prev => ({...prev, predict: true}))
  }

  function submitCheck(choice: string) {
    setCheckPick(choice)
    if (checkQ === 0) {
      if (choice === '60') {
        setCheckFeedback({
          tone: 'ok',
          text: 'Bilkul sahi! Surface ke saath 30° ka matlab normal se i = 90° − 30° = 60°. Rectangular glass slab mein e = i hota hai, isliye e = 60°.',
        })
        setNeedsRemedial(false)
      } else if (choice === '30') {
        setSelectedTarget('normal1')
        setNeedsRemedial(true)
        setRemedialDone(false)
        setRemedialPick(null)
        setCheckFeedback({
          tone: 'hint',
          text: 'Ruko! 30° glass surface se angle hai, normal se nahi. Normal surface par 90° hota hai. Pehle neeche chhota warmup solve karo, phir retry karo!',
        })
      } else {
        setSelectedTarget('emergent')
        setCheckFeedback({
          tone: 'hint',
          text: '35.3° glass ke andar ka angle of refraction (r) hai. Air mein bahar nikalte waqt ray wapas normal se door bend hoti hai, toh e = i hoga!',
        })
      }
    } else {
      if (choice === 'increases') {
        setCheckFeedback({
          tone: 'ok',
          text: 'Shabaash! Formula d = t · sin(i − r) / cos r ke mutabik i badhne par lateral displacement d badhta hai. Lesson ke last step mein 30° aur 60° compare karo.',
        })
        setCompletedStages(prev => ({...prev, check: true}))
      } else {
        setSelectedTarget('displacement')
        setAngleDeg(60)
        setCheckFeedback({
          tone: 'hint',
          text: 'Diagram mein golden perpendicular segment d dekho: i = 30° par d ≈ 0.78 cm hai, aur i = 60° par d ≈ 2.05 cm ho jaata hai. Ab phir se chuno!',
        })
      }
    }
  }

  function submitTransfer(choice: string) {
    setTransferPick(choice)
    setAngleDeg(0)
    if (choice === 'zero') {
      setTransferFeedback({
        tone: 'ok',
        text: 'Zabardast! Normal incidence (i = 0°) par sin r = sin 0° / n = 0 ⇒ r = 0°, e = 0° aur lateral displacement d = 0. Ray bina mude seedhi nikal jaati hai (lekin glass mein speed kam hoti hai).',
      })
      setCompletedStages(prev => ({...prev, transfer: true}))
    } else {
      setSelectedTarget('normal1')
      setTransferFeedback({
        tone: 'hint',
        text: 'Socho: ray normal ke along (i = 0°) aa rahi hai. Snell’s Law mein sin 0° = 0 rakho — kya ray bend hogi ya seedhi jayegi?',
      })
    }
  }

  return (
    <div className="rf-page" data-stage={stage}>
      <header className="rf-header">
        <div className="rf-header-left">
          <button type="button" className="rf-back" onClick={onBack}>
            ‹ Back
          </button>
          <div className="rf-title-wrap">
            <div className="rf-kicker">Class 10 Science · Light — Refraction</div>
            <h1 className="rf-title">Light through a glass slab</h1>
          </div>
        </div>

        <nav className="rf-tabs" role="tablist" aria-label="Lesson stages">
          {(
            [
              ['lesson', 'Lesson'],
              ['predict', 'Predict'],
              ['example', 'Example'],
              ['check', 'Check'],
              ['transfer', 'Transfer'],
            ] as Array<[StageId, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              className="rf-tab"
              aria-selected={stage === id}
              data-done={completedStages[id] ? 'true' : 'false'}
              onClick={() => switchStage(id)}
            >
              {completedStages[id] ? '✓ ' : ''}
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="rf-main">
        {/* Left: Interactive synchronized SVG board */}
        <section className="rf-board-col" aria-label="Interactive glass slab ray diagram">
          <div className="rf-board-frame">
            <div className="rf-board-top">
              <span>Snell’s Law Ray Board (n = {nIndex.toFixed(2)}, t = {SLAB_THICKNESS_CM.toFixed(1)} cm)</span>
              <span className="rf-status-pill">
                {stage === 'lesson'
                  ? !started
                    ? 'Ready'
                    : playing
                      ? `Playing · Step ${stepIdx + 1}/6`
                      : 'Paused'
                  : stage.toUpperCase()}
              </span>
            </div>

            <svg
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              className="rf-svg"
              role="group"
              aria-label="Refraction of light through a rectangular glass slab"
            >
              {/* Medium labels */}
              <text x={20} y={26} className="rf-svg-soft">AIR (Rarer, n₁ = 1.00)</text>
              <text x={20} y={SVG_H - 12} className="rf-svg-soft">AIR (Rarer, n₁ = 1.00)</text>

              {/* Glass Slab */}
              <g
                role="button"
                tabIndex={0}
                className="rf-target"
                data-target="slab"
                aria-label="Rectangular glass slab"
                onClick={() => handlePoint('slab')}
                onKeyDown={e => handleKey(e, 'slab')}
              >
                <rect x={SLAB_X} y={SLAB_TOP} width={SLAB_W} height={SLAB_H} rx={4} className="rf-slab-fill"/>
                <line x1={SLAB_X} y1={SLAB_TOP} x2={SLAB_X + SLAB_W} y2={SLAB_TOP} className="rf-slab-edge"/>
                <line x1={SLAB_X} y1={SLAB_BOT} x2={SLAB_X + SLAB_W} y2={SLAB_BOT} className="rf-slab-edge"/>
                <text x={SLAB_X + 12} y={SLAB_TOP + 22} className="rf-svg-label">
                  SLAB (n = {nIndex.toFixed(2)})
                </text>
              </g>

              {/* Normal 1 at P1 */}
              {normal1T > 0.01 && (
                <g
                  role="button"
                  tabIndex={0}
                  className="rf-target"
                  data-target="normal1"
                  aria-label="First normal line perpendicular to the top face"
                  onClick={() => handlePoint('normal1')}
                  onKeyDown={e => handleKey(e, 'normal1')}
                >
                  <line x1={geo.p1.x} y1={SLAB_TOP - 82} x2={geo.p1.x} y2={SLAB_TOP + 82} strokeWidth={24} className="rf-hit"/>
                  <line
                    x1={geo.p1.x}
                    y1={SLAB_TOP - 82}
                    x2={geo.p1.x}
                    y2={SLAB_TOP - 82 + 164 * normal1T}
                    className="rf-normal"
                  />
                  {/* 90° box at P1 */}
                  <path
                    d={`M ${geo.p1.x + 10} ${SLAB_TOP} L ${geo.p1.x + 10} ${SLAB_TOP - 10} L ${geo.p1.x} ${SLAB_TOP - 10}`}
                    fill="none"
                    stroke="#4d5665"
                    strokeWidth={1.4}
                  />
                  <text x={geo.p1.x + 8} y={SLAB_TOP - 72} className="rf-svg-soft">N₁</text>
                  <text x={geo.p1.x - 20} y={SLAB_TOP + 76} className="rf-svg-soft">N₁′</text>
                </g>
              )}

              {/* Angle of incidence arc */}
              {incT > 0.72 && geo.arcI && (
                <g aria-hidden="true">
                  <path d={geo.arcI} className="rf-arc-i"/>
                  <text
                    x={geo.p1.x - 28 * Math.sin(geo.iRad / 2) - 18}
                    y={geo.p1.y - 46 * Math.cos(geo.iRad / 2)}
                    className="rf-svg-label"
                  >
                    i = {stage === 'check' && hideAnswerMetrics ? '?' : geo.iDeg + '°'}
                  </text>
                </g>
              )}

              {/* Incident Ray */}
              {incT > 0.01 && (
                <g
                  role="button"
                  tabIndex={0}
                  className="rf-target"
                  data-target="incident"
                  aria-label="Incident ray entering the glass slab"
                  onClick={() => handlePoint('incident')}
                  onKeyDown={e => handleKey(e, 'incident')}
                >
                  <line x1={geo.incStart.x} y1={geo.incStart.y} x2={geo.p1.x} y2={geo.p1.y} strokeWidth={24} className="rf-hit"/>
                  <line x1={geo.incStart.x} y1={geo.incStart.y} x2={incTip.x} y2={incTip.y} className="rf-ray-incident"/>
                  {incT > 0.55 && (
                    <path d={arrowHead(geo.incMid.x, geo.incMid.y, geo.ux, geo.uy)} fill="none" stroke="#192f52" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"/>
                  )}
                  <text x={Math.max(18, geo.incStart.x - 44)} y={Math.max(46, geo.incStart.y + 8)} className="rf-svg-label">
                    Incident
                  </text>
                </g>
              )}

              {/* Angle of refraction arc */}
              {refT > 0.72 && geo.arcR && (
                <g aria-hidden="true">
                  <path d={geo.arcR} className="rf-arc-r"/>
                  <text
                    x={geo.p1.x + 36 * Math.sin(geo.rRad / 2) + 8}
                    y={geo.p1.y + 52 * Math.cos(geo.rRad / 2)}
                    className="rf-svg-teal"
                  >
                    r = {hideAnswerMetrics ? '?' : `${geo.rDeg.toFixed(1)}°`}
                  </text>
                </g>
              )}

              {/* Refracted Ray inside glass */}
              {refT > 0.01 && (
                <g
                  role="button"
                  tabIndex={0}
                  className="rf-target"
                  data-target="refracted"
                  aria-label="Refracted ray bending towards the normal inside glass"
                  onClick={() => handlePoint('refracted')}
                  onKeyDown={e => handleKey(e, 'refracted')}
                >
                  <line x1={geo.p1.x} y1={geo.p1.y} x2={geo.p2.x} y2={geo.p2.y} strokeWidth={24} className="rf-hit"/>
                  <line x1={geo.p1.x} y1={geo.p1.y} x2={refTip.x} y2={refTip.y} className="rf-ray-refracted"/>
                  {refT > 0.55 && (
                    <path
                      d={arrowHead(geo.refMid.x, geo.refMid.y, geo.p2.x - geo.p1.x, geo.p2.y - geo.p1.y)}
                      fill="none"
                      stroke="#17543e"
                      strokeWidth={2.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                </g>
              )}

              {/* Normal 2 at P2 */}
              {normal2T > 0.01 && (
                <g
                  role="button"
                  tabIndex={0}
                  className="rf-target"
                  data-target="normal2"
                  aria-label="Second normal line at the bottom face"
                  onClick={() => handlePoint('normal2')}
                  onKeyDown={e => handleKey(e, 'normal2')}
                >
                  <line x1={geo.p2.x} y1={SLAB_BOT - 58} x2={geo.p2.x} y2={SLAB_BOT + 96} strokeWidth={24} className="rf-hit"/>
                  <line
                    x1={geo.p2.x}
                    y1={SLAB_BOT - 58}
                    x2={geo.p2.x}
                    y2={SLAB_BOT - 58 + 154 * normal2T}
                    className="rf-normal"
                  />
                  <text x={geo.p2.x - 22} y={SLAB_BOT + 90} className="rf-svg-soft">N₂′</text>
                </g>
              )}

              {/* Extended incident ray & Lateral displacement */}
              {dispT > 0.02 && (
                <g
                  role="button"
                  tabIndex={0}
                  className="rf-target"
                  data-target="displacement"
                  aria-label="Lateral displacement between extended incident ray and emergent ray"
                  onClick={() => handlePoint('displacement')}
                  onKeyDown={e => handleKey(e, 'displacement')}
                >
                  <line x1={geo.p1.x} y1={geo.p1.y} x2={extTip.x} y2={extTip.y} className="rf-ray-extended"/>
                  {dispLineT > 0.02 && geo.dLen > 3 && (
                    <>
                      <line
                        x1={geo.dispQ.x}
                        y1={geo.dispQ.y}
                        x2={geo.dispQ.x + (geo.dispF.x - geo.dispQ.x) * dispLineT}
                        y2={geo.dispQ.y + (geo.dispF.y - geo.dispQ.y) * dispLineT}
                        strokeWidth={22}
                        className="rf-hit"
                      />
                      <line
                        x1={geo.dispQ.x}
                        y1={geo.dispQ.y}
                        x2={geo.dispQ.x + (geo.dispF.x - geo.dispQ.x) * dispLineT}
                        y2={geo.dispQ.y + (geo.dispF.y - geo.dispQ.y) * dispLineT}
                        className="rf-disp-line"
                      />
                      {dispLineT > 0.7 && geo.rightAnglePath && (
                        <path d={geo.rightAnglePath} fill="none" stroke="#cf9f42" strokeWidth={1.6}/>
                      )}
                      {dispLineT > 0.75 && (
                        <g>
                          <rect
                            x={Math.min(SVG_W - 92, geo.dispF.x + 8)}
                            y={geo.dispMid.y - 12}
                            width={84}
                            height={22}
                            rx={6}
                            className="rf-svg-pill-gold"
                          />
                          <text
                            x={Math.min(SVG_W - 50, geo.dispF.x + 50)}
                            y={geo.dispMid.y + 3}
                            textAnchor="middle"
                            className="rf-svg-label"
                          >
                            d = {hideAnswerMetrics ? '?' : `${geo.dCm.toFixed(2)}cm`}
                          </text>
                        </g>
                      )}
                    </>
                  )}
                </g>
              )}

              {/* Angle of emergence arc */}
              {emT > 0.72 && geo.arcE && (
                <g aria-hidden="true">
                  <path d={geo.arcE} className="rf-arc-e"/>
                  <text
                    x={geo.p2.x + 30 * Math.sin(geo.iRad / 2) + 6}
                    y={geo.p2.y + 52 * Math.cos(geo.iRad / 2)}
                    className="rf-svg-accent"
                  >
                    e = {hideAnswerMetrics ? '?' : `${geo.eDeg}°`}
                  </text>
                </g>
              )}

              {/* Emergent Ray */}
              {emT > 0.01 && (
                <g
                  role="button"
                  tabIndex={0}
                  className="rf-target"
                  data-target="emergent"
                  aria-label="Emergent ray leaving the bottom face parallel to the incident ray"
                  onClick={() => handlePoint('emergent')}
                  onKeyDown={e => handleKey(e, 'emergent')}
                >
                  <line x1={geo.p2.x} y1={geo.p2.y} x2={geo.emEnd.x} y2={geo.emEnd.y} strokeWidth={24} className="rf-hit"/>
                  <line x1={geo.p2.x} y1={geo.p2.y} x2={emTip.x} y2={emTip.y} className="rf-ray-emergent"/>
                  {emT > 0.55 && (
                    <path d={arrowHead(geo.emMid.x, geo.emMid.y, geo.ux, geo.uy)} fill="none" stroke="#ce4d24" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"/>
                  )}
                  <text x={Math.max(18, geo.p2.x - 76)} y={Math.min(SVG_H - 22, geo.emEnd.y - 6)} className="rf-svg-accent">
                    Emergent
                  </text>
                </g>
              )}

              {/* Contact points P1 & P2 */}
              <circle cx={geo.p1.x} cy={geo.p1.y} r={4.5} fill="#192f52" stroke="#fffdf5" strokeWidth={1.8}/>
              {refT > 0.92 && <circle cx={geo.p2.x} cy={geo.p2.y} r={4.5} fill="#17543e" stroke="#fffdf5" strokeWidth={1.8}/>}

              {/* Synchronized teacher pointer */}
              {pointerPt && (
                <g transform={`translate(${pointerPt.x.toFixed(1)}, ${pointerPt.y.toFixed(1)})`} pointerEvents="none" aria-hidden="true">
                  <circle cx={0} cy={0} r={14} fill="rgba(255,210,126,0.3)" stroke="#cf9f42" strokeWidth={1.6}/>
                  <circle cx={0} cy={0} r={3.5} fill="#ffd27e" stroke="#192f52" strokeWidth={2}/>
                </g>
              )}
            </svg>
          </div>

          {/* Live Snell readout + adjustable angle & refractive index */}
          <div className="rf-controls-card" data-explore={inLesson && stepIdx === 5}>
            {(!inLesson || stepIdx === 5) && <div className="rf-metrics">
              <div className="rf-metric">
                <span>Incidence (i)</span>
                <strong>{stage === 'check' && hideAnswerMetrics ? '?' : geo.iDeg + '°'}</strong>
              </div>
              <div className="rf-metric" data-tone="teal">
                <span>Refraction (r)</span>
                <strong>{hideAnswerMetrics ? '?' : `${geo.rDeg.toFixed(1)}°`}</strong>
              </div>
              <div className="rf-metric" data-tone="accent">
                <span>Emergence (e)</span>
                <strong>{hideAnswerMetrics ? '?' : `${geo.eDeg}°`}</strong>
              </div>
              <div className="rf-metric">
                <span>Shift (d)</span>
                <strong>{hideAnswerMetrics ? '?' : `${geo.dCm.toFixed(2)} cm`}</strong>
              </div>
            </div>}

            {inLesson && stepIdx === 5 && <><div className="rf-slider-row">
              <label htmlFor="rf-angle-slider">Angle i: {angleDeg}°</label>
              <input
                id="rf-angle-slider"
                type="range"
                min={0}
                max={75}
                step={1}
                value={angleDeg}
                onChange={e => setAngleDeg(Number(e.target.value))}
              />
              <div className="rf-presets" role="group" aria-label="Angle presets">
                {[0, 30, 45, 60].map(deg => (
                  <button
                    key={deg}
                    type="button"
                    className="rf-chip"
                    aria-pressed={angleDeg === deg}
                    onClick={() => setAngleDeg(deg)}
                  >
                    {deg}°
                  </button>
                ))}
              </div>
            </div>

            <div className="rf-slider-row">
              <label>Medium n:</label>
              <div className="rf-presets" role="group" aria-label="Refractive index">
                {[
                  {label: 'Water', val: 1.33},
                  {label: 'Crown glass', val: 1.5},
                  {label: 'Flint glass', val: 1.65},
                ].map(m => (
                  <button
                    key={m.val}
                    type="button"
                    className="rf-chip"
                    aria-pressed={Math.abs(nIndex - m.val) < 0.01}
                    onClick={() => setNIndex(m.val)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div></>}

            {selectedTarget && inLesson && (
              <div className="rf-inspect-note" role="status">
                <strong>Board highlight:</strong> {INSPECT_HINTS[selectedTarget]}
              </div>
            )}
          </div>
        </section>

        {/* Right: Synchronized teaching & assessment panel */}
        <section ref={panel} className="rf-panel" aria-live="polite">
          {stage === 'lesson' && (
            <>
              <div className="rf-panel-head">
                <h2>{started ? currentStep.title : 'Rectangular Glass Slab'}</h2>
                <span className="rf-step-counter">
                  {started ? `Step ${stepIdx + 1} / ${LESSON_STEPS.length}` : '6 timed steps'}
                </span>
              </div>

              <div className="rf-progress-track" aria-hidden="true">
                <div
                  className="rf-progress-fill"
                  style={{
                    width: `${started ? (((stepIdx + progress) / LESSON_STEPS.length) * 100).toFixed(1) : 0}%`,
                  }}
                />
              </div>

              {!started ? (
                <>
                  <p className="rf-speech">
                    काँच की पट्टी से बाहर आते ही रोशनी की किरण किस तरफ़ जाएगी? क्या वो उसी रास्ते पर लौटेगी या थोड़ा खिसक जाएगी?
                  </p>
                  <div className="rf-actions">
                    <button type="button" className="rf-btn rf-btn-primary" onClick={startLesson}>
                      Start lesson
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="rf-speech">{currentStep.hinglish}</p>
                  {currentStep.formula && <div className="rf-formula-box">{currentStep.formula}</div>}

                  <div className="rf-actions">
                    <button type="button" className="rf-btn rf-btn-primary" onClick={togglePlay}>
                      {playing ? 'Pause' : progress >= 1 && stepIdx === LESSON_STEPS.length - 1 ? 'Replay lesson' : 'Resume'}
                    </button>
                    <button type="button" className="rf-btn" onClick={replayStep}>
                      Replay step
                    </button>
                    {stepIdx > 0 && (
                      <button type="button" className="rf-btn" onClick={() => goStep(stepIdx - 1)}>
                        ← Prev
                      </button>
                    )}
                    {stepIdx < LESSON_STEPS.length - 1 ? (
                      <button type="button" className="rf-btn" onClick={() => goStep(stepIdx + 1)}>
                        Next step →
                      </button>
                    ) : (
                      <button type="button" className="rf-btn rf-btn-teal" onClick={() => switchStage('predict')}>
                        Try Prediction →
                      </button>
                    )}
                  </div>
                </>
              )}
            </>
          )}

          {stage === 'predict' && (
            <>
              <div className="rf-panel-head">
                <h2>Predict before reveal</h2>
                <span className="rf-step-counter">i = {angleDeg}°</span>
              </div>
              <p className="rf-speech">
                Light glass (n = 1.50) se wapas air (n = 1.00) mein nikalne wali hai. Emergent ray kis taraf bend hogi aur uski direction incident ray ke comparison mein kaisi hogi?
              </p>
              <div className="rf-choices">
                {[
                  {id: 'away-parallel', label: 'Normal se door bend hogi, aur incident ray ke parallel (e = i) niklegi'},
                  {id: 'towards', label: 'Normal ki taraf aur zyada bend hogi (e < r)'},
                  {id: 'straight', label: 'Bina bend hue seedhi refracted ray ke direction mein chali jayegi'},
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    className="rf-choice"
                    data-state={
                      !predictChoice ? undefined : opt.id === 'away-parallel' ? 'correct' : predictChoice === opt.id ? 'wrong' : undefined
                    }
                    onClick={() => submitPredict(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {predictChoice && (
                <div className="rf-feedback" data-tone={predictChoice === 'away-parallel' ? 'ok' : 'hint'} role="status">
                  {predictChoice === 'away-parallel'
                    ? 'Exact prediction! Denser se rarer medium mein ray normal se door mudti hai, aur parallel faces hone ki wajah se exact e = i par parallel nikalti hai.'
                    : 'Board par ab emergent ray dekho! Denser (glass) se rarer (air) mein light fast hoti hai aur normal se door bend hoti hai, isliye e = i aur ray parallel ho jaati hai.'}
                </div>
              )}

              {predictChoice && (
                <div className="rf-actions">
                  <button type="button" className="rf-btn rf-btn-teal" onClick={() => switchStage('example')}>
                    Worked Example →
                  </button>
                </div>
              )}
            </>
          )}

          {stage === 'example' && (
            <>
              <div className="rf-panel-head">
                <h2>Worked Example (i = 45°)</h2>
                <span className="rf-step-counter">
                  Step {exampleStep + 1} / {EXAMPLE_STEPS.length}
                </span>
              </div>
              <p className="rf-speech">
                Ek light ray 4.0 cm thick glass slab (n = 1.50) par i = 45° se girti hai. Chalo step-by-step r, e aur lateral displacement d nikaalte hain.
              </p>
              <ol className="rf-steps-list">
                {EXAMPLE_STEPS.slice(0, exampleStep + 1).map((line, idx) => (
                  <li key={idx} aria-current={idx === exampleStep ? 'step' : undefined}>
                    {line}
                  </li>
                ))}
              </ol>
              <div className="rf-actions">
                {exampleStep < EXAMPLE_STEPS.length - 1 ? (
                  <button
                    type="button"
                    className="rf-btn rf-btn-primary"
                    onClick={() => {
                      const next = exampleStep + 1
                      setExampleStep(next)
                      if (next === EXAMPLE_STEPS.length - 1) {
                        setCompletedStages(prev => ({...prev, example: true}))
                      }
                    }}
                  >
                    Next calculation step →
                  </button>
                ) : (
                  <button type="button" className="rf-btn rf-btn-teal" onClick={() => switchStage('check')}>
                    Go to Adaptive Check →
                  </button>
                )}
              </div>
            </>
          )}

          {stage === 'check' && (
            <>
              <div className="rf-panel-head">
                <h2>Adaptive Check</h2>
                <span className="rf-step-counter">Question {checkQ + 1} / 2</span>
              </div>

              {checkQ === 0 ? (
                <>
                  <p className="rf-speech">
                    Ek incident ray rectangular glass slab (n = 1.50) ke top <strong>surface ke saath 30°</strong> angle banati hai. Angle of emergence e kitna hoga?
                  </p>
                  <div className="rf-choices">
                    {[
                      {id: '30', label: '30°'},
                      {id: '60', label: '60°'},
                      {id: '35.3', label: '35.3°'},
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        className="rf-choice"
                        data-state={
                          checkPick !== opt.id
                            ? undefined
                            : opt.id === '60'
                              ? 'correct'
                              : 'wrong'
                        }
                        onClick={() => submitCheck(opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {needsRemedial && !remedialDone && (
                    <div className="rf-mini-remedial">
                      <strong>Quick warmup (Normal vs Surface):</strong> Agar ray surface se 50° banati hai, toh normal se angle of incidence i kitna hoga?
                      <div className="rf-presets">
                        {['50°', '40°', '90°'].map(ans => (
                          <button
                            key={ans}
                            type="button"
                            className="rf-chip"
                            aria-pressed={remedialPick === ans}
                            onClick={() => {
                              setRemedialPick(ans)
                              if (ans === '40°') setRemedialDone(true)
                            }}
                          >
                            {ans}
                          </button>
                        ))}
                      </div>
                      {remedialPick && remedialPick !== '40°' && (
                        <small>Hint: Normal aur surface ke beech 90° hota hai, toh i = 90° − 50°.</small>
                      )}
                    </div>
                  )}

                  {remedialDone && checkFeedback?.tone !== 'ok' && (
                    <div className="rf-feedback" data-tone="ok" role="status">
                      Sahi! 90° − 50° = 40°. Ab upar wale sawaal mein 30° surface angle ke liye e chuno!
                    </div>
                  )}
                </>
              ) : (
                <>
                  <p className="rf-speech">
                    Agar hum angle of incidence i ko 30° se badha kar 60° kar dein (same glass slab), toh lateral displacement d par kya asar padega?
                  </p>
                  <div className="rf-choices">
                    {[
                      {id: 'increases', label: 'Lateral displacement d badhega (Increases)'},
                      {id: 'same', label: 'Same rahega kyunki slab ki thickness nahi badli'},
                      {id: 'decreases', label: 'Kam ho jayega (Decreases)'},
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        className="rf-choice"
                        data-state={
                          checkPick !== opt.id
                            ? undefined
                            : opt.id === 'increases'
                              ? 'correct'
                              : 'wrong'
                        }
                        onClick={() => submitCheck(opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {checkFeedback && (
                <div className="rf-feedback" data-tone={checkFeedback.tone} role="status">
                  {checkFeedback.text}
                </div>
              )}

              {checkFeedback?.tone === 'ok' && (
                <div className="rf-actions">
                  {checkQ === 0 ? (
                    <button
                      type="button"
                      className="rf-btn rf-btn-primary"
                      onClick={() => {
                        setCheckQ(1)
                        setCheckPick(null)
                        setCheckFeedback(null)
                        setAngleDeg(30)
                      }}
                    >
                      Next question →
                    </button>
                  ) : (
                    <button type="button" className="rf-btn rf-btn-teal" onClick={() => switchStage('transfer')}>
                      Try Transfer Problem →
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {stage === 'transfer' && (
            <>
              <div className="rf-panel-head">
                <h2>Transfer · Normal Incidence</h2>
                <span className="rf-step-counter">New scenario</span>
              </div>
              <p className="rf-speech">
                Ab ek nayi situation: light ray glass slab par bilkul seedhi (perpendicular, along the normal, i = 0°) girti hai. Angle r, angle e aur lateral displacement d kya honge?
              </p>
              <div className="rf-choices">
                {[
                  {id: 'zero', label: 'r = 0°, e = 0°, d = 0 (ray bina bend hue seedhi nikal jayegi)'},
                  {id: 'ninety', label: 'r = 90°, e = 90°, ray surface ke along chali jayegi'},
                  {id: 'shifted', label: 'r = 0°, lekin glass ki wajah se lateral displacement d > 0 hoga'},
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    className="rf-choice"
                    data-state={
                      transferPick !== opt.id
                        ? undefined
                        : opt.id === 'zero'
                          ? 'correct'
                          : 'wrong'
                    }
                    onClick={() => submitTransfer(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {transferFeedback && (
                <div className="rf-feedback" data-tone={transferFeedback.tone} role="status">
                  {transferFeedback.text}
                </div>
              )}

              {completedStages.transfer && (
                <div className="rf-actions">
                  <button type="button" className="rf-btn rf-btn-primary" onClick={startLesson}>
                    Replay full lesson
                  </button>
                  <button type="button" className="rf-btn" onClick={onBack}>
                    ‹ Back to Science
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  )
}
