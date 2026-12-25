import {useEffect,useReducer,useRef,useState} from 'react'
import {blank,draw,feedback,metres,result,story} from './drawRide'
import './drawRide.css'
import {useDrawingCoach} from './coach'

export function DrawRide(){
  const [state,dispatch]=useReducer(draw,blank)
  const [a,b]=state.points
  const outcome=result(state)
  const audio=useRef<HTMLAudioElement|null>(null)
  const [voice,setVoice]=useState<'idle'|'loading'|'speaking'|'error'>('idle')

  function stop(){
    audio.current?.pause()
    audio.current=null
    setVoice('idle')
  }
  useEffect(()=>{
    function hide(){if(document.hidden) stop()}
    window.addEventListener('pagehide',stop)
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      window.removeEventListener('pagehide',stop)
      document.removeEventListener('visibilitychange',hide)
      stop()
    }
  },[])
  const coach=useDrawingCoach(state,stop)
  function edit(action:Parameters<typeof dispatch>[0]){
    coach.close()
    stop()
    dispatch(action)
  }
  function listen(){
    stop()
    const clip=new Audio('/narration/draw/'+(outcome??'intro')+'.wav')
    audio.current=clip
    setVoice('loading')
    const fail=()=>{if(audio.current===clip){stop();setVoice('error')}}
    clip.onplaying=()=>{if(audio.current===clip) setVoice('speaking')}
    clip.onended=()=>{if(audio.current===clip) stop()}
    clip.onerror=fail
    void clip.play().catch(fail)
  }
  const active=voice==='speaking'||voice==='loading'
  const message=outcome?feedback[outcome]:a===null?'Choose the distance at 20 s.':b===null?'Now mark her total distance at 40 s.':'Check your graph or move either point.'
  const y=(m:number)=>80-m
  return <main className="motion drawing">
    <header><strong>inkterrupt<span>.</span></strong><a href="/?lesson=guided">Guided lesson ↗</a></header>
    <small>Class 9 Science · Motion</small>
    <h1>Draw her ride</h1>
    <p>{story}</p>
    <div className="draw-layout">
      <section className="draw-board" aria-label="Distance–time graph">
        <div className="draw-caption">Total distance (m)</div>
        <div className="draw-plot">
          {metres.map(m=><div className="draw-row" key={m} style={{bottom:m*1.25+'%'}}><span>{m}</span></div>)}
          <svg viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden="true">
            {a!==null&&<polyline points={'0,80 50,'+y(a)+(b===null?'':' 100,'+y(b))}
              vectorEffect="non-scaling-stroke" stroke={outcome==='correct'?'#89f0bd':'#ffbc42'} fill="none" strokeWidth="3"/>}
            {coach.focus&&a!==null&&b!==null&&<>
              <line className="coach-segment" data-mark={coach.focus==='first'?'focus':a===40?'matched':'context'}
                x1="0" y1="80" x2="50" y2={y(a)} stroke={coach.focus==='first'?'#ffbc42':a===40?'#89f0bd':'#889298'}
                strokeWidth={coach.focus==='first'?6:4} vectorEffect="non-scaling-stroke"/>
              {coach.focus==='second'&&<line className="coach-segment" data-mark="focus"
                x1="50" y1={y(a)} x2="100" y2={y(b)} stroke="#ffbc42" strokeWidth="6"
                strokeDasharray="10 4" vectorEffect="non-scaling-stroke"/>}
            </>}
          </svg>
          <i className="draw-origin" aria-hidden="true"/>
          <span className="draw-time">0</span>
          {([0,1] as const).map(i=><div className="draw-column" key={i} style={{left:(i+1)*50+'%'}}
            role="radiogroup" aria-label={'Distance at '+(i+1)*20+' seconds'}>
            {metres.map(value=><input key={value} type="radio" name={'distance-'+i}
              aria-label={value+' metres'} checked={state.points[i]===value}
              style={{bottom:value*1.25+'%'}}
              onChange={()=>{edit({type:'point',index:i,value})}}/>)}
            <span className="draw-time">{(i+1)*20}</span>
          </div>)}
        </div>
        <div className="draw-caption">Time (s)</div>
        <div className="coach-focus" role="status">{coach.focus&&
          (coach.focus==='first'?'Mohit · First interval, 0–20 s':'Mohit · Waiting interval, 20–40 s')}</div>
        <div className="draw-values"><span>20 s · {a??'—'} m</span><span>40 s · {b??'—'} m</span></div>
      </section>
      <section className="draw-help">
        <div role="status" aria-atomic="true">
          <small>{outcome==='correct'?'Ride matched':outcome?'Try moving a point':'Your turn'}</small>
          <p>{message}</p>
          {outcome==='correct'&&state.first&&state.attempts>1&&<p>First check · {state.first[0]} m → {state.first[1]} m<br/>Now · {a} m → {b} m</p>}
        </div>
        <div className="draw-actions">
          <button disabled={a===null||b===null||state.checked} onClick={()=>{edit({type:'check'})}}>Check graph</button>
          <button onClick={()=>{edit({type:outcome==='correct'?'restart':'clear'})}}>{outcome==='correct'?'New attempt':'Clear points'}</button>
        </div>
        {!coach.live&&<><button onClick={active?stop:listen}>{active?'Stop audio':outcome?'Hear feedback':'Hear the task'}</button>
        <div className="draw-caption" role="status">{voice==='error'?'Audio unavailable · Continue with text':voice==='loading'?'Loading audio…':voice==='speaking'?'Mohit is speaking':'Hinglish · Mic off'}</div></>}
        {coach.controls}
      </section>
    </div>
  </main>
}
