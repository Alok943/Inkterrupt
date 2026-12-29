import {follow} from '../follow'
import {useCallback,useEffect,useRef,useState,type ComponentProps} from 'react'
import {Practice} from './Practice'
import {FactorisationBoard,PolynomialChapterBoard} from './scenes'
import './chapter.css'

type Card={prompt:string[],options:number[]}
type Topic=Card & {title:string,titles?:string[],section:string,pilot?:string,idea?:string[],board:(string|string[])[],
  notes?:({equation:string,reason:string[]}|null)[],sequence?:number,transfer?:Card,scene?:number,stages?:number[],examples?:{problem:string[],steps:{speech:string[],board:string}[]}[]}

function Cubic({step,p}:{step:number,p:number}){
  const repeated=step>=3
  const trace=step%2?p:1
  const points=Array.from({length:121},(_,i)=>{
    const x=(i/24)*trace-2.5
    return [200+68*x,116-9*(repeated?(x+1)**2*(x-2):x**3-4*x)]
  })
  return <svg viewBox="0 0 400 220" role="img" aria-label={repeated?'y = (x + 1)²(x − 2)':'y = x³ − 4x'}>
    <path d="M10 116H390 M200 34V209" stroke="currentColor" opacity=".45"/>
    <text x="15" y="24" fill="currentColor">{repeated?'y = (x + 1)²(x − 2)':'y = x³ − 4x'}</text>
    <text x="378" y="106" fill="currentColor">x</text>
    <text x="210" y="46" fill="currentColor">y</text>
    <polyline points={points.join(' ')} stroke="#259d92" strokeWidth="3" fill="none"/>
    {trace<1&&<circle cx={points[120][0]} cy={points[120][1]} r="5" fill="#d68135"/>}
    {(repeated?[-1,2]:[-2,0,2]).map((x,i)=>step%2===0&&p>(i+1)/4&&<g key={x}>
      <circle cx={200+68*x} cy="116" r="5" fill="#d68135"/><text x={206+68*x} y="137" fill="currentColor">{x}</text>
    </g>)}
  </svg>
}
const endpoint='/api/class10/polynomials'
const key='inkterrupt.polynomials.v2'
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
  const [transfer,setTransfer]=useState(false)
  const [tracks,cache]=useState<Record<string,{text:string,file:string}[]>>({})
  const audio=useRef<HTMLAudioElement|null>(null)
  const [playing,play]=useState(false)
  const wantsAudio=useRef(false)
  const [loading,retry]=useState(0)
  const [boardProgress,setBoardProgress]=useState(0)
  const [boardPaused,setBoardPaused]=useState(false)
  const [boardTarget,setBoardTarget]=useState<string|null>(null)
  const progressRef=useRef(0)
  const {lang,control,live,interrupt}=props
  const t=topics[index]
  const i=lang==='en'?0:lang==='hi'?1:2
  const local=(en:string,hi:string,mix:string)=>[en,hi,mix][i]
  const complete=done.includes(index)
  const card=transfer&&t?.transfer?t.transfer:t
  const phase=transfer?'transfer':'diagnostic'
  const speech=t?.board?.[lines-1]?.[i]
  const clip=tracks[lang]?.[lines-1]
  const file=clip&&clip.text===speech&&/^[a-f0-9]{24}\.wav$/.test(clip.file)?clip.file:undefined
  const pauseBoard=useCallback(()=>{wantsAudio.current=false;audio.current?.pause();play(false);setBoardPaused(true)},[])
  const {onPlaying,voice}=props
  useEffect(()=>{
    if(!t?.sequence||t.pilot)return
    const abort=new AbortController()
    cache({})
    fetch('/class10/sarvam/POL-T'+(index+1)+'.json',{signal:abort.signal}).then(r=>r.json())
      .then(m=>{if(!abort.signal.aborted&&m.voice===voice)cache(m.tracks)}).catch(()=>{})
    return ()=>abort.abort()
  },[t,index,voice])
  useEffect(()=>{
    if(!t||t.pilot)return
    onPlaying(playing)
    return ()=>onPlaying(false)
  },[onPlaying,playing,t])
  useEffect(()=>{
    if(!file){wantsAudio.current=false;play(false);return}
    const a=new Audio('/class10/sarvam/'+file)
    audio.current=a
    function sync(){
      if(!a.duration||audio.current!==a)return
      if(boardPaused||wantsAudio.current)a.currentTime=progressRef.current*a.duration
      if(wantsAudio.current)void a.play().catch(()=>{if(audio.current===a)pauseBoard()})
    }
    a.onloadedmetadata=sync
    a.onended=()=>{wantsAudio.current=false;play(false);progressRef.current=1;setBoardProgress(1)}
    a.onerror=()=>{play(false);cache({})}
    return ()=>{a.onloadedmetadata=null;a.onended=null;a.onerror=null;a.pause();audio.current=null}
  },[file,index,lines])
  function listen(){
    const a=audio.current
    if(!a||live)return
    if(!boardPaused||progressRef.current>=1){progressRef.current=0;setBoardProgress(0)}
    if(a.duration)a.currentTime=progressRef.current*a.duration
    wantsAudio.current=true;setBoardTarget(null);setBoardPaused(false);play(true)
    void a.play().catch(()=>{if(audio.current===a)pauseBoard()})
  }
  useEffect(()=>{
    const abort=new AbortController()
    fetch('/api/class10/available',{signal:abort.signal}).then(r=>r.json())
      .then(ids=>offer(Array.isArray(ids)&&ids.includes('M10-POL-02'))).catch(()=>{})
    fetch(endpoint+'?sequence=2',{signal:abort.signal}).then(r=>r.json()).then((list:Topic[])=>{
      if(!Array.isArray(list)||!list.length)throw Error()
      const query=new URLSearchParams(location.search)
      const chapter=query.get('chapter')==='polynomials'
      // ?t=3 opens that topic, as linked from the chapter's topic list.
      const asked=Number(query.get('t'))-1
      const start=list[asked]?asked:chapter?initial.index:list.findIndex(x=>x.pilot===props.code)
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
    control.current={pause:pauseBoard,ref:{chapter:'polynomials',topic:index,lines,sequence:t.sequence,phase,target:boardTarget??undefined,teaching:false}}
    return ()=>{control.current={}}
  },[index,t,lines,control,pauseBoard,phase,boardTarget])
  useEffect(()=>{
    if(live)pauseBoard()
  },[live])
  useEffect(()=>{
    if(!t||t.pilot)return
    wantsAudio.current=false
    audio.current?.pause()
    play(false)
    progressRef.current=0
    setBoardProgress(0)
    setBoardPaused(false)
    setBoardTarget(null)
  },[index,lines,t,voice])
  useEffect(()=>{
    if(!t||t.pilot||boardPaused||progressRef.current>=1)return
    let frame=0
    let last=performance.now()
    const tick=(now:number)=>{
      const dt=Math.max(0,now-last)
      last=now
      const a=audio.current
      if(playing&&a&&(!a.duration||a.seeking)){frame=requestAnimationFrame(tick);return}
      const next=playing&&a?(a.duration?a.currentTime/a.duration:0):Math.min(1,progressRef.current+dt/STEP_DURATION_MS)
      progressRef.current=next
      setBoardProgress(next)
      if(next<1)frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[t,boardPaused,index,lines,playing,lang,voice])
  function go(n:number){
    if(busy||!topics[n]||n===index)return
    if(live)interrupt()
    control.current.pause?.()
    props.onPlaying(false)
    setTransfer(false);setExtra(false);show(1);help('');miss(undefined);fail('');pass(false);move(n)
    window.scrollTo({top:0})
    document.querySelector('.live-lesson')?.scrollTo({top:0})
  }
  // Keep the step being taught in view inside the board.
  const stageRef=useRef<HTMLDivElement>(null)
  const seen=useRef('')
  useEffect(()=>{
    const here=index+':'+lines
    const moved=seen.current!==''&&seen.current!==here&&seen.current.startsWith(index+':')
    if(t)seen.current=here
    if(moved)follow(stageRef.current,'start')
  },[index,lines,t])
  useEffect(()=>{if(playing)follow(stageRef.current)},[playing])
  function solved(){
    pass(true)
    mark(prev=>prev.includes(index)?prev:[...prev,index])
  }
  async function answer(value:number){
    if(busy||checked)return
    wait(true);fail('')
    try{
      const r=await fetch(endpoint+'/check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({topic:index,value,sequence:t.sequence,phase,lang})})
      if(!r.ok)throw Error()
      const result=await r.json()
      if(result.correct){if(t.transfer&&!transfer)setTransfer(true);else solved();help('');miss(undefined)}
      else{help(result.hint);miss(value)}
    }catch{fail('Unable to check. Please retry.')}
    finally{wait(false)}
  }
  if(!t)return <div className="guided10">{error?<button onClick={()=>{fail('');retry(n=>n+1)}}>Retry chapter</button>:'Loading chapter…'}</div>
  const note=t.notes?.[lines-1]
  const selectedTerm=boardTarget&&['3x²','+2x','−x²','+5'][['term-0','term-1','term-2','term-3'].indexOf(boardTarget)]
  const playback={stage:t.stages?.[lines-1]??lines-1,progress:boardProgress,reveal:boardProgress>=0.85,
    target:boardTarget,selected:!!boardTarget,paused:boardPaused,
    onPoint:(id:string)=>{pauseBoard();if(live)interrupt();setBoardTarget(id)}}
  const all=topics.every((_,n)=>done.includes(n))
  const next=index+1<topics.length?index+1:topics.findIndex((_,n)=>!done.includes(n))
  return <div className="poly-chapter">
    <div className="chapter-nav">
      <div><strong>{local('Polynomials','बहुपद','Polynomials')} · 02</strong><span>{done.length} / {topics.length} checked</span></div>
      <progress value={done.length} max={topics.length} aria-label="Topics checked"/>
      <select aria-label="Chapter topic" disabled={busy||live} value={index} onChange={e=>go(Number(e.target.value))}>
        {topics.map((topic,n)=><option key={n} value={n}>{done.includes(n)?'✓ ':''}{topic.section} · {topic.titles?.[i]??topic.title}</option>)}
      </select>
    </div>
    {t.pilot?<Practice key={String(extra)} {...props} code={extra?'M10-POL-02':props.code} onSolved={solved}/>:<div className="guided10 chapter-work">
      <div className="chapter-board-stage" ref={stageRef}>
        <div className="chapter-board-head">
          <span>{local('Step','चरण','Step')} {lines} / {t.board.length}</span>
          <div className="chapter-step-track" aria-hidden="true">{t.board.map((_,n)=><i key={n} className={n<lines?'filled':''}/>)}</div>
          <span>{playing?local('Playing','चल रहा है','Playing'):live?local('Live tutor','शिक्षक','Live tutor'):local('Explore','देखें','Explore')}</span>
        </div>
        {t.sequence&&index===5?<Cubic step={lines} p={boardProgress}/>:
          t.sequence&&index===6?<FactorisationBoard r1={2} r2={3} {...playback}/>:
          <PolynomialChapterBoard topicIndex={t.scene??index} {...playback}/>}
        <div className="chapter-board-meta">
          {!boardTarget&&!boardPaused&&<small>{local('Select a part to ask about it','पूछने के लिए कोई भाग चुनें','पूछने के लिए कोई part चुनो')}</small>}
          {boardPaused&&!boardTarget&&boardProgress<1&&<small role="status">{local('Paused','रुका हुआ','Paused')}</small>}
          {boardTarget&&<small role="status">{local('Selected','चुना गया','Selected')} · {selectedTerm||boardTarget.replace(/([a-z])([A-Z])/g,'$1 $2')}</small>}
          {file?<button type="button" className="chapter-board-toggle" disabled={live} onClick={playing?pauseBoard:listen}>
            {playing?'Pause narration':boardPaused&&boardProgress>0&&boardProgress<1?'Resume narration':'Play narration'}</button>:
          <button type="button" className="chapter-board-toggle" disabled={live} onClick={()=>{
            if(boardProgress>=1){progressRef.current=0;setBoardProgress(0);setBoardTarget(null);setBoardPaused(false)}
            else if(boardPaused){setBoardTarget(null);setBoardPaused(false)}
            else setBoardPaused(true)
          }}>{boardProgress>=1?'Replay step':boardPaused?'Resume board':'Pause board'}</button>}
        </div>
      </div>
      {note&&<section className="chapter-why" key={index+'-'+lines}>
        <h3>{local('Why this works','ऐसा क्यों होता है','ऐसा क्यों होता है')}</h3>
        <div className="chapter-formula">{note.equation}</div>
        <p>{note.reason[i]}</p>
      </section>}
      {t.idea&&<p className="chapter-idea">{t.idea[i]}</p>}
      <ol className="chapter-transcript">{t.board.slice(0,lines).map((line,n)=><li key={n} aria-current={n===lines-1?'step':undefined}>{n===lines-1?(typeof line==="string"?line:line[i]):<details><summary>{local('Step','चरण','Step')} {n+1} · {t.notes?.[n]?.equation}</summary>{typeof line==="string"?line:line[i]}</details>}</li>)}</ol>
      <div className="g-buttons chapter-actions">
        {lines>1&&<button disabled={live} onClick={()=>show(n=>n-1)}>{local('Back','पीछे','Back')}</button>}
        {lines<t.board.length&&<button className="g-primary" disabled={live} onClick={()=>show(n=>n+1)}>{local('Next step','अगला चरण','Next step')}</button>}
        <button disabled={live} onClick={()=>props.ask(local('Explain why this step works from the basics with a different example. Leave the exercise for me.','मूल बात से शुरू करके दूसरे उदाहरण से यह चरण समझाइए। अभ्यास मुझे करने दें।','Basics से शुरू करके अलग example से ये step समझाओ। Exercise मुझे करने दो।'))}>{local('Explain this step','चरण समझाएँ','Step समझाओ')}</button>
      </div>
      {t.examples?.map((e,k)=><details key={index+'-'+k}><summary>{local('Worked example','हल उदाहरण','Worked example')} · {e.problem[i]}</summary>
        {e.steps.map((s,j)=><p key={j}>{s.speech[i]} <strong>{s.board}</strong></p>)}</details>)}
      {lines===t.board.length&&<div className="chapter-question">
        {transfer&&<strong>{local('New example','नया उदाहरण','New example')}</strong>}
        <p>{card.prompt[i]}</p>
        <div className="g-buttons">{card.options.map(n=><button key={n} disabled={checked||busy||live} aria-pressed={wrong===n} onClick={()=>answer(n)}>{n}</button>)}</div>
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
