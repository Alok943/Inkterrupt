import {useGuide} from './useGuide'
import {useEffect,useReducer,useRef,useState} from 'react'
import {advance,challenge,correctSpeed,depart,distance,initial,predictions,stop,type Prediction} from './motion'

type Phase = 'observe' | 'predict' | 'test' | 'challenge' | 'feedback'

const PREDICTION_META: Record<Prediction, {endMetres:number, shortLabel:string, labelY:number}> = {
  Rises: {endMetres:80, shortLabel:'Sketch: rises', labelY:36},
  'Stays flat': {endMetres:60, shortLabel:'Sketch: stays flat', labelY:60},
  Falls: {endMetres:40, shortLabel:'Sketch: falls', labelY:150},
}

const ROAD_ORIGIN_X = 48
const ROAD_SCALE = 4.2
const STOP_LINE_X = 342
const SIGNAL_POLE_X = 354

function BrandWaveformIcon(){
  return <svg className="brand-mark" viewBox="0 0 28 24" width="22" height="19" aria-hidden="true" focusable="false">
    <rect x="2" y="9" width="2.6" height="6" rx="1.3"/>
    <rect x="6.5" y="5" width="2.6" height="14" rx="1.3"/>
    <rect x="11" y="2" width="2.6" height="20" rx="1.3"/>
    <rect x="15.5" y="6" width="2.6" height="12" rx="1.3"/>
    <rect x="20" y="3.5" width="2.6" height="17" rx="1.3"/>
    <rect x="24.5" y="9.5" width="2.2" height="5" rx="1.1"/>
  </svg>
}

function Road({metres,red}:{metres:number,red:boolean}){
  const x = ROAD_ORIGIN_X + metres * ROAD_SCALE
  const angle = metres * 180 / Math.PI / 0.35
  return <svg viewBox="0 0 600 142" aria-hidden="true" className="road">
    {/* Soft horizon hills */}
    <path fill="#142321" d="M0 92Q78 36 168 74T336 66T490 54T600 62V98H0Z"/>
    <path fill="#1c302c" d="M0 94Q62 48 134 78T272 72T410 58T540 70T600 58V98H0Z"/>
    {/* Trees */}
    {[20,108,176,422,468,566].map((tx,i)=><g key={tx} transform={`translate(${tx},94) scale(${0.68 + (i % 3) * 0.16})`}>
      <path stroke="#466b5f" strokeWidth="3.5" d="M0 0V-22"/>
      <path fill="#2f5a4d" d="M-13 -14L0 -56L13 -14Z"/>
    </g>)}
    {/* Road surface and stop line ahead of the 60 m front wheel */}
    <rect y="94" width="600" height="19" fill="#2a3134" rx="4"/>
    <line x1="0" y1="94" x2="600" y2="94" stroke="#455054" strokeWidth="1.5"/>
    <path stroke="#7d888c" strokeDasharray="16 11" strokeWidth="2" d="M0 103.5H330M356 103.5H600"/>
    <rect x={STOP_LINE_X - 2} y="95" width="4" height="17" rx="1" fill={red ? '#ff9d96' : '#dfe8e6'}/>
    {/* Traffic signal positioned well clear of the cyclist front wheel */}
    <g className="signal">
      <rect x={SIGNAL_POLE_X - 6} y="91" width="12" height="5" rx="2" fill="#5e6d71"/>
      <path stroke="#96a8aa" strokeWidth="4" d={`M${SIGNAL_POLE_X} 92V28`}/>
      <rect x={SIGNAL_POLE_X - 13} y="6" width="26" height="48" rx="9" fill="#090d0f" stroke="#5b7075" strokeWidth="1.5"/>
      <circle cx={SIGNAL_POLE_X} cy="19" r={red ? 10 : 0} fill="#ff756d" opacity={red ? 0.22 : 0}/>
      <circle cx={SIGNAL_POLE_X} cy="19" r="6.5" fill={red ? '#ff756d' : '#4a2b2e'}/>
      <circle cx={SIGNAL_POLE_X} cy="41" r={!red ? 10 : 0} fill="#89f0bd" opacity={!red ? 0.22 : 0}/>
      <circle cx={SIGNAL_POLE_X} cy="41" r="6.5" fill={red ? '#1f4234' : '#89f0bd'}/>
    </g>
    {/* Ground shadow beneath the cyclist */}
    <ellipse cx={x} cy="95.5" rx="34" ry="2.8" fill="#000" opacity="0.35"/>
    {/* Cyclist */}
    <g transform={`translate(${x},80)`} strokeLinecap="round" strokeLinejoin="round">
      {[-21,21].map(dx=><g transform={`translate(${dx},0) rotate(${angle})`} key={dx}>
        <circle r="13.5" stroke="#e8efee" strokeWidth="2.2" fill="#101517"/>
        <path d="M-11.5 0H11.5M0 -11.5V11.5" stroke="#5d6a6e" strokeWidth="1.2"/>
        <circle r="2.2" fill="#e8efee"/>
      </g>)}
      <path d="M-21 0L-5 -19L0 0H-21M0 0L14 -19H-5M21 0L11 -26H16" fill="none" stroke="#ffbc42" strokeWidth="3"/>
      <path d="M-9 -19H-1" stroke="#cbd6d6" strokeWidth="3"/>
      <path d="M-5 -22L3 -40L14 -27" fill="none" stroke="#89f0bd" strokeWidth="6.8"/>
      <circle cx="7" cy="-50" r="6.8" fill="#ffd3a2"/>
      <path d="M0 -52Q5 -65 16 -53Z" fill="#ffbc42"/>
      <path d={red?'M-5 -20L-1 -10L-4 13':'M-5 -20L6 -12L0 0'} stroke="#c5d2dd" strokeWidth="5.6" fill="none"/>
    </g>
    {[0,60,120].map(m=><text key={m} className="road-label" x={ROAD_ORIGIN_X + ROAD_SCALE * m} y="135">{m} m</text>)}
  </svg>
}

function buildTraceDescription(t:number,prediction:Prediction|null):string{
  if(t===0) return 'Distance–time graph ready at 0 seconds and 0 metres.'
  if(t<stop.t) return 'Distance–time graph showing the observed ride rising from 0 seconds toward the traffic light.'
  if(t===stop.t && !prediction) return 'Distance–time graph stopped at A, 20 seconds and 60 metres. Choose a direction to sketch a prediction.'
  if(prediction && t<depart.t) return `Distance–time graph showing observed trace through A (20 s, 60 m) and a dashed ${prediction.toLowerCase()} direction sketch toward 40 seconds.`
  return `Distance–time graph comparing the actual horizontal segment AB (60 m from 20 s to 40 s) with your dashed ${prediction?.toLowerCase() ?? ''} direction sketch.`
}

function Trace({t,prediction}:{t:number,prediction:Prediction|null}){
  const x=(s:number)=>58+s*12.7
  const y=(d:number)=>199-d*1.8
  const cx=x(t)
  const cy=y(distance(t))
  const ax=x(stop.t)
  const ay=y(stop.d)
  const endX=x(depart.t)
  const predMeta = prediction ? PREDICTION_META[prediction] : null
  const predEndY = predMeta ? y(predMeta.endMetres) : ay
  const isFlatPrediction = prediction === 'Stays flat'
  const pillW = prediction === 'Stays flat' ? 156 : 128
  const pillX = 439 - pillW / 2
  const pillY = predMeta ? predMeta.labelY - 12 : 48
  const actualPath = t <= stop.t
    ? `M58 199L${cx} ${cy}`
    : `M58 199L${ax} ${ay}H${cx}`

  return <svg className="trace" viewBox="0 0 600 268" role="img" aria-label={buildTraceDescription(t,prediction)}>
    <text x="58" y="20" textAnchor="start" className="axis-title">Distance (m)</text>
    {[0,20,40,60,80].map(m=><g key={m}>
      <path d={`M58 ${y(m)}H566`} stroke="var(--ui-line)"/>
      <text x="48" y={y(m)+6} textAnchor="end" className="axis-tick">{m}</text>
    </g>)}
    {[0,10,20,30,40].map(s=><g key={s}>
      <path d={`M${x(s)} 42V199`} stroke="var(--ui-line)"/>
      <text x={x(s)} y="227" className="axis-tick">{s}</text>
    </g>)}
    <path d="M58 42V199H566" fill="none" stroke="var(--ui-muted)" strokeWidth="2"/>
    <text x="312" y="255" className="axis-title">Time (s)</text>

    {/* Subtle guide crosshair for the live playhead */}
    <path d={`M58 ${cy}H${cx}V199`} stroke="var(--ui-warm)" strokeOpacity="0.65" strokeDasharray="4 5" fill="none"/>

    {/* Prediction sketch (drawn only after the learner chooses a direction) */}
    {prediction && predMeta && <g className="prediction-overlay" aria-hidden="true">
      {isFlatPrediction ? <>
        {/* Wider dashed outer rail keeps overlapping flat prediction legible even without colour */}
        <path
          d={`M${ax} ${ay}H${endX}`}
          stroke="var(--ui-warm)"
          strokeWidth="13"
          strokeDasharray="10 7"
          strokeLinecap="butt"
          fill="none"
          className="pred-line-flat-outer"
        />
        {t > stop.t && <path
          d={`M${ax} ${ay}H${cx}`}
          stroke="var(--ui-panel)"
          strokeWidth="8.5"
          strokeLinecap="round"
          fill="none"
        />}
        <rect
          x={endX - 5.5}
          y={ay - 5.5}
          width="11"
          height="11"
          transform={`rotate(45 ${endX} ${ay})`}
          fill="var(--ui-panel)"
          stroke="var(--ui-warm)"
          strokeWidth="2.2"
        />
      </> : <>
        <path
          d={`M${ax} ${ay}L${endX} ${predEndY}`}
          stroke="var(--ui-warm)"
          strokeWidth="3.2"
          strokeDasharray="9 7"
          strokeLinecap="round"
          fill="none"
          className="pred-line"
        />
        {/* Hollow diamond distinguishes the sketch endpoint from the actual trace */}
        <polygon
          points={`${endX},${predEndY - 6.5} ${endX + 6.5},${predEndY} ${endX},${predEndY + 6.5} ${endX - 6.5},${predEndY}`}
          fill="var(--ui-panel)"
          stroke="var(--ui-warm)"
          strokeWidth="2.4"
        />
      </>}
    </g>}

    {/* Observed actual motion trace (always solid) */}
    <path d={actualPath} stroke="var(--ui-primary)" strokeWidth="4.8" strokeLinecap="round" strokeLinejoin="round" fill="none"/>

    {/* Milestone labels (B stays hidden until t reaches 40 s; drops below when Rises diamond sits above) */}
    {t>=stop.t && <text x={ax} y={ay-18} className="milestone-label">A</text>}
    {t>=depart.t && <text x={endX} y={prediction==='Rises'?ay+28:ay-18} className="milestone-label">B</text>}

    {/* Sketch label pill shown on desktop; narrow screens use the readable HTML legend below */}
    {prediction && predMeta && <g className="pred-label-group" aria-hidden="true">
      <rect
        x={pillX}
        y={pillY}
        width={pillW}
        height="24"
        rx="12"
        fill="var(--ui-panel)"
        stroke="var(--ui-warm)"
        strokeOpacity="0.82"
        strokeWidth="1.2"
      />
      <text x="439" y={pillY + 16} className="pred-label-text">
        {predMeta.shortLabel}
      </text>
    </g>}

    {/* Live amber playhead */}
    <circle cx={cx} cy={cy} r="6.8" fill="var(--ui-warm)" stroke="var(--ui-panel)" strokeWidth="2"/>
  </svg>
}

export function MotionLesson({guided=false}:{guided?:boolean}){
  const [ride,dispatch]=useReducer(advance,initial)
  const [answer,setAnswer]=useState<number|null>(null)
  const [showChecks,setShowChecks]=useState(false)
  const [resetCount,setResetCount]=useState(0)
  const [reduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const {seconds:t,running,prediction}=ride
  const guide=useGuide(ride,dispatch,reduced,answer)
  const predict=t===stop.t&&!prediction
  const done=t===depart.t
  const drawBlocked=guided&&(guide.live||guide.playing)
  const phase: Phase = done && answer !== null
    ? 'feedback'
    : done
      ? 'challenge'
      : predict
        ? 'predict'
        : prediction
          ? 'test'
          : 'observe'

  const guideDockRef = useRef<HTMLDivElement>(null)
  const primaryBtnRef = useRef<HTMLButtonElement>(null)
  const stepBtnRef = useRef<HTMLButtonElement>(null)
  const firstPredictBtnRef = useRef<HTMLButtonElement>(null)
  const firstAnswerBtnRef = useRef<HTMLButtonElement>(null)
  const tryAgainBtnRef = useRef<HTMLButtonElement>(null)
  const prevPhaseRef = useRef<Phase>(phase)
  const prevLiveRef = useRef(guide.live)
  const resetFocusPendingRef = useRef(false)

  useEffect(()=>{
    if(!running) return
    let last=performance.now(),frame=0
    function tick(now:number){
      dispatch({type:'tick',elapsed:Math.max(0,Math.min(100,now-last))/250})
      last=now
      frame=requestAnimationFrame(tick)
    }
    const pause=()=>dispatch({type:'pause'})
    document.addEventListener('visibilitychange',pause)
    frame=requestAnimationFrame(tick)
    return ()=>{cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',pause)}
  },[running])

  // Collapse connection checks disclosure whenever live Q&A ends.
  useEffect(()=>{
    if(!guide.live && showChecks) setShowChecks(false)
  },[guide.live,showChecks])

  // Return keyboard focus only on reset, Q&A start/end, or discrete phase transitions (never per frame).
  useEffect(()=>{
    const prevPhase = prevPhaseRef.current
    const prevLive = prevLiveRef.current
    prevPhaseRef.current = phase
    prevLiveRef.current = guide.live

    if(resetFocusPendingRef.current){
      resetFocusPendingRef.current = false
      if(guided){
        guideDockRef.current?.querySelector<HTMLButtonElement>('.guide .btn-primary')?.focus()
      } else if(!reduced){
        primaryBtnRef.current?.focus()
      } else {
        stepBtnRef.current?.focus()
      }
      return
    }

    if(guided && prevLive !== guide.live){
      if(guide.live){
        guideDockRef.current?.querySelector<HTMLButtonElement>('.guide .btn-primary')?.focus()
      } else {
        const primary = guideDockRef.current?.querySelector<HTMLButtonElement>('.guide .btn-primary')
        if(phase === 'predict'){
          firstPredictBtnRef.current?.focus()
        } else if(phase === 'challenge'){
          firstAnswerBtnRef.current?.focus()
        } else if(phase === 'feedback'){
          tryAgainBtnRef.current?.focus()
        } else if(primary){
          primary.focus()
        } else {
          guideDockRef.current?.querySelector<HTMLButtonElement>('.guide button:not(:disabled)')?.focus()
        }
      }
      return
    }

    if(prevPhase === phase) return

    const active = document.activeElement
    const insideFlow =
      active === null ||
      active === document.body ||
      Boolean(active.closest('.ride-buttons')) ||
      Boolean(active.closest('.guide-dock')) ||
      Boolean(active.closest('.motion-task'))

    if(!insideFlow) return

    if(phase === 'predict'){
      if(!(guided && guide.live)) firstPredictBtnRef.current?.focus()
    } else if(phase === 'test'){
      if(guided){
        guideDockRef.current?.querySelector<HTMLButtonElement>('.guide .btn-primary')?.focus()
      } else if(!reduced){
        primaryBtnRef.current?.focus()
      } else {
        stepBtnRef.current?.focus()
      }
    } else if(phase === 'challenge'){
      if(!(guided && guide.live)) firstAnswerBtnRef.current?.focus()
    } else if(phase === 'feedback'){
      if(!(guided && guide.live)) tryAgainBtnRef.current?.focus()
    }
  },[phase,guide.live,resetCount,guided,reduced])

  const handleReset = () => {
    guide.reset()
    setShowChecks(false)
    resetFocusPendingRef.current = true
    setResetCount(c => c + 1)
    dispatch({type:'reset'})
    setAnswer(null)
  }

  const primaryLabel = running
    ? 'Pause'
    : !t
      ? 'Start ride'
      : prediction && t === stop.t
        ? 'Test prediction'
        : 'Resume'

  const observeGuidance = running
    ? 'Follow the cyclist and the amber dot. Select Pause anytime, or let it stop at the red light (20 s, 60 m).'
    : t === 0
      ? reduced
        ? 'Select +5 seconds to advance five seconds at a time.'
        : 'Select Start ride or +5 seconds to observe the ride to 20 s.'
      : reduced
        ? 'Paused before the light. Select +5 seconds to keep observing.'
        : 'Paused before the light. Select Resume to keep riding, or +5 seconds to step.'

  const testGuidance = running
    ? 'Compare the clock and the solid actual line against your dashed sketch.'
    : reduced
      ? 'Select +5 seconds to test how the actual ride compares.'
      : t === stop.t
        ? 'Select Test prediction or +5 seconds to compare with the actual ride.'
        : 'Paused mid-test. Select Resume or +5 seconds to continue to 40 s.'

  return <main className="motion">
    <header className="motion-header">
      <div className="motion-brand">
        <BrandWaveformIcon/>
        <strong>inkterrupt<span>.</span></strong>
      </div>
      <nav className="header-links" aria-label="Lesson navigation">
        <a className="header-pill" href={guided?'/?lesson=motion':'/?lesson=guided'}>{guided?'Silent practice':'Learn with Mohit'}</a>
        <a className="header-link" href="?topic=motion">Voice lab ↗</a>
      </nav>
    </header>
    <div className="motion-heading">
      <div className="motion-meta">Class 9 Science · Motion · {guided?'Guided lesson · Mohit':'Local silent exercise'}</div>
      <h1>What happens at the red light?</h1>
    </div>
    <div className="motion-layout">
      <section className="motion-stage" aria-label="Cyclist and distance–time graph">
        <div className="motion-readings">
          <span>Time <b>{t.toFixed(1)} s</b></span>
          <span>Distance <b>{distance(t).toFixed(1)} m</b></span>
          <span className={t>=stop.t?'red':''}>{t>=stop.t?'Stopped':running||guide.playing?'Riding':t?'Paused':'Ready'}</span>
        </div>
        <Road metres={distance(t)} red={t>=stop.t}/>
        <Trace t={t} prediction={prediction}/>
        <div className="trace-legend">
          <span className="legend-item">
            <span className="swatch swatch-actual" aria-hidden="true"/>
            Actual distance (solid)
          </span>
          {prediction && <span className="legend-item">
            <span className={`swatch ${prediction==='Stays flat'?'swatch-pred-flat':'swatch-pred'}`} aria-hidden="true"/>
            <span className="legend-desktop">Direction sketch (dashed)</span>
            <span className="legend-mobile">Sketch: {prediction.toLowerCase()} (dashed)</span>
          </span>}
        </div>
        {prediction && <p className="sketch-note">
          Dashed line sketches direction from A toward 40 s, not a numerical answer.
        </p>}
        {guided?<div
          ref={guideDockRef}
          className={`guide-dock${guide.live?' is-live':''}${showChecks?' is-checks-open':''}`}
        >
          {guide.controls}
          <button className="btn-reset" onClick={handleReset}>Reset</button>
          {guide.live && <button
            type="button"
            className="checks-toggle"
            aria-expanded={showChecks}
            onClick={()=>setShowChecks(open=>!open)}
          >
            <span aria-hidden="true">{showChecks?'▾':'▸'}</span>
            {showChecks?'Hide connection checks':'Connection checks'}
          </button>}
          {!guide.live && <p className="guide-hint">
            {t===0
              ?'Mohit teaches in Hinglish. Microphone is optional.'
              :'Ask Mohit opens your microphone for live Q&A.'}
          </p>}
        </div>:<div className="ride-buttons">
          {!reduced && !predict && !done && <button
            ref={primaryBtnRef}
            className="btn-primary"
            onClick={()=>dispatch({type:running?'pause':'play'})}
          >
            {primaryLabel}
          </button>}
          {!done && <button
            ref={stepBtnRef}
            className={reduced && !predict ? 'btn-primary' : ''}
            disabled={predict}
            onClick={()=>dispatch({type:'step'})}
          >
            +5 seconds
          </button>}
          <button className="btn-reset" onClick={handleReset}>Reset</button>
        </div>}
      </section>
      <section className={`motion-task${predict?' is-awaiting':''}`}>
        <div aria-live="polite">
          <small>{done?'03 / Try a new case':t>=stop.t?'02 / Predict':'01 / Observe'}</small>
          {t<stop.t&&<><h2>Watch the two views.</h2><p>Follow the cyclist and the amber dot. The ride stops at the red light (20 s, 60 m).</p>{!guided&&<p>{observeGuidance}</p>}</>}
          {predict&&<><h2>Your turn</h2><p>The cyclist waits here for 20 seconds. Which direction will the distance line take next?</p></>}
          {prediction&&!done&&<>
            <h2>You chose “{prediction}”.</h2>
            <p>{guided?'Compare the dashed sketch with the solid line.':testGuidance}</p>
          </>}
          {done&&<><h2>{prediction==='Stays flat'?'Prediction matched.':'Compare your prediction.'}</h2>
            <div className="compare-summary">
              <div><span className={`swatch ${prediction==='Stays flat'?'swatch-pred-flat':'swatch-pred'}`} aria-hidden="true"/> Sketch: <b>{prediction}</b></div>
              <div><span className="swatch swatch-actual" aria-hidden="true"/> Actual: <b>Stays flat (60 m)</b></div>
            </div>
            <p>The clock advanced from 20 s to 40 s, while distance stayed at 60 m. The solid line is horizontal.</p>
            {prediction==='Falls'&&<p className="falls-note">
              This graph tracks <strong>cumulative distance travelled</strong>, not position from the start.
              Distance only adds up as the wheels turn — it cannot decrease, even on a return trip.
              When the cyclist stops, the line stays flat instead of falling.
            </p>}
            <div className="math">(60 − 60) m ÷ 20 s = 0 m/s</div>
            <p>A second cyclist goes from {challenge.start} m to {challenge.end} m in {challenge.seconds} s. What is the average speed?</p>
          </>}
        </div>
        {predict&&<div className="choice-group" role="group" aria-label="Prediction direction">
          {predictions.map((label,i)=><button
            key={label}
            ref={i===0?firstPredictBtnRef:undefined}
            disabled={guided&&guide.live}
            onClick={()=>{dispatch({type:'predict',choice:label});if(guided) guide.start('test')}}
          >
            <span aria-hidden="true">{['↗','→','↘'][i]}</span> {label}</button>)}
        </div>}
        {done&&answer===null&&<div className="choice-group" role="group" aria-label="Average speed answer">
          {[0,3,12].map((n,i)=><button
            key={n}
            ref={i===0?firstAnswerBtnRef:undefined}
            disabled={guided&&guide.live}
            onClick={()=>{setAnswer(n);if(guided) guide.start(n===correctSpeed?'correct':n===0?'zero':'total')}}
          >{n} m/s</button>)}
        </div>}
        {done&&answer!==null&&<div role="status"><h2>{answer===correctSpeed?'Correct on the new case.':'You chose '+answer+' m/s.'}</h2>
          <p>{answer===12?'Use the extra distance, not the final reading. ':answer===0?'This cyclist is moving. ':''}The distance increased by 30 m in 10 seconds. That gives {correctSpeed} m/s.</p>
          <p className="draw-handoff-context">Now turn a new story into a graph.</p>
          <div className="feedback-actions">
            {drawBlocked
              ?<span className="draw-handoff-link is-disabled" aria-disabled="true">Draw her ride →</span>
              :<a className="draw-handoff-link" href="/?lesson=draw">Draw her ride →</a>}
            <button ref={tryAgainBtnRef} className="btn-secondary" onClick={handleReset}>Try again</button>
          </div>
          {drawBlocked&&<p className="draw-handoff-note">
            {guide.live?'Finish live Q&A to continue to drawing.':'Available when Mohit finishes speaking.'}
          </p>}
        </div>}
      </section>
    </div>
  </main>
}
