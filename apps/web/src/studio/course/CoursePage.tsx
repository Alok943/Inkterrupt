import {useEffect,useRef,useState} from 'react'
import type {PlaygroundProps} from '../Playground'
import {Icon} from '../Art'
import {TalkButton} from '../TalkButton'
import {BoardVisual} from '../visuals'
import {follow} from '../follow'
import {CourseLesson,type Topic} from './CourseLesson'
import './course.css'

const TOPICS='?page=course&class=10&chapter=2'
const LANGS=[['hinglish','Hinglish'],['en','English']] as const

/** One lesson on the screen. Everything optional waits in the drawer. */
export function CoursePage(props:PlaygroundProps & {number:number}){
  const {blocks,question,reply,phase,input,active,connected,lang,setLang,speakingIndex,target}=props
  const [topic,setTopic]=useState<Topic>()
  const [failed,fail]=useState(false)
  const [attempt,retry]=useState(0)
  const [state,setState]=useState({running:false,engaged:false})
  const [dismissed,setDismissed]=useState(false)
  const [drawer,open]=useState(false)
  const [draft,write]=useState('')
  const [run,restart]=useState(0)
  const [muted,mute]=useState(()=>{try{return localStorage.getItem('inkterrupt.course.muted')==='1'}catch{return false}})
  const answer=useRef<HTMLDivElement>(null)
  const panel=useRef<HTMLElement>(null)
  const busy=input==='holding'||input==='forwarded'||input==='submitted'
  const live=phase==='speaking'||phase==='thinking'||busy
  // A typed question can be asked before the lesson starts, so a reply does not depend on it.
  const replying=!dismissed&&!state.running&&(!!question||!!reply||blocks.length>0)
  const voiceStatus=input==='holding'||input==='forwarded'?'Listening · release to send':input==='submitted'?'Sending your question…':
    phase==='thinking'?'Tutor is thinking · lesson paused':'Tutor is answering · lesson paused'

  useEffect(()=>{
    const abort=new AbortController()
    fail(false)
    fetch('/api/class10/course/'+props.number,{signal:abort.signal}).then(async r=>{
      if(!r.ok)throw Error()
      const data=await r.json()
      document.title=data.title+' · Inkterrupt'
      setTopic(data)
    }).catch(()=>{if(!abort.signal.aborted)fail(true)})
    return ()=>abort.abort()
  },[props.number,attempt])
  // Only a new question brings a hidden reply back.
  useEffect(()=>{if(question)setDismissed(false)},[question])
  useEffect(()=>{if(phase==='thinking')setDismissed(false)},[phase])
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>{
      const area=answer.current
      if(!area)return
      const card=speakingIndex===null?undefined:area.querySelectorAll('.bv-root')[blocks.findIndex(b=>b.index===speakingIndex)]
      if(card)follow(card)
      else area.scrollTop=area.scrollHeight
    })
    return ()=>cancelAnimationFrame(frame)
  },[replying,speakingIndex,blocks.length,question,reply])
  useEffect(()=>{
    if(!drawer)return
    panel.current?.focus()
    const close=(e:KeyboardEvent)=>{if(e.key==='Escape')open(false)}
    window.addEventListener('keydown',close)
    return ()=>window.removeEventListener('keydown',close)
  },[drawer])

  const sentence=reply.trim().split(/(?<=[.!?।])\s+/).pop()
  return <div className="point-lesson course-page" data-engaged={state.engaged||undefined}>
    <header className="cp-bar">
      <a href={TOPICS} aria-label="Back to topics">‹ Topics</a>
      <strong><Icon id="wave" size={20}/><span>{topic?.title??'Lesson'}</span></strong>
      <button type="button" aria-expanded={drawer} aria-label="Help and options"
        onClick={()=>{props.control.current.pause?.();open(true)}}>⋯</button>
    </header>
    <main className="cp-main">
      {topic?<CourseLesson key={topic.n+':'+run} topic={topic} muted={muted} control={props.control} live={live} voiceStatus={voiceStatus}
        interrupt={()=>{if(phase==='speaking'||phase==='thinking')props.interrupt()}}
        onState={(running,engaged)=>setState({running,engaged})} onResume={()=>setDismissed(true)}
        reply={replying?<div className="cp-reply">
          <div className="cp-reply-head">
            <p>{blocks.length?sentence:'Tutor'}</p>
            <button type="button" onClick={()=>setDismissed(true)}>Hide reply</button>
          </div>
          <div className="cp-answer" ref={answer} aria-live="polite">
            {question&&<p className="cp-question">{question}</p>}
            {!blocks.length&&<p>{reply||(phase==='thinking'?'Thinking…':'The answer will appear here.')}</p>}
            {blocks.map(block=><BoardVisual key={block.ids[0]??block.index} block={block} target={target}
              speaking={speakingIndex===block.index} disabled={!connected||busy} point={props.point} check={props.check} lang={lang}/>)}
          </div>
        </div>:undefined}
        dock={<TalkButton {...props} lessonPlaying={state.running} lessonEngaged={state.engaged}
          pauseLesson={()=>props.control.current.pause?.()}/>}/>:
      <p className="cp-loading" role="status">{failed?<>This lesson is unavailable.{' '}
        <button type="button" onClick={()=>retry(n=>n+1)}>Retry</button> <a href={TOPICS}>Back to topics</a></>:'Loading lesson…'}</p>}
    </main>
    {drawer&&<>
      <button type="button" className="cp-shade" aria-label="Close options" onClick={()=>open(false)}/>
      <aside className="cp-drawer" role="dialog" aria-modal="true" aria-label="Help and options" ref={panel} tabIndex={-1}>
        <div className="cp-drawer-head"><h2>Help and options</h2><button type="button" onClick={()=>open(false)}>Close</button></div>
        <form onSubmit={e=>{
          e.preventDefault()
          if(draft.trim()&&props.askText(draft.trim())){write('');open(false)}
        }}>
          <label htmlFor="cp-ask">Ask the tutor by typing</label>
          <span>
            <input id="cp-ask" maxLength={400} value={draft} onChange={e=>write(e.target.value)} placeholder="What is confusing?"/>
            <button disabled={busy||!draft.trim()||!props.ready||(active&&!connected)}>Ask</button>
          </span>
          <small>Sends your question to Sarvam. API charges may apply.</small>
        </form>
        <small>Live tutor language · Lesson narration is Hinglish</small>
        <div role="group" aria-label="Tutor language" className="cp-row">
          {LANGS.map(([id,label])=><button type="button" key={id} aria-pressed={lang===id}
            disabled={busy||(active&&!connected)} onClick={()=>setLang(id)}>{label}</button>)}
        </div>
        <button type="button" aria-pressed={!muted} onClick={()=>{
          mute(!muted)
          try{localStorage.setItem('inkterrupt.course.muted',muted?'0':'1')}catch{/* Storage is optional. */}
        }}>Lesson narration: {muted?'off':'on'}</button>
        <button type="button" onClick={()=>{
          try{sessionStorage.removeItem('inkterrupt.course.v1.'+props.number)}catch{/* Storage is optional. */}
          restart(n=>n+1);setState({running:false,engaged:false});open(false)
        }}>Start this lesson again</button>
        {active&&<button type="button" className="cp-end" onClick={()=>{props.stop();open(false)}}>End tutor session</button>}
        <a href={TOPICS}>All topics</a>
        {topic&&<small className="cp-source">{topic.source}</small>}
        <small>Hold Space, or the Hold to ask button, to pause and ask. The mic records only while held.
          Audio goes to Sarvam. AI explanations can contain mistakes.</small>
      </aside>
    </>}
  </div>
}
