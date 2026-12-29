import {useEffect,useReducer,useRef,useState} from 'react'
import {blank,draw,feedback,metres,result,story} from './drawRide'
import './drawRide.css'
import {useDrawingCoach} from './coach'

import {languages,type Language} from './practiceLanguages'

export function DrawRide(){
  const [language,setLanguage]=useState<Language>('en')
  const copy=language==='en'?null:languages[language]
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
  const hintKey=outcome==='previous'?'first':outcome==='reset'?'decrease':outcome
  const message=copy ? (hintKey?copy[hintKey]:a===null?copy.distance+' · 20 s':b===null?copy.distance+' · 40 s':copy.check)
    : outcome?feedback[outcome]:a===null?'Choose the distance at 20 s.':b===null?'Now mark her total distance at 40 s.':'Check your graph or move either point.'
  const y=(m:number)=>80-m
  return <main lang={language} className="motion drawing">
    <header className="motion-header">
      <div className="motion-brand">
        <svg className="brand-mark" viewBox="0 0 28 24" width="22" height="19" aria-hidden="true" focusable="false">
          <rect x="2" y="9" width="2.6" height="6" rx="1.3"/>
          <rect x="6.5" y="5" width="2.6" height="14" rx="1.3"/>
          <rect x="11" y="2" width="2.6" height="20" rx="1.3"/>
          <rect x="15.5" y="6" width="2.6" height="12" rx="1.3"/>
          <rect x="20" y="3.5" width="2.6" height="17" rx="1.3"/>
          <rect x="24.5" y="9.5" width="2.2" height="5" rx="1.1"/>
        </svg>
        <strong>inkterrupt<span>.</span></strong>
      </div>
      <select className="practice-language" aria-label="Practice language" value={language}
        onChange={event=>{coach.close();stop();setLanguage(event.target.value as Language)}}>
        <option value="en">English</option>
        {Object.entries(languages).map(([code,item])=><option key={code} value={code} lang={code}>{item.name}</option>)}
      </select>
      <a lang="en" className="header-pill" href="/?lesson=guided">Guided lesson ↗</a>
    </header>
    <div className="motion-heading">
      <div className="motion-meta">Class 9 Science · Motion</div>
      <h1>{copy?.title??'Draw her ride'}</h1>
    </div>
    <p className="draw-story">{copy?.story??story}</p>
    <div className="draw-layout">
      <section className={`draw-board${outcome==='correct'?' is-correct':''}`} aria-label={copy?copy.distance+" / "+copy.time:"Distance–time graph"}>
        <div className="draw-instructions">
          <p className="draw-hint">{copy?.hint??'Tap one dot in each time column. You can move either point.'}</p>
          <p className="draw-kbd-hint">{copy?'Tab · ← ↑ ↓ →':'Keyboard: Tab between columns, then use arrow keys.'}</p>
        </div>
        <div className="draw-values">
          <span>20 s · <b>{a??'—'} m</b></span>
          <span>40 s · <b>{b??'—'} m</b></span>
        </div>
        <div className="draw-axis-y">{copy?.distance??'Total distance'} (m)</div>
        <div className="draw-plot">
          {metres.map(m=><div className="draw-row" key={m} style={{bottom:m*1.25+'%'}}><span>{m}</span></div>)}
          <svg viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden="true">
            {a!==null&&<polyline points={'0,80 50,'+y(a)+(b===null?'':' 100,'+y(b))}
              vectorEffect="non-scaling-stroke" stroke={outcome==='correct'?'var(--ui-primary)':'var(--ui-warm)'} fill="none" strokeWidth="3"/>}
            {coach.focus&&a!==null&&b!==null&&<>
              <line className="coach-segment" data-mark={coach.focus==='first'?'focus':a===40?'matched':'context'}
                x1="0" y1="80" x2="50" y2={y(a)} stroke={coach.focus==='first'?'var(--ui-warm)':a===40?'var(--ui-primary)':'#889298'}
                strokeWidth={coach.focus==='first'?6:4} vectorEffect="non-scaling-stroke"/>
              {coach.focus==='second'&&<line className="coach-segment" data-mark="focus"
                x1="50" y1={y(a)} x2="100" y2={y(b)} stroke="var(--ui-warm)" strokeWidth="6"
                strokeDasharray="10 4" vectorEffect="non-scaling-stroke"/>}
            </>}
          </svg>
          <i className="draw-origin" aria-hidden="true"/>
          <span className="draw-time">0</span>
          {([0,1] as const).map(i=><div className="draw-column" key={i} style={{left:(i+1)*50+'%'}}
            role="radiogroup" aria-label={copy?copy.distance+' · '+(i+1)*20+' s':'Distance at '+(i+1)*20+' seconds'}>
            {metres.map(value=><input key={value} type="radio" name={'distance-'+i}
              aria-label={value+(copy?' m':' metres')} checked={state.points[i]===value}
              style={{bottom:value*1.25+'%'}}
              onChange={()=>{edit({type:'point',index:i,value})}}/>)}
            <span className="draw-time">{(i+1)*20}</span>
          </div>)}
        </div>
        <div className="draw-caption draw-axis-x">{copy?.time??'Time'} (s)</div>
        <div className="coach-focus" role="status">{coach.focus&&
          (coach.focus==='first'?'Mohit · First interval, 0–20 s':'Mohit · Waiting interval, 20–40 s')}</div>
      </section>
      <section className={`draw-help${outcome==='correct'?' is-correct':outcome?' is-retry':''}`}>
        <div role="status" aria-atomic="true">
          <small>{copy?(outcome==='correct'?'✓':outcome?'↻':'20 s · 40 s'):outcome==='correct'?'Ride matched':outcome?'Try moving a point':'Your turn'}</small>
          <p>{message}</p>
          {outcome==='correct'&&state.first&&state.attempts>1&&<p className="draw-comparison">{copy?.before??'First check'} · {state.first[0]} m → {state.first[1]} m<br/>{copy?.now??'Now'} · {a} m → {b} m</p>}
        </div>
        <div className="draw-actions">
          <button disabled={a===null||b===null||state.checked} onClick={()=>{edit({type:'check'})}}>{copy?.check??'Check graph'}</button>
          <button onClick={()=>{edit({type:outcome==='correct'?'restart':'clear'})}}>{outcome==='correct'?(copy?.retry??'New attempt'):(copy?.clear??'Clear points')}</button>
        </div>
        <div lang="en" className="practice-voice">
        {!coach.live&&<><button className="draw-audio-btn" onClick={active?stop:listen}>{active?'Stop audio':outcome?'Hear feedback':'Hear the task'}</button>
        <div className="draw-caption" role="status">{voice==='error'?'Audio unavailable · Continue with text':voice==='loading'?'Loading audio…':voice==='speaking'?'Mohit is speaking':'Hinglish · Mic off'}</div></>}
        {coach.controls}
        </div>
      </section>
    </div>
  </main>
}
