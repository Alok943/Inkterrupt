import {useCallback,useEffect,useRef,useState,type MutableRefObject,type ReactNode} from 'react'
import type {PracticeControl} from '../curated/Practice'
import {follow} from '../follow'
import {Board,type Item} from './Board'
import {usePlayback} from './usePlayback'

// One lesson, one thing at a time: a sentence with its picture, or one question.
// Hints, feedback and answers arrive from the server only when earned or asked for.
type Line={say:string,audio?:string,board?:Item[],clear?:boolean}
type Step={id:string,section:string,kind:'teach'|'ask',label?:string,lines?:Line[],
  type?:'choice'|'number'|'pick',prompt?:string,practice?:boolean,options?:string[],board?:Item[],ask?:Line,hints?:number}
export type Topic={n:number,title:string,goal:string,source:string,next:number|null,steps:Step[],narrated:number,lines:number}
type Work={hints:number,tries:number,result?:'own'|'help'|'shown',reveal?:Item[],explain?:Line,
  choice?:number,picks:number[],draft:string,helped?:boolean}
type Utter={key:number,line:Line,then:'line'|'step'|'wait',kind:'teach'|'ask'|'hint'|'wrong'|'right'}
type Saved={step:number,work:Record<string,Work>}
type Request={action:'answer'|'hint'|'show',choice?:number,picks?:number[],value?:number,level?:number}
type Props={
  topic:Topic, muted:boolean, control:MutableRefObject<PracticeControl>, live:boolean, voiceStatus:string,
  interrupt:()=>void, onState:(running:boolean,engaged:boolean)=>void, onResume:()=>void,
  reply?:ReactNode, dock:ReactNode
}

const fresh=():Work=>({hints:0,tries:0,picks:[],draft:''})
const storeKey=(n:number)=>'inkterrupt.course.v1.'+n
function restore(topic:Topic):Saved{
  try{
    const saved=JSON.parse(sessionStorage.getItem(storeKey(topic.n))||'')
    if(Number.isInteger(saved.step)&&saved.step>=0&&saved.step<topic.steps.length&&typeof saved.work==='object')return saved
  }catch{/* Storage is optional. */}
  return {step:0,work:{}}
}
export function parseNumber(text:string){
  const match=text.replace(/−/g,'-').replace(/\s/g,'').replace(/^[a-z]=/i,'')
    .match(/^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(?:\/(\d+(?:\.\d+)?))?$/)
  if(!match||match[2]&&!Number(match[2]))return null
  return Number(match[1])/Number(match[2]??1)
}
const LABEL={teach:'',ask:'Your turn',hint:'Hint',wrong:'Not yet',right:'✓'}
const RESULT={own:'On your own',help:'With help',shown:'Shown to you'}

/** The board at this moment. Later items with the same id replace earlier ones. */
function boardAt(step:Step|undefined,line:number,progress:number,work:Work){
  if(!step)return []
  const items=new Map<string,Item&{isNew?:boolean}>()
  if(step.kind==='teach')step.lines!.slice(0,line+1).forEach((entry,i)=>{
    if(entry.clear)items.clear()
    for(const item of entry.board??[])if(i<line||(item.at??0)<=progress)items.set(item.id,{...item,isNew:i===line})
  })
  else{
    for(const item of step.board??[])items.set(item.id,item)
    for(const item of work.reveal??[])items.set(item.id,{...item,isNew:true})
  }
  return [...items.values()]
}

export function CourseLesson({topic,muted,control,live,voiceStatus,interrupt,onState,onResume,reply,dock}:Props){
  const [saved,setSaved]=useState(()=>restore(topic))
  const [line,setLine]=useState(0)
  const [mode,setMode]=useState<'idle'|'running'|'paused'|'done'>('idle')
  const [utter,setUtter]=useState<Utter|null>(null)
  const [selected,select]=useState('')
  const [busy,setBusy]=useState(false)
  const [problem,report]=useState('')
  const [left,setLeft]=useState(0)
  const keys=useRef(0)
  const stage=useRef<HTMLDivElement>(null)
  const index=saved.step
  const step:Step|undefined=topic.steps[index]
  const work=(step&&saved.work[step.id])||fresh()
  const solved=!!work.result
  const current=useRef('')
  current.current=step?.id??''

  const running=mode==='running'&&!live
  const playback=usePlayback(utter,running,muted,ended,()=>{hold();report('Tap Resume to hear the narration.')})

  // Stops exactly where it is: the clip position and the thinking time are both kept.
  const {silence}=playback
  const hold=useCallback(()=>{silence();setMode(m=>m==='running'?'paused':m)},[silence])

  function say(next:Line,then:Utter['then'],kind:Utter['kind']){
    setUtter({key:++keys.current,line:next,then,kind})
  }
  function enter(to:number,answered=saved.work){
    const next=topic.steps[to]
    select('');report('');setLine(0)
    if(stage.current)stage.current.scrollTop=0
    if(!next){
      silence()
      setUtter(null);setMode('done')
      // A reload starts the finished lesson from the beginning. The results stay on screen now.
      setSaved(s=>({...s,step:0}))
      try{
        const done=JSON.parse(localStorage.getItem('inkterrupt.course.done')||'[]')
        localStorage.setItem('inkterrupt.course.done',JSON.stringify([...new Set([...done,topic.n])]))
      }catch{/* Storage is optional. */}
      return
    }
    setSaved(s=>({...s,step:to}))
    const old=answered[next.id]
    if(next.kind==='teach')say(next.lines![0],next.lines!.length>1?'line':'step','teach')
    else if(old?.result)say(old.explain!,'step','right')
    else say(next.ask!,'wait','ask')
  }
  function ended(){
    if(!step||!utter)return
    if(utter.then==='step')enter(index+1)
    else if(utter.then==='line'){
      const to=line+1
      setLine(to)
      say(step.lines![to],to+1<step.lines!.length?'line':'step','teach')
    }
  }
  // Said in the same click, so a hold that follows at once already knows a lesson is on.
  function run(){
    setMode('running')
    onState(true,true)
  }
  function start(){
    if(live)interrupt()
    onResume()
    setSaved({step:0,work:{}})
    enter(0,{})
    run()
  }
  function resume(){
    if(live)interrupt()
    onResume()
    select('');report('')
    if(!utter)enter(index)
    run()
  }
  function move(to:number){
    if(live)interrupt()
    onResume()
    silence()
    enter(Math.max(0,to))
    if(to<topic.steps.length)run()
  }
  function skip(){
    if(!step)return
    if(step.kind==='teach'&&line+1<step.lines!.length){
      if(live)interrupt()
      onResume()
      silence()
      setLine(line+1)
      say(step.lines![line+1],line+2<step.lines!.length?'line':'step','teach')
      run()
    }else move(index+1)
  }

  function update(change:Partial<Work>){
    if(!step)return
    const id=step.id
    setSaved(s=>({...s,work:{...s.work,[id]:{...(s.work[id]??fresh()),...change}}}))
  }
  const budget=(hints:number)=>step?.practice?30000:hints?14000:18000
  /** The learner is working on an answer, so give them their thinking time again. */
  function working(change:Partial<Work>){
    if(live)interrupt()
    update(change)
    remaining.current=budget(work.hints)
  }
  async function send(body:Request,auto=false){
    if(busy||!step||step.kind!=='ask')return
    if(!auto&&live)interrupt()
    setBusy(true);report('')
    const id=step.id
    try{
      const r=await fetch('/api/class10/course/check',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({topic:topic.n,step:index,...body})})
      const data=await r.json()
      if(!r.ok)throw Error(typeof data.detail==='string'?data.detail:'')
      if(current.current!==id)return
      // Answering or asking for help carries the lesson on. An automatic hint never restarts a paused one.
      if(!auto){onResume();run()}
      if(body.action==='hint'){
        update({hints:work.hints+1})
        say(data.line,'wait','hint')
        return
      }
      const change:Partial<Work>=body.action==='show'?{}:{tries:work.tries+1,choice:body.choice}
      if(!data.correct){
        update(change)
        say(data.line,'wait','wrong')
        return
      }
      update({...change,reveal:data.reveal,explain:data.line,
        result:body.action==='show'?'shown':!work.tries&&!work.hints&&!work.helped?'own':'help'})
      select('')
      say(data.line,'step','right')
    }catch(e){
      report(e instanceof Error&&e.message?e.message:'Unable to check. Please retry.')
      hold()
    }finally{setBusy(false)}
  }

  // Thinking time starts once the question has been asked. A fresh challenge is never answered for them.
  const thinking=running&&playback.over&&utter?.then==='wait'&&!solved&&!busy
  const remaining=useRef(0)
  useEffect(()=>{remaining.current=budget(work.hints);setLeft(remaining.current)},[utter?.key])
  useEffect(()=>{
    if(!thinking)return
    let last=Date.now()
    const timer=setInterval(()=>{
      const now=Date.now(),gone=now-last
      last=now
      if(document.activeElement?.matches('.cl input'))return
      remaining.current-=gone
      setLeft(Math.max(0,remaining.current))
      if(remaining.current>0)return
      clearInterval(timer)
      if(work.hints<Math.min(step!.hints!,step!.practice?1:2))void send({action:'hint',level:work.hints},true)
      else if(!step!.practice)void send({action:'show'},true)
    },250)
    return ()=>clearInterval(timer)
  },[thinking,utter?.key])

  useEffect(()=>{if(live)hold()},[live,hold])
  useEffect(()=>{
    const hidden=()=>{if(document.hidden)hold()}
    document.addEventListener('visibilitychange',hidden)
    return ()=>document.removeEventListener('visibilitychange',hidden)
  },[hold])
  useEffect(()=>{onState(mode==='running',mode==='running'||mode==='paused')},[mode])
  useEffect(()=>()=>onState(false,false),[])
  useEffect(()=>{
    try{sessionStorage.setItem(storeKey(topic.n),JSON.stringify(saved))}catch{/* Storage is optional. */}
  },[saved])

  const idle=mode==='idle'
  // Before the start, show the concrete problem and nothing else.
  const items=idle?boardAt(topic.steps[0],1,1,fresh()).map(i=>({...i,isNew:false})):boardAt(step,line,playback.progress,work)
  const target=items.some(i=>i.id===selected)?selected:'board'
  useEffect(()=>{
    control.current={pause:hold,ref:idle||!step?undefined:
      {chapter:'course',topic:topic.n,step:index,line,target,solved,teaching:false}}
    return ()=>{control.current={}}
  },[control,hold,idle,index,line,target,solved])
  const signature=items.map(i=>i.id+(i.isNew?'+':'')).join()
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>{
      const added=stage.current?.querySelectorAll('[data-new]')
      if(added?.length)follow(added[added.length-1])
    })
    return ()=>cancelAnimationFrame(frame)
  },[signature,!!reply])

  function point(id:string){
    hold()
    if(live)interrupt()
    select(id)
  }

  if(mode==='done'){
    const asked=topic.steps.filter(s=>s.kind==='ask')
    return <div className="cl cl-end">
      <div className="cl-scroll">
        <p className="cl-eyebrow">Topic {topic.n} complete</p>
        <h1>{topic.title}</h1>
        <ul className="cl-results">{asked.map(s=><li key={s.id}>
          <span>{s.prompt}</span><b>{RESULT[saved.work[s.id]?.result as keyof typeof RESULT]??'Skipped'}</b></li>)}</ul>
        <p className="cl-source">{topic.source}</p>
        <div className="cl-end-actions">
          {topic.next?<a className="cl-primary" href={'?topic=playground&class=10&course='+topic.next}>Next: Topic {topic.next}</a>:
            <a className="cl-primary" href="?page=course&class=10&chapter=2">Back to topics</a>}
          <button type="button" onClick={start}>Do this lesson again</button>
          {topic.next&&<a href="?page=course&class=10&chapter=2">All topics</a>}
        </div>
      </div>
      {reply}
    </div>
  }

  if(idle){
    const begun=index>0
    return <div className="cl cl-start">
      <div className="cl-scroll">
        <p className="cl-eyebrow">Chapter 2 · Topic {topic.n}</p>
        <h1>{topic.title}</h1>
        <p className="cl-goal">{topic.goal}</p>
        <Board items={items} selected=""/>
      </div>
      {reply}
      <div className="cl-foot">
        <button type="button" className="cl-primary cl-go" onClick={begun?resume:start}>{begun?'Resume lesson':'Start lesson'}</button>
        {begun&&<button type="button" className="cl-quiet" onClick={start}>Start from the beginning</button>}
        <p className="cl-note">{topic.narrated===topic.lines?'With Hinglish narration':
          topic.narrated?'Some lines have narration. The rest show as captions.':'Captions only. Narration is not recorded yet.'}</p>
      </div>
    </div>
  }

  const asking=step?.kind==='ask'
  const tone=utter?.kind==='right'&&work.result==='shown'?'Answer':utter?LABEL[utter.kind]:''
  const status=live?voiceStatus:mode==='paused'?'Paused. Resume carries on from this exact spot.':
    !asking?'Listen and watch':solved?'Here is why':
    thinking&&left>0&&!(step.practice&&work.hints)?'Your turn · help in '+Math.ceil(left/1000)+'s':'Your turn'

  return <div className="cl" data-mode={mode} data-asking={asking||undefined}>
    <div className="cl-progress">
      <span><b>{step!.section}</b>{step!.label&&<small> · {step!.label}</small>}</span>
      <span aria-label={'Step '+(index+1)+' of '+topic.steps.length}>{index+1} / {topic.steps.length}</span>
      <ol aria-hidden="true">{topic.steps.map((s,i)=><li key={s.id} data-done={i<index||undefined} data-now={i===index||undefined}/>)}</ol>
    </div>

    <div className="cl-scroll" ref={stage}>
      <Board items={items} selected={selected} onSelect={point}/>
    </div>

    {reply??<div className="cl-now">
      {asking&&<div className="cl-question">
        <p className="cl-prompt">{step!.prompt}</p>
        {!solved&&step!.type==='choice'&&<div role="group" aria-label="Answers" className="cl-options">
          {step!.options!.map((option,i)=><button type="button" key={i} disabled={busy} aria-pressed={work.choice===i}
            onClick={()=>send({action:'answer',choice:i})}>{option}</button>)}
        </div>}
        {!solved&&step!.type==='pick'&&<div role="group" aria-label="Answers" className="cl-options">
          {step!.options!.map((option,i)=><button type="button" key={i} aria-pressed={work.picks.includes(i)}
            onClick={()=>working({picks:work.picks.includes(i)?work.picks.filter(p=>p!==i):[...work.picks,i]})}>{option}</button>)}
          <button type="button" className="cl-check" disabled={busy||!work.picks.length}
            onClick={()=>send({action:'answer',picks:work.picks})}>Check</button>
        </div>}
        {!solved&&step!.type==='number'&&<form className="cl-options" onSubmit={e=>{
          e.preventDefault()
          const value=parseNumber(work.draft)
          if(value===null){report('Type a number, such as -3 or 5/2.');return}
          void send({action:'answer',value})
        }}>
          <input aria-label="Your answer" placeholder="Your answer" autoComplete="off" maxLength={12}
            value={work.draft} onChange={e=>working({draft:e.target.value})}/>
          <button type="submit" className="cl-check" disabled={busy}>Check</button>
        </form>}
      </div>}
      {utter&&<div className="cl-caption" data-kind={utter.kind}>
        <p aria-live="polite" lang="hi">{tone&&<b>{tone} </b>}{utter.line.say}</p>
        <progress max={1} value={playback.progress} aria-label={playback.narrated?'Narration':'Reading time'}/>
      </div>}
      {problem&&<p className="cl-problem" role="alert">{problem}</p>}
      {asking&&!solved&&<div className="cl-help">
        {work.hints<step!.hints!&&<button type="button" disabled={busy}
          onClick={()=>send({action:'hint',level:work.hints})}>{work.hints?'Another hint':'Hint'}</button>}
        <button type="button" disabled={busy} onClick={()=>send({action:'show'})}>Show me</button>
      </div>}
    </div>}

    <div className="cl-foot">
      <p className="cl-status" role="status">{status}</p>
      <div className="cl-controls">
        <button type="button" aria-label="Previous step" disabled={!index} onClick={()=>move(index-1)}>‹</button>
        {mode==='running'?<button type="button" className="cl-primary" onClick={hold}>Pause</button>:
          <button type="button" className="cl-primary" onClick={resume}>Resume</button>}
        <button type="button" aria-label={asking&&!solved?'Skip question':'Next'} onClick={skip}>
          {asking&&!solved?'Skip':'›'}</button>
        {dock}
      </div>
    </div>
  </div>
}
