import recordings from './recordings.json'
import {useEffect,useRef,useState,type FormEvent,type ReactNode} from 'react'
import './reflection.css'
import './lesson.css'

// A clip is usable only while the matching caption is unchanged.
const tracks:Record<string,Record<string,string[]>>=recordings
// One clock drives each caption and its drawing, so Pause and Replay control both.

export type Control={key:string,label:string,unit?:string}&({min:number,max:number,step?:number}|{choices:[number,string][]})
export type Values=Record<string,number>
export type Step={
  id:string,section:string,title:string,kind:'teach'|'choice'|'number'|'play',beats:string[],
  prompt?:string,options?:string[],answer?:number,unit?:string,signed?:boolean,
  wrong?:Record<string,string>,hints?:string[],right?:string,
  controls?:Control[],start?:Values,readout?:(values:Values)=>string
}
export type Frame={id:string,beat:number,p:number,values:Values,solved:boolean}
export type Lesson={
  id:string,eyebrow:string,title:string,heading:string,intro:string,outline:string[],done:string,
  steps:Step[],scene:(frame:Frame)=>ReactNode
}

/* Short makers keep the lesson files readable. */
export const teach=(id:string,section:string,title:string,...beats:string[]):Step=>({id,section,title,kind:'teach',beats})
export const choice=(id:string,section:string,title:string,say:string,prompt:string,options:string[],answer:number,
  wrong:Record<string,string>,hints:string[],right:string):Step=>({id,section,title,kind:'choice',beats:[say],prompt,options,answer,wrong,hints,right})
export const number=(id:string,section:string,title:string,say:string,prompt:string,answer:number,unit:string,
  wrong:Record<string,string>,hints:string[],right:string,signed=false):Step=>({id,section,title,kind:'number',beats:[say],prompt,answer,unit,wrong,hints,right,signed})
export const play=(id:string,section:string,title:string,say:string,controls:Control[],start:Values,readout?:(v:Values)=>string):Step=>
  ({id,section,title,kind:'play',beats:[say],controls,start,readout})

const duration=(text:string)=>Math.min(12000,Math.max(3800,1800+text.split(/\s+/).length*390))
const clamp=(n:number)=>Math.min(1,Math.max(0,n))
const reducedMotion=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches

type Answer={picked?:number,message?:string,solved?:boolean,shown?:boolean,missed?:boolean,hints:number}
const BLANK:Answer={hints:0}

/** next, when given, offers the following topic once a lesson is finished. */
export type Next={title:string,open:()=>void}

export function LessonPlayer({lesson,onBack,next}:{lesson:Lesson,onBack:()=>void,next?:Next}){
  const {steps}=lesson
  const store='inkterrupt.science.'+lesson.id
  const [mode,setMode]=useState<'start'|'lesson'|'done'>('start')
  const [index,setIndex]=useState(0)
  const [beat,setBeat]=useState(0)
  const [time,setTime]=useState(0)
  const [paused,setPaused]=useState(false)
  const [answers,setAnswers]=useState<Record<string,Answer>>({})
  const [chosen,setChosen]=useState<Record<string,Values>>({})
  const [draft,setDraft]=useState('')
  const [still]=useState(reducedMotion)
  const [saved]=useState(()=>{try{return Number(sessionStorage.getItem(store))||0}catch{return 0}})

  const step=steps[index],text=step.beats[beat],length=duration(text)
  const answer=answers[step.id]??BLANK
  const asks=step.kind==='choice'||step.kind==='number'
  const solved=!!(answer.solved||answer.shown)
  const teaching=step.kind==='teach'
  const running=mode==='lesson'&&!paused
  const recording=tracks[lesson.id]?.[step.id+'-'+beat]
  const url=recording?.[1]===text?'/showcase-audio/'+recording[0]:''
  const media=useRef<HTMLAudioElement>(null)
  const [replay,restart]=useState(0)
  const [failed,fail]=useState('')
  const [muted,mute]=useState(false)
  const voiced=url && failed!==url && !solved
  const played=time>=length
  const values={...step.start,...chosen[step.id]}

  useEffect(()=>{
    if(!running||played)return
    const audio=media.current
    if(audio && voiced){
      let active=true,frame=0
      const finish=()=>{if(active)setTime(length)}
      const fallback=()=>{if(active)fail(url)}
      const tick=()=>{
        if(!active)return
        if(audio.duration>0 && Number.isFinite(audio.duration))
          setTime(Math.min(length-.01,length*audio.currentTime/audio.duration))
        frame=requestAnimationFrame(tick)
      }
      audio.onended=finish
      audio.onerror=fallback
      const timeout=window.setTimeout(()=>{if(audio.currentTime===0)fallback()},8500)
      audio.play().catch(fallback)
      frame=requestAnimationFrame(tick)
      return ()=>{
        active=false
        window.clearTimeout(timeout)
        cancelAnimationFrame(frame)
        audio.onended=null
        audio.onerror=null
        audio.pause()
      }
    }
    let frame=0,last=performance.now()
    const tick=(now:number)=>{
      const gone=Math.max(0,now-last)
      last=now
      setTime(t=>t+gone)
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[running,played,index,beat,voiced,replay,url,length])

  // Teaching moves on by itself. Anything that asks the learner to act waits.
  useEffect(()=>{if(running&&teaching&&played)forward()},[running,teaching,played])

  // A lesson in a hidden tab must not run ahead of the learner.
  useEffect(()=>{
    const hide=()=>{if(document.hidden)setPaused(true)}
    document.addEventListener('visibilitychange',hide)
    return ()=>document.removeEventListener('visibilitychange',hide)
  },[])

  // A long lesson can be picked up again in the same tab.
  useEffect(()=>{
    if(mode==='start')return
    try{sessionStorage.setItem(store,String(mode==='done'?0:index))}catch{/* Private windows may refuse. */}
  },[mode,index,store])

  function open(next:number){setIndex(next);setBeat(0);setTime(0);setDraft('')}
  function forward(){
    setPaused(false)
    if(teaching&&beat<step.beats.length-1){setBeat(beat+1);setTime(0)}
    else if(index<steps.length-1)open(index+1)
    else setMode('done')
  }
  function back(){
    setPaused(false)
    if(beat>0){setBeat(beat-1);setTime(0)}
    else if(index>0)open(index-1)
  }
  function begin(at=0){
    setAnswers({});setChosen({});setPaused(false)
    open(Math.min(at,steps.length-1));setMode('lesson')
  }

  const update=(change:Partial<Answer>)=>setAnswers(all=>({...all,[step.id]:{...(all[step.id]??BLANK),...change}}))
  const right=()=>update({solved:true,message:'सही। '+step.right})
  function choose(option:number){
    if(solved)return
    if(option===step.answer){update({picked:option});right();setTime(0)}
    else update({picked:option,missed:true,message:step.wrong?.[option]??'यह नहीं। एक बार diagram फिर देखो।'})
  }
  function submit(event:FormEvent){
    event.preventDefault()
    if(solved)return
    const value=Number(draft.trim().replace(/−/g,'-').replace(',','.'))
    if(!draft.trim()||!Number.isFinite(value)){update({message:'सिर्फ़ number लिखो।'});return}
    if(Math.abs(value-step.answer!)<=.01){right();setTime(0)}
    else update({missed:true,message:step.wrong?.[String(value)]??(step.signed&&Math.abs(value)===Math.abs(step.answer!)?
      'Number सही है, sign देखो। Sign convention लगाओ।':'यह नहीं। दिए गए numbers और formula एक बार फिर लिखो।')})
  }
  function show(){
    const value=step.kind==='number'?step.answer+(step.unit?' '+step.unit:''):step.options![step.answer!]
    update({shown:true,picked:step.answer,message:'Answer: '+value+'। '+step.right});setTime(0)
  }
  const set=(key:string,value:number)=>setChosen(all=>({...all,[step.id]:{...all[step.id],[key]:value}}))

  // Each drawing finishes early in its caption, leaving time to look at it.
  const p=still?1:clamp(time/(length*.6))
  const hints=step.hints??[]

  function panel(){
    if(step.kind==='teach')return null
    if(step.kind==='play')return <div className="rx-task">
      {step.controls!.map(control=>'choices' in control?
        <div className="rx-options sx-segment" key={control.key} role="group" aria-label={control.label}>
          <span>{control.label}</span>
          {control.choices.map(([value,label])=><button type="button" key={value} aria-pressed={values[control.key]===value} onClick={()=>set(control.key,value)}>{label}</button>)}
        </div>:
        <label className="rx-slider" key={control.key}><span>{control.label}</span>
          <input type="range" min={control.min} max={control.max} step={control.step??1} value={values[control.key]} aria-label={control.label}
            onChange={e=>set(control.key,Number(e.target.value))}/>
          <output>{values[control.key]}{control.unit?' '+control.unit:''}</output></label>)}
      {tracks[lesson.id]&&<button type="button" className="rx-back"
        disabled={Object.keys(values).every(k=>values[k]===step.start?.[k])}
        onClick={()=>setChosen(all=>({...all,[step.id]:{}}))}>Reset controls</button>}
      {step.readout&&<p className="sx-readout" role="status">{step.readout(values)}</p>}
    </div>
    return <div className="rx-task">
      <p className="rx-prompt">{step.prompt}</p>
      {step.options&&<div className="rx-options">{step.options.map((option,i)=><button type="button" key={option} disabled={solved&&i!==step.answer}
        aria-pressed={answer.picked===i} onClick={()=>choose(i)}>{option}</button>)}</div>}
      {step.kind==='number'&&<form className="rx-number" onSubmit={submit}>
        {step.signed&&<button type="button" aria-label="Change sign" disabled={solved}
          onClick={()=>setDraft(d=>/^[-−]/.test(d)?d.slice(1):'-'+d)}>±</button>}
        <input inputMode="decimal" maxLength={9} value={solved?String(step.answer):draft} disabled={solved} onChange={e=>setDraft(e.target.value)} aria-label="Your answer"/>
        {step.unit&&<span>{step.unit}</span>}<button type="submit" className="rx-solid" disabled={solved||!draft.trim()}>Check</button>
      </form>}
      {answer.message&&<p className="rx-feedback" role="status" data-ok={solved||undefined}>{answer.message}</p>}
      {!solved&&hints.length>0&&<div className="rx-help">
        {answer.hints<hints.length&&<button type="button" onClick={()=>update({hints:answer.hints+1,message:hints[answer.hints]})}>{answer.hints?'Another hint':'Hint'}</button>}
        {(answer.hints>=hints.length||(answer.missed&&answer.hints>0))&&<button type="button" onClick={show}>Show me</button>}
      </div>}
    </div>
  }

  const graded=steps.filter(s=>s.kind==='choice'||s.kind==='number').map(s=>answers[s.id])
  const alone=graded.filter(a=>a?.solved&&!a.missed&&!a.hints).length

  return <div className="rx-page">
    {mode==='lesson'&&url&&<audio ref={media} key={url+replay} src={url} muted={muted} preload="auto"/>}
    <header className="rx-bar" data-voiced={mode==='lesson'&&url?true:undefined}>
      <button type="button" className="rx-back" onClick={onBack}>‹ Back</button>
      <strong>{lesson.title}</strong>
      {mode==='lesson'&&url&&(failed===url?
        <button type="button" className="rx-back" onClick={()=>{fail('');restart(r=>r+1);setTime(0);setPaused(false)}}>Retry sound</button>:
        <button type="button" className="rx-back" aria-pressed={muted} onClick={()=>mute(v=>!v)}>{muted?'Unmute':'Mute'}</button>)}
      <span>{mode==='lesson'?(index+1)+' / '+steps.length:''}</span>
    </header>

    {mode==='start'&&<main className="rx-cover">
      <p className="rx-eyebrow">{lesson.eyebrow}</p>
      <h1>{lesson.heading}</h1>
      <p>{lesson.intro}</p>
      <ol className="sx-outline">{lesson.outline.map(item=><li key={item}>{item}</li>)}</ol>
      <button type="button" className="rx-go" onClick={()=>begin()}>Start lesson</button>
      {saved>0&&<button type="button" onClick={()=>begin(saved)}>Resume at step {saved+1}</button>}
      <small>{url?'Hinglish audio and captions · Sarvam':'Hinglish captions'}</small>
    </main>}

    {mode==='done'&&<main className="rx-cover">
      <p className="rx-eyebrow">Lesson complete</p>
      <h1>{lesson.done}</h1>
      <p>{alone} of {graded.length} questions solved on your own.</p>
      <ol className="sx-outline">{lesson.outline.map(item=><li key={item}>{item}</li>)}</ol>
      {next&&<button type="button" className="rx-go" onClick={next.open}>Next: {next.title} ›</button>}
      <div className="rx-row"><button type="button" className={next?undefined:'rx-solid'} onClick={()=>begin()}>Replay lesson</button><button type="button" onClick={onBack}>Back</button></div>
    </main>}

    {mode==='lesson'&&<>
      <main className="rx-main">
        <div className="rx-heading">
          <p><b>{step.section}</b> {step.title}</p>
          <ol aria-hidden="true">{steps.map((s,i)=><li key={s.id} data-done={i<index||undefined} data-now={i===index||undefined}/>)}</ol>
        </div>
        <div className="rx-board">
          <svg viewBox="0 0 400 264" data-scene={step.id} data-paused={paused||undefined} role="img" aria-label={'Diagram: '+step.title}>
            {lesson.scene({id:step.id,beat,p,values,solved:asks&&solved})}</svg>
        </div>
        <div className="rx-panel">
          <p className="rx-caption" aria-live="polite">{text}</p>
          {teaching&&<progress value={clamp(time/length)} max="1" aria-label="Reading time"/>}
          {panel()}
        </div>
      </main>
      <footer className="rx-foot">
        <button type="button" onClick={back} disabled={index===0&&beat===0} aria-label="Previous">‹</button>
        <button type="button" onClick={()=>{restart(r=>r+1);setTime(0);setPaused(false)}}>Replay</button>
        <button type="button" onClick={()=>setPaused(v=>!v)}>{paused?'Resume':'Pause'}</button>
        <button type="button" className="rx-solid" onClick={forward}>{asks&&!solved?'Skip ›':'Next ›'}</button>
      </footer>
    </>}
  </div>
}
