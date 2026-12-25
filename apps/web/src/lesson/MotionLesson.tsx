import {useEffect,useReducer,useState} from 'react'
import {advance,challenge,correctSpeed,depart,distance,initial,predictions,stop} from './motion'


function Road({metres,red}:{metres:number,red:boolean}){
  const x=48+metres*4.2
  const angle=metres*180/Math.PI/0.35
  return <svg viewBox="0 0 600 135" aria-hidden="true" className="road">
    <path fill="#1c302c" d="M0 89Q55 29 126 72T253 69T374 55T518 63T600 53V98H0Z"/>
    {[18,112,165,403,437,565].map((x,i)=><g key={x} transform={`translate(${x},94) scale(${.7+i%3*.2})`}>
      <path stroke="#4e7569" strokeWidth="4" d="M0 0V-24"/>
      <path fill="#366254" d="M-14 -15L0 -58L14 -15Z"/>
    </g>)}
    <rect y="94" width="600" height="17" fill="#343c3e" rx="4"/>
    <path stroke="#8b9699" strokeDasharray="16 10" d="M0 104H600"/>
    <path stroke="#97a8aa" strokeWidth="4" d="M329 94V30"/>
    <rect x="316" y="8" width="26" height="49" rx="9" fill="#090d0f" stroke="#577075"/>
    <circle cx="329" cy="21" r="7" fill={red?'#ff756d':'#532f32'}/>
    <circle cx="329" cy="43" r="7" fill={red?'#204636':'#89f0bd'}/>
    <g transform={`translate(${x},80)`} strokeLinecap="round" strokeLinejoin="round">
      {[-21,21].map(dx=><g transform={`translate(${dx},0) rotate(${angle})`} key={dx}>
        <circle r="14" stroke="#e3eceb" strokeWidth="2" fill="#121719"/>
        <path d="M-12 0H12M0 -12V12" stroke="#657174"/>
      </g>)}
      <path d="M-21 0L-5 -19L0 0H-21M0 0L14 -19H-5M21 0L11 -27H16" fill="none" stroke="#ffbc42" strokeWidth="3"/>
      <path d="M-5 -22L3 -41L14 -28" fill="none" stroke="#8af4c4" strokeWidth="7"/>
      <circle cx="7" cy="-51" r="7" fill="#ffd3a2"/>
      <path d="M0 -53Q5 -66 17 -54Z" fill="#ffbc42"/>
      <path d={red?'M-5 -21L0 -11L-4 12':'M-5 -21L6 -13L0 0'} stroke="#bdcbd8" strokeWidth="6" fill="none"/>
    </g>
    {[0,60,120].map(m=><text key={m} x={48+4.2*m} y="131">{m} m</text>)}
  </svg>
}

function Trace({t}:{t:number}){
  const x=(s:number)=>58+s*12.7,y=(d:number)=>199-d*1.8
  const cx=x(t),cy=y(distance(t))
  return <svg className="trace" viewBox="0 0 600 252" role="img" aria-label={`Distance at ${t.toFixed(1)} seconds is ${distance(t).toFixed(1)} metres`}>
    <text x="58" y="18" textAnchor="start">Distance (m)</text>
    {[0,20,40,60,80].map(m=><g key={m}>
      <path d={`M58 ${y(m)}H566`} stroke="#343c41"/>
      <text x="32" y={y(m)+5}>{m}</text>
    </g>)}
    {[0,10,20,30,40].map(s=><g key={s}>
      <path d={`M${x(s)} 42V199`} stroke="#343c41"/>
      <text x={x(s)} y="222">{s}</text>
    </g>)}
    <path d="M58 42V199H566" fill="none" stroke="#b8c9c9" strokeWidth="2"/>
    <text x="312" y="248">Time (s)</text>
    <path d={`M58 ${cy}H${cx}V199`} stroke="#ffbc42" strokeDasharray="4 5" fill="none"/>
    <path d={`M58 199L${x(Math.min(t,stop.t))} ${cy}H${cx}`} stroke="#89f0bd" strokeWidth="5" fill="none"/>
    {t>=stop.t && <text x={x(stop.t)} y={y(stop.d)-17}>A</text>}
    {t>=depart.t && <text x={x(depart.t)} y={y(depart.d)-17}>B</text>}
    <circle cx={cx} cy={cy} r="7" fill="#ffbc42" stroke="#101417" strokeWidth="2"/>
  </svg>
}

export function MotionLesson(){
  const [ride,dispatch]=useReducer(advance,initial)
  const [answer,setAnswer]=useState<number|null>(null)
  const [reduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const {seconds:t,running,prediction}=ride
  const predict=t===stop.t&&!prediction, done=t===depart.t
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

  return <main className="motion">
    <header><strong>inkterrupt<span>.</span></strong><a href="/">Voice lab ↗</a></header>
    <div className="motion-meta">Class 9 Science · Motion · Visual practice</div>
    <h1>What happens at the red light?</h1>
    <div className="motion-layout">
      <section className="motion-stage" aria-label="Cyclist and distance–time graph">
        <div className="motion-readings">
          <span>Time <b>{t.toFixed(1)} s</b></span>
          <span>Distance <b>{distance(t).toFixed(1)} m</b></span>
          <span className={t>=stop.t?'red':''}>{t>=stop.t?'Stopped':running?'Riding':t?'Paused':'Ready'}</span>
        </div>
        <Road metres={distance(t)} red={t>=stop.t}/>
        <Trace t={t}/>
        <div className="ride-buttons">
          {!reduced&&<button disabled={predict||done} onClick={()=>dispatch({type:running?'pause':'play'})}>
            {running?'Pause':!t?'Start ride':prediction&&t===stop.t?'Test prediction':'Resume'}
          </button>}
          <button disabled={predict||done} onClick={()=>dispatch({type:'step'})}>+5 seconds</button>
          <button onClick={()=>{dispatch({type:'reset'});setAnswer(null)}}>Reset</button>
        </div>
      </section>
      <section className="motion-task">
        <div aria-live="polite">
          <small>{done?'03 / Try a new case':t>=stop.t?'02 / Predict':'01 / Observe'}</small>
          {t<stop.t&&<><h2>Watch the two views.</h2><p>Follow the cyclist and the amber dot. The ride pauses at the traffic light.</p><p>{reduced?'Advance five seconds at a time.':'Press Start ride or step through five seconds at a time.'}</p></>}
          {predict&&<><h2>Your turn</h2><p>The cyclist waits here for 20 seconds. What will the distance line do next?</p></>}
          {prediction&&!done&&<><h2>You chose “{prediction}”.</h2><p>{running?'Compare the clock and the distance.':reduced?'Use +5 seconds to test your prediction.':'Continue the ride and watch what changes.'}</p></>}
          {done&&<><h2>{prediction==='Stays flat'?'You predicted it.':'Compare your prediction.'}</h2>
            <p>You chose “{prediction}”. The clock advanced, but the cyclist stayed at 60 m. The line is horizontal.</p>
            <div className="math">(60 − 60) m ÷ 20 s = 0 m/s</div>
            <p>A second cyclist goes from {challenge.start} m to {challenge.end} m in {challenge.seconds} s. What is the average speed?</p>
          </>}
        </div>
        {predict&&predictions.map((label,i)=><button key={label} onClick={()=>dispatch({type:'predict',choice:label})}>
          <span aria-hidden="true">{['↗','→','↘'][i]}</span> {label}</button>)}
        {done&&answer===null&&[0,3,12].map(n=><button key={n} onClick={()=>setAnswer(n)}>{n} m/s</button>)}
        {done&&answer!==null&&<div role="status"><h2>{answer===correctSpeed?'Correct on the new case.':'You chose '+answer+' m/s.'}</h2>
          <p>{answer===12?'Use the extra distance, not the final reading. ':answer===0?'This cyclist is moving. ':''}The distance increased by 30 m in 10 seconds. That gives {correctSpeed} m/s.</p>
          <button onClick={()=>{dispatch({type:'reset'});setAnswer(null)}}>Try again</button></div>}
      </section>
    </div>
  </main>
}
