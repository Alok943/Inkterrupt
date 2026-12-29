import {useCallback,useEffect,useLayoutEffect,useRef,useState,type MutableRefObject} from 'react'
import type {Language} from '../../session'
import type {PracticeControl} from './Practice'
import {DiscoveryGraph,fmt,height,pair,type Curve,type Point,type Scene} from './DiscoveryGraph'
import {follow} from '../follow'
import './discovery.css'

// Lesson text arrives from the server. Answers, hints and reveals arrive only when earned or asked for.
// Teaching is text and pictures only. It never speaks, so it never uses a device or paid voice.
type Card={label:string,value:string}
type Slider={mode:'input'|'fold'|'lift',label:string,min:number,max:number,step:number,start:number,f?:Curve}
type Beat={at:number,say:string,work:string,points?:Point[],move?:{x:number,from:number,to:number,until:number}}
type Step={id:string,kind:'predict'|'watch'|'zeros'|'number'|'choice',fresh?:boolean,title:string,body:string,
  scene:Scene,cards:Card[],choices?:string[],slider?:Slider,beats?:Beat[],duration?:number,hints:number}
type Lesson={id:string,title:string,opener:string,steps:Step[]}
type Reveal={note:string,scene:Scene,cards:Card[]}
type Work={result?:'own'|'help'|'shown',reveal?:Reveal,message?:string,hints:string[],tries:number,helped?:boolean,
  marks:number[],draft:string,pos?:number,choice?:number,hinted?:boolean}
type Saved={step:Record<string,number>,work:Record<string,Work>}
type Request={action:'answer'|'hint'|'show',choice?:number,values?:number[],level?:number}
type Props={
  lang:Language, control:MutableRefObject<PracticeControl>, live:boolean, replying:boolean, interrupt:()=>void,
  ask:(text:string)=>boolean, onPlaying:(value:boolean)=>void, onEngaged:(value:boolean)=>void,
  onResume:()=>void, onPointing:(label:string)=>void, onMissing:()=>void
}

const STORE='inkterrupt.discovery.v1'
const fresh=():Work=>({hints:[],tries:0,marks:[],draft:''})
function restore():Saved{
  try{
    const saved=JSON.parse(sessionStorage.getItem(STORE)||'')
    if(saved&&typeof saved.step==='object'&&typeof saved.work==='object')return saved
  }catch{/* Storage is optional. */}
  return {step:{},work:{}}
}
function parse(text:string){
  const parts=text.trim().replace(/−/g,'-').replace(/x\s*=\s*/gi,'').split(/\s*(?:,|and|&)\s*|\s+/i).filter(Boolean)
  return parts.length>0&&parts.length<=4&&parts.every(p=>/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(p))?parts.map(Number):null
}
const AXIS:Record<string,string>={
  xAxis:'x-axis: every point on it has height y = 0.',
  yAxis:'y-axis: every point on it has input x = 0.'
}
// How long the lesson waits before it helps or moves on. Working on an answer restarts the wait.
function thinking(step:Step,hints:number){
  if(step.kind==='predict')return 10000
  if(hints)return 12000
  return step.fresh?30000:step.kind==='choice'?14000:20000
}
const reading=(text:string)=>Math.min(10000,Math.max(4000,2000+text.split(/\s+/).length*350))

export function DiscoveryLesson({lang,control,live,replying,interrupt,ask,onPlaying,onEngaged,onResume,onPointing,onMissing}:Props){
  const [lessons,load]=useState<Lesson[]>()
  const [failed,fail]=useState(false)
  const [attempt,retry]=useState(0)
  const [number,choose]=useState(()=>Math.min(3,Math.max(1,Number(new URLSearchParams(location.search).get('lesson'))||1)))
  const [saved,save]=useState(restore)
  const [focus,select]=useState('')
  const [time,clock]=useState(0)
  const [playing,play]=useState(false)
  const [mode,setMode]=useState<'idle'|'running'|'paused'>('idle')
  const [wait,setWait]=useState({id:'',ms:0})
  const [busy,setBusy]=useState(false)
  const [problem,report]=useState('')
  const stage=useRef<HTMLDivElement>(null)
  const [,resized]=useState(0)
  const feedback=useRef<HTMLDivElement>(null)
  const said=useRef<HTMLParagraphElement>(null)
  const elapsed=useRef(0)

  const lesson=lessons?.[number-1]
  const index=lesson?Math.min(saved.step[lesson.id]??0,lesson.steps.length):0
  const step=lesson?.steps[index]
  const key=lesson&&step?lesson.id+'/'+step.id:lesson?lesson.id+'/end':''
  const work=saved.work[key]??fresh()
  const view=work.reveal??step
  const slider=step?.slider
  const position=work.pos??slider?.start??0
  const watching=step?.kind==='watch'
  const duration=step?.duration??0
  const passed=step?.beats?.filter(b=>b.at<=time)??[]
  const beat=passed[passed.length-1]
  const demoDone=watching&&time>=duration
  const phase=!step?'over':watching?(demoDone?'dwell':'demo'):work.result?'dwell':'think'
  const stageId=key+'|'+phase+'|'+work.hints.length
  const budget=!step?0:phase==='think'?thinking(step,work.hints.length):
    phase==='dwell'?watching?3500:reading(work.message??''):0
  const left=wait.id===stageId?wait.ms:budget

  useEffect(()=>{
    const abort=new AbortController()
    fail(false)
    fetch('/api/class10/discovery',{signal:abort.signal}).then(async r=>{
      if(r.status===404||r.status===503){onMissing();return}
      const list=await r.json()
      if(!r.ok||!Array.isArray(list)||!list.length)throw Error()
      load(list)
    }).catch(()=>{if(!abort.signal.aborted)fail(true)})
    return ()=>abort.abort()
  },[attempt])
  useEffect(()=>{
    try{sessionStorage.setItem(STORE,JSON.stringify(saved))}catch{/* Storage is optional. */}
  },[saved])

  // Stops exactly where it is: the demonstration clock and any thinking time are both kept.
  const hold=useCallback(()=>{play(false);setMode(m=>m==='running'?'paused':m)},[])

  // A new step starts from its beginning, with nothing selected.
  useEffect(()=>{
    elapsed.current=0;clock(0);play(false);select('');report('')
    if(stage.current)stage.current.scrollTop=0
  },[key])
  useEffect(()=>{if(live)hold()},[live,hold])
  useEffect(()=>{
    const hidden=()=>{if(document.hidden)hold()}
    document.addEventListener('visibilitychange',hidden)
    return ()=>document.removeEventListener('visibilitychange',hidden)
  },[hold])
  // The guided lesson starts each demonstration by itself.
  useEffect(()=>{
    if(mode==='running'&&watching&&!demoDone&&!playing&&!live)play(true)
  },[mode,key,watching,demoDone,playing,live])
  useEffect(()=>{
    if(!playing)return
    let frame=0,last=performance.now()
    const tick=(now:number)=>{
      elapsed.current=Math.min(duration,elapsed.current+Math.max(0,now-last))
      last=now
      clock(elapsed.current)
      if(elapsed.current>=duration){play(false);return}
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[playing,duration,key])

  useEffect(()=>{setWait({id:stageId,ms:budget})},[stageId])
  useEffect(()=>{
    if(mode!=='running'||live||busy||(phase!=='think'&&phase!=='dwell'))return
    let last=Date.now()
    const timer=setInterval(()=>{
      const now=Date.now(),gone=now-last
      last=now
      // Never move on while the learner is typing.
      if(document.activeElement?.matches('.discovery input:not([type=range])'))return
      setWait(w=>({id:stageId,ms:Math.max(0,(w.id===stageId?w.ms:budget)-gone)}))
    },200)
    return ()=>clearInterval(timer)
  },[mode,live,busy,phase,stageId])
  useEffect(()=>{
    if(mode!=='running'||live||busy||!step||wait.id!==stageId||wait.ms>0||!budget)return
    if(phase==='dwell'||step.kind==='predict'){advance();return}
    if(work.hints.length<Math.min(1,step.hints))void send({action:'hint',level:0},true)
    // A fresh challenge is the learner's own test. It waits for them.
    else if(!step.fresh)void send({action:'show'},true)
  },[wait,mode,live,busy])

  useEffect(()=>{onPlaying(mode==='running'||playing)},[mode,playing,onPlaying])
  useEffect(()=>{onEngaged(mode!=='idle')},[mode,onEngaged])
  useEffect(()=>()=>{onPlaying(false);onEngaged(false);onPointing('')},[])
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>follow(feedback.current?.lastElementChild))
    return ()=>cancelAnimationFrame(frame)
  },[work.message,work.hints.length,problem])
  useEffect(()=>{
    if(!playing||!beat)return
    const frame=requestAnimationFrame(()=>follow(said.current))
    return ()=>cancelAnimationFrame(frame)
  },[playing,beat?.say])

  // Fold secondary things away, one level at a time, until the step fits the board it has.
  const fit=useCallback(()=>{
    const el=stage.current
    if(!el)return
    for(let level=0;level<5;level++){
      el.dataset.fit=String(level)
      if(el.scrollHeight<=el.clientHeight+1)break
    }
  },[])
  useLayoutEffect(fit)
  useEffect(()=>{
    const el=stage.current
    if(!el)return
    const observer=new ResizeObserver(()=>resized(n=>n+1))
    observer.observe(el)
    return ()=>observer.disconnect()
  },[!!lesson])

  const cards=view?.cards??[]
  const scene=view?.scene
  const reveal=work.reveal
  const liftCurve=slider?.mode==='lift'&&!reveal?{a:1,h:0,k:position}:undefined
  const curve=liftCurve??scene?.curve
  const beatPoints=watching?passed.flatMap(b=>b.points??[]):undefined
  const points=liftCurve?[{x:0,y:position}]:beatPoints??scene?.points??[]
  const dot=slider?.mode==='input'&&!reveal&&slider.f?{x:position,y:height(slider.f,position)}:undefined
  const fold=slider?.mode==='fold'&&!reveal?position:scene?.fold
  const move=watching&&beat?.move?beat.move:undefined
  const moving=move&&beat?{x:move.x,y:move.from+(move.to-move.from)*Math.min(1,(time-beat.at)/(move.until-beat.at))}:undefined
  const rule=liftCurve?'y = x² '+(position<0?'− '+fmt(-position):'+ '+fmt(position)):scene?.rule??''

  function describe(id:string){
    if(AXIS[id])return AXIS[id]
    if(id==='rule')return 'Rule '+scene?.rule
    if(id==='curve')return 'Curve '+rule
    if(id==='fold'&&fold!==undefined)return 'Mirror line x = '+fmt(fold)
    if(id==='dot'&&dot)return 'Point '+pair(dot)
    if(id==='move'&&moving)return 'Moving point'
    const card=id.startsWith('card')?cards[Number(id.slice(4))]:undefined
    if(card)return card.label+': '+card.value
    const point=id.startsWith('point')?points[Number(id.slice(5))]:undefined
    return point?'Point '+pair(point):''
  }
  const selected=focus?describe(focus):''
  // A selection can outlive the thing it named, for example the dot after it is solved.
  const target=selected?focus:'board'
  useEffect(()=>{onPointing(selected)},[selected,onPointing])

  useEffect(()=>{
    control.current=lesson&&step?{pause:hold,ref:{chapter:'discovery',lesson:lesson.id,step:index,target,
      ...(slider&&!reveal?{value:position}:{}),solved:!!reveal,teaching:false}}:{pause:hold}
    return ()=>{control.current={}}
  },[control,hold,lesson,step,index,target,slider,position,reveal])

  function point(id:string){
    hold()
    if(live)interrupt()
    select(id)
  }
  function update(change:Partial<Work>){
    save(prev=>({...prev,work:{...prev.work,[key]:{...(prev.work[key]??fresh()),...change}}}))
  }
  /** The learner is working on an answer, so give them their thinking time again. */
  function working(change:Partial<Work>){
    if(live)interrupt()
    update(change)
    setWait({id:stageId,ms:budget})
  }
  function go(to:number){
    if(!lesson)return
    play(false)
    if(live)interrupt()
    save(prev=>({...prev,step:{...prev.step,[lesson.id]:to}}))
  }
  function advance(){
    if(!lesson)return
    go(index+1)
    if(index+1>=lesson.steps.length)setMode('idle')
  }
  function open(n:number){
    if(n===number)return
    play(false);setMode('idle')
    if(live)interrupt()
    choose(n)
    const url=new URL(location.href)
    url.searchParams.set('lesson',String(n))
    history.replaceState(history.state,'',url)
  }
  /** Guided teaching from the first step. */
  function start(){
    if(!lesson)return
    if(live)interrupt()
    onResume()
    play(false);elapsed.current=0;clock(0);select('');report('')
    save(prev=>({step:{...prev.step,[lesson.id]:0},
      work:Object.fromEntries(Object.entries(prev.work).filter(([k])=>!k.startsWith(lesson.id+'/')))}))
    setWait({id:'',ms:0})
    run()
  }
  // Said in the same click, so a hold that follows at once already knows a lesson is on.
  function run(){
    setMode('running')
    onPlaying(true)
    onEngaged(true)
  }
  function resume(){
    if(live)interrupt()
    onResume()
    select('')
    run()
  }
  async function send(body:Request,auto=false){
    if(busy||!lesson||!step)return
    if(!auto&&live)interrupt()
    setBusy(true);report('')
    const at=key
    try{
      const r=await fetch('/api/class10/discovery/check',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({lesson:lesson.id,step:index,...body})})
      const data=await r.json()
      if(!r.ok)throw Error(typeof data.detail==='string'?data.detail:'')
      save(prev=>{
        const old=prev.work[at]??fresh()
        const next:Work={...old}
        next.hinted=body.action==='hint'
        if(body.action==='hint')next.hints=[...old.hints,data.message]
        else{
          next.tries=old.tries+1
          next.message=data.message
          if(body.choice!==undefined)next.choice=body.choice
          if(data.correct){
            next.reveal=data.reveal
            next.result=body.action==='show'?'shown':old.tries===0&&!old.hints.length&&!old.helped?'own':'help'
          }
        }
        return {...prev,work:{...prev.work,[at]:next}}
      })
      // Anything the learner asked for deserves time to think about it.
      if(!auto)setWait({id:'',ms:0})
    }catch(e){
      report(e instanceof Error&&e.message?e.message:'Unable to check. Please retry.')
      hold()
    }
    finally{setBusy(false)}
  }
  function submit(){
    if(!step)return
    const typed=work.draft.trim()?parse(work.draft):null
    if(work.draft.trim()&&!typed){report('Enter numbers, separated by commas.');return}
    const values=typed??(step.kind==='zeros'?work.marks:slider?[position]:[])
    if(!values.length){report(slider?'Mark an input first.':'Enter a number first.');return}
    void send({action:'answer',values})
  }
  function explain(){
    hold()
    update({helped:true})
    ask({en:'Explain what I am pointing at. Leave the answer for me.',
      hi:'मैं जिस पर इशारा कर रहा हूँ उसे समझाइए। उत्तर मुझे खोजने दें।',
      hinglish:'Jo maine select kiya hai use samjhao. Answer mujhe find karne do.'}[lang])
  }
  function playDemo(){
    if(live)interrupt()
    if(elapsed.current>=duration){elapsed.current=0;clock(0)}
    select('')
    play(true)
  }

  if(!lesson)return <div className="discovery dl-loading" role="status">
    {failed?<>Lessons unavailable. <button type="button" onClick={()=>retry(n=>n+1)}>Retry</button></>:'Loading lesson…'}
  </div>

  const done=!!work.result
  const graded=lesson.steps.filter(s=>s.kind!=='predict'&&s.kind!=='watch')
  const answerForm=step&&!done&&(step.kind==='zeros'||step.kind==='number')
  const seconds=Math.ceil(left/1000)
  const status=!step?'Lesson complete':
    mode==='idle'?'Press Start lesson for guided teaching.':
    mode==='paused'?'Paused here. Hold to ask, or resume.':
    phase==='demo'?'Watch the board.':
    phase==='dwell'?'Next step in '+seconds+'s':
    step.kind==='predict'?'Make a guess, or just watch · '+seconds+'s':
    seconds>0?'Thinking time · '+seconds+'s':'Take your time. Answer, or choose Show me.'
  // Only the newest feedback stays open. Anything earlier folds away.
  const hintIsNewest=!done&&!!work.hints.length&&(work.hinted||!work.message)
  const latestHint=hintIsNewest?work.hints[work.hints.length-1]:''
  const latestMessage=hintIsNewest?'':work.message
  const earlier=[...work.hints.slice(0,latestHint?-1:undefined),...(hintIsNewest&&work.message?[work.message]:[])]
  const next=step&&<button type="button" className={done||watching?'dl-next dl-main':'dl-next'} onClick={()=>advance()}>
    {done||watching?index+1===lesson.steps.length?'Finish':'Next':'Skip'}</button>

  return <div className="discovery" data-mode={mode} data-replying={replying||undefined}>
    <nav className="dl-tabs" aria-label="Polynomials lessons">
      {lessons!.map((l,i)=><button type="button" key={l.id} aria-current={i+1===number?'page':undefined} onClick={()=>open(i+1)}>
        <small>Lesson {i+1}</small><span>{l.title}</span></button>)}
    </nav>
    <div className="dl-head">
      {index>0&&<button type="button" className="dl-back" aria-label="Back" onClick={()=>go(index-1)}>‹</button>}
      <h2>{step?step.title:'What you found'}</h2>
      <span className="dl-count">{step?index+1+' / '+lesson.steps.length:'Done'}</span>
      {next}
      {!step&&number<lessons!.length&&<button type="button" className="dl-next dl-main" onClick={()=>open(number+1)}>Next lesson</button>}
    </div>
    <div className="dl-stage" ref={stage} data-feedback={!!(latestHint||latestMessage)||undefined}>
      {step&&scene&&<>
        {index===0&&<p className="dl-question">{lesson.opener}</p>}
        <ol className="dl-cards">
          {cards.map((card,i)=><li key={i}>
            <button type="button" data-target={'card'+i} aria-pressed={focus==='card'+i} onClick={()=>point('card'+i)}>
              <small>{card.label}</small><b>{card.value}</b>
            </button></li>)}
        </ol>
        <p className="dl-prompt">{step.body}</p>
        <div className="dl-graph">
          <button type="button" className="dl-rule" data-target="rule" aria-pressed={focus==='rule'} onClick={()=>point('rule')}>{rule}</button>
          <DiscoveryGraph scene={scene} curve={curve} points={points} fold={fold} dot={dot} moving={moving}
            focus={focus} onPoint={point}/>
          <div className="dl-work" aria-live="polite">{
            watching?beat?.work??'y = 0  ·  x = ?':
            dot?'x = '+fmt(dot.x)+'  →  height '+fmt(dot.y):
            liftCurve?'Lowest point '+pair({x:0,y:position}):
            slider?.mode==='fold'&&!reveal?'Line at x = '+fmt(position):
            scene.work??'y = 0  ·  x = ?'}</div>
        </div>

        {watching&&<div className="dl-demo">
          {mode==='idle'&&<button type="button" onClick={()=>playing?play(false):playDemo()}>
            {playing?'Pause demo':demoDone?'Replay demo':time?'Resume demo':'Play demo'}</button>}
          <progress max={duration} value={time} aria-label="Demonstration progress"/>
          {beat&&<p className="dl-say" ref={said} aria-live="polite">{beat.say}</p>}
        </div>}

        {slider&&!done&&<label className="dl-slider">
          <span>{slider.label} <output>{fmt(position)}</output></span>
          <input type="range" min={slider.min} max={slider.max} step={slider.step} value={position}
            onChange={e=>working({pos:Number(e.target.value)})}/>
        </label>}

        {(step.kind==='predict'||step.kind==='choice')&&!done&&<div role="group" aria-label="Answers"
          className={step.choices!.some(c=>c.length>18)?'dl-choices dl-long':'dl-choices'}>
          {step.choices!.map((choice,i)=><button type="button" key={i} aria-pressed={work.choice===i}
            disabled={busy||done} onClick={()=>send({action:'answer',choice:i})}>{choice}</button>)}
        </div>}

        {answerForm&&<form className="dl-answer" onSubmit={e=>{e.preventDefault();submit()}}>
          {step.kind==='zeros'&&slider&&<>
            <button type="button" onClick={()=>working({marks:work.marks.includes(position)?work.marks:[...work.marks,position].slice(-4)})}>
              Mark x = {fmt(position)}</button>
            {work.marks.map(mark=><button type="button" key={mark} className="dl-mark" aria-label={'Remove mark '+fmt(mark)}
              onClick={()=>working({marks:work.marks.filter(m=>m!==mark)})}>{fmt(mark)} ×</button>)}
          </>}
          {!slider&&<input aria-label="Your zeros" maxLength={40} placeholder="Zeros, separated by commas"
            value={work.draft} onChange={e=>working({draft:e.target.value})}/>}
          <button type="submit" className="dl-main" disabled={busy}
            aria-label={step.kind==='zeros'&&slider?'Check my marks':undefined}>
            {step.kind==='zeros'?(slider?<>Check<span className="dl-wide"> my marks</span></>:'Check'):
              slider?.mode==='fold'?'Check this line':slider?.mode==='lift'?'Check c = '+fmt(position):'Check x = '+fmt(position)}</button>
        </form>}

        <div className="dl-feedback" role="status" ref={feedback}>
          {latestMessage&&<p className={done?'dl-right':'dl-retry'}>
            <b>{done?step.kind==='predict'?'Your prediction':work.result==='shown'?'Worked answer':'Yes':'Not yet'}</b> {latestMessage}</p>}
          {latestHint&&<p className="dl-hint"><b>Hint</b> {latestHint}</p>}
          {problem&&<p className="dl-retry">{problem}</p>}
        </div>
        {earlier.length>0&&<details className="dl-history"><summary>Earlier help ({earlier.length})</summary>
          {earlier.map((text,i)=><p key={i}>{text}</p>)}</details>}
        {selected&&<p className="dl-selected">{selected}</p>}
      </>}

      {!step&&<ul className="dl-summary">
        {graded.map(s=><li key={s.id}><span>{s.title}</span><b>{
          {own:'On your own',help:'With help',shown:'Shown to you',none:'Skipped'}[saved.work[lesson.id+'/'+s.id]?.result??'none']}</b></li>)}
      </ul>}
    </div>

    <div className="dl-bar">
      <p className="dl-state" role="status">{status}</p>
      <div className="dl-actions">
        {mode==='idle'?<button type="button" className="dl-start" onClick={start}>Start lesson</button>:
          mode==='running'?<button type="button" className="dl-start" onClick={hold}>Pause</button>:
          <button type="button" className="dl-start" aria-label="Resume lesson" onClick={resume}>Resume<span className="dl-wide"> lesson</span></button>}
        {mode==='paused'&&<button type="button" aria-label="Restart" title="Restart lesson" onClick={start}>↻<span className="dl-wide"> Restart</span></button>}
        {step&&!done&&work.hints.length<step.hints&&<button type="button" className="dl-help" disabled={busy}
          onClick={()=>send({action:'hint',level:work.hints.length})}>{work.hints.length?'Hint 2':'Hint'}</button>}
        {step&&!done&&!watching&&step.kind!=='predict'&&<button type="button" className="dl-help" disabled={busy} onClick={()=>send({action:'show'})}>Show me</button>}
        {step&&<button type="button" className="dl-ask" onClick={explain}>Ask the tutor</button>}
      </div>
    </div>
  </div>
}
