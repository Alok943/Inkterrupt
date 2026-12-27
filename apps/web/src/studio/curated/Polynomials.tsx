import {useCallback,useEffect,useRef,useState,type ComponentProps} from 'react'
import {Practice} from './Practice'
import {PolynomialChapterBoard} from './scenes'
import './chapter.css'

type Topic={title:string,section:string,pilot?:string,idea:string[],board:string[],prompt:string[],options:number[]}
const endpoint='/api/class10/polynomials'
const key='inkterrupt.polynomials.v1'
const STEP_DURATION_MS=1400
function saved(){
  try{
    const p=JSON.parse(localStorage.getItem(key)||'{}')
    return {index:Number.isInteger(p.index)?p.index:0,done:Array.isArray(p.done)?p.done as number[]:[]}
  }catch{return {index:0,done:[] as number[]}}
}

export function Polynomials(props:ComponentProps<typeof Practice> & {ask:(text:string)=>boolean}){
  const [topics,setTopics]=useState<Topic[]>([])
  const [error,fail]=useState('')
  const [initial]=useState(saved)
  const [done,mark]=useState<number[]>(initial.done)
  const [index,move]=useState(0)
  const [lines,show]=useState(1)
  const [hint,help]=useState('')
  const [wrong,miss]=useState<number>()
  const [busy,wait]=useState(false)
  const [extra,setExtra]=useState(false)
  const [available,offer]=useState(false)
  const [checked,pass]=useState(false)
  const [loading,retry]=useState(0)
  const [boardProgress,setBoardProgress]=useState(0)
  const [boardPaused,setBoardPaused]=useState(false)
  const [boardTarget,setBoardTarget]=useState<string|null>(null)
  const boardRef=useRef<HTMLDivElement>(null)
  const progressRef=useRef(0)
  const {lang,control,live,interrupt}=props
  const t=topics[index]
  const i=lang==='en'?0:lang==='hi'?1:2
  const local=(en:string,hi:string,mix:string)=>[en,hi,mix][i]
  const complete=done.includes(index)
  const pauseBoard=useCallback(()=>{setBoardPaused(true)},[])
  useEffect(()=>{
    const abort=new AbortController()
    fetch('/api/class10/available',{signal:abort.signal}).then(r=>r.json())
      .then(ids=>offer(Array.isArray(ids)&&ids.includes('M10-POL-02'))).catch(()=>{})
    fetch(endpoint,{signal:abort.signal}).then(r=>r.json()).then((list:Topic[])=>{
      if(!Array.isArray(list)||!list.length)throw Error()
      const chapter=new URLSearchParams(location.search).get('chapter')==='polynomials'
      const start=chapter?initial.index:list.findIndex(x=>x.pilot===props.code)
      move(list[start]?start:0)
      setTopics(list)
    }).catch(()=>{if(!abort.signal.aborted)fail('Chapter unavailable.')})
    return ()=>abort.abort()
  },[initial,loading,props.code])
  useEffect(()=>{
    if(!t)return
    try{localStorage.setItem(key,JSON.stringify({index,done}))}catch{/* Storage is optional. */}
  },[index,done,t])
  useEffect(()=>{
    if(!t||t.pilot)return
    control.current={pause:pauseBoard,ref:{chapter:'polynomials',topic:index,lines,teaching:false}}
    return ()=>{control.current={}}
  },[index,t,lines,control,pauseBoard])
  useEffect(()=>{
    if(live)setBoardPaused(true)
  },[live])
  useEffect(()=>{
    if(!t||t.pilot)return
    progressRef.current=0
    setBoardProgress(0)
    setBoardPaused(false)
    setBoardTarget(null)
  },[index,lines,t])
  useEffect(()=>{
    if(!t||t.pilot||boardPaused||progressRef.current>=1)return
    let frame=0
    let last=performance.now()
    const tick=(now:number)=>{
      const dt=Math.max(0,now-last)
      last=now
      const next=Math.min(1,progressRef.current+dt/STEP_DURATION_MS)
      progressRef.current=next
      setBoardProgress(next)
      if(next<1)frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[t,boardPaused,index,lines])
  function go(n:number){
    if(busy||!topics[n]||n===index)return
    if(live)interrupt()
    control.current.pause?.()
    props.onPlaying(false)
    setExtra(false);show(1);help('');miss(undefined);fail('');pass(false);move(n)
    window.scrollTo({top:0})
  }
  function solved(){
    pass(true)
    mark(prev=>prev.includes(index)?prev:[...prev,index])
  }
  async function answer(value:number){
    if(busy||checked)return
    wait(true);fail('')
    try{
      const r=await fetch(endpoint+'/check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({topic:index,value})})
      if(!r.ok)throw Error()
      const result=await r.json()
      if(result.correct){solved();help('');miss(undefined)}
      else{help(result.hint);miss(value)}
    }catch{fail('Unable to check. Please retry.')}
    finally{wait(false)}
  }
  if(!t)return <div className="guided10">{error?<button onClick={()=>{fail('');retry(n=>n+1)}}>Retry chapter</button>:'Loading chapter…'}</div>
  const all=topics.every((_,n)=>done.includes(n))
  const next=index+1<topics.length?index+1:topics.findIndex((_,n)=>!done.includes(n))
  return <div className="poly-chapter">
    <div className="chapter-nav">
      <div><strong>NCERT · Chapter 2</strong><span>{done.length} / {topics.length} checked</span></div>
      <progress value={done.length} max={topics.length} aria-label="Topics checked"/>
      <select aria-label="Chapter topic" disabled={busy||live} value={index} onChange={e=>go(Number(e.target.value))}>
        {topics.map((topic,n)=><option key={n} value={n}>{done.includes(n)?'✓ ':''}{topic.section} · {topic.title}</option>)}
      </select>
    </div>
    {t.pilot?<Practice key={String(extra)} {...props} code={extra?'M10-POL-02':props.code} onSolved={solved}/>:<div className="guided10 chapter-work">
      <div className="chapter-board-stage" ref={boardRef}>
        <div className="chapter-board-head">
          <span>{t.section} · {t.title}</span>
          <span>Step {lines} / {t.board.length}</span>
        </div>
        <PolynomialChapterBoard
          topicIndex={index}
          stage={lines-1}
          progress={boardProgress}
          reveal={boardProgress>=0.85}
          target={boardTarget}
          selected={!!boardTarget}
          paused={boardPaused}
          onPoint={id=>{setBoardPaused(true);setBoardTarget(id)}}
        />
        <div className="chapter-board-meta">
          {boardTarget&&<small>Selected · {boardTarget}</small>}
          <button type="button" className="chapter-board-toggle" onClick={()=>{
            if(boardProgress>=1){progressRef.current=0;setBoardProgress(0);setBoardTarget(null);setBoardPaused(false)}
            else if(boardPaused){setBoardTarget(null);setBoardPaused(false)}
            else setBoardPaused(true)
          }}>{boardProgress>=1?'Replay step':boardPaused?'Resume board':'Pause board'}</button>
        </div>
      </div>
      <p className="chapter-idea">{t.idea[i]}</p>
      <ol>{t.board.slice(0,lines).map((line,n)=><li key={n} aria-current={n===lines-1?'step':undefined}>{line}</li>)}</ol>
      <div className="g-buttons">
        {lines<t.board.length&&<button className="g-primary" disabled={live} onClick={()=>show(n=>n+1)}>{local('Next step','अगला चरण','Next step')}</button>}
        <button disabled={live} onClick={()=>props.ask(local('Explain this step without giving away the exercise answer.','यह चरण समझाइए। अभ्यास का उत्तर मत बताइए।','यह step समझाओ। Exercise का answer मत बताना।'))}>{local('Explain this step','चरण समझाएँ','Step समझाओ')}</button>
      </div>
      {lines===t.board.length&&<div className="chapter-question">
        <p>{t.prompt[i]}</p>
        <div className="g-buttons">{t.options.map(n=><button key={n} disabled={checked||busy||live} aria-pressed={wrong===n} onClick={()=>answer(n)}>{n}</button>)}</div>
        <div role="status">{checked?local('Correct','सही','सही'):hint?local('Try again','फिर कोशिश करें','फिर try करो')+' · '+hint:error}</div>
      </div>}
    </div>}
    <div className="chapter-controls">
      {t.pilot&&available&&complete&&!extra&&<button disabled={live} onClick={()=>{control.current.pause?.();props.onPlaying(false);setExtra(true)}}>Try unequal roots</button>}
      {index>0&&<button disabled={live||busy} onClick={()=>go(index-1)}>← Previous topic</button>}
      {complete&&next>=0&&<button className="forward" disabled={live||busy} onClick={()=>go(next)}>{next>index?'Next topic':'Review unfinished topics'} <span aria-hidden="true">→</span></button>}
      {all&&index===topics.length-1&&<strong>Chapter review complete ✓</strong>}
    </div>
  </div>
}
