import {useState,useRef,useLayoutEffect} from 'react'
import type {Guide} from './guide'
import {CloseUp,type Focus} from '../lesson/FilterLab'
import {Emblem,Spark} from './Art'
import {TalkButton,type VoiceProps} from './TalkButton'
import './pointLesson.css'

const targets={sand:'Sand grain',salt:'Dissolved salt',paper:'Paper fibres'}
type Props=VoiceProps & {guide?:Guide,togglePause:()=>void,focus:Focus,point:(id:Focus)=>void}

export function PointLesson(props:Props){
  const {focus,point,active,connected,input}=props
  const {guide}=props
  const subject=guide?.subject
  const scene=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    if(!guide?.subject || !scene.current) return
    const tracks=scene.current.getAnimations({subtree:true}).filter(a=>a instanceof CSSAnimation)
    if(!tracks.length) return
    const duration=Math.max(...tracks.map(a=>Number(a.effect?.getComputedTiming().endTime)))
    let frame=0
    const {elapsed,paused,flowing}=guide
    function sync(){
      const time=elapsed()
      for(const animation of tracks) animation.currentTime=time
      if(!paused && flowing && time<duration) frame=requestAnimationFrame(sync)
    }
    sync()
    return ()=>cancelAnimationFrame(frame)
  },[guide])
  const held=input==='holding'||input==='forwarded'
  const [revision,replay]=useState(0)
  const busy=active&&!connected
  function select(id:Focus){
    if(busy)return
    point(id)
    replay(n=>n+1)
  }
  const next=focus==='sand'?'blue dots':'sand grain'
  return <div className="studio field point-lesson">
    <header className="mast"><div className="wrap bar">
      <a className="wordmark" href="./" aria-label="Inkterrupt home"><Emblem/>Inkterrupt</a>
      <div className="mic-status" role="status" data-on={held}><i/>{held?'Mic on':connected?'Mic ready':busy?'Connecting…':'Mic off'}</div>
    </div></header>
    <main className="wrap conversation">
      <div className="pitch">
        <div className="kicker"><Spark/>Hinglish voice tutor</div>
        <h1>Go ahead.<br/><em>Interrupt me.</em></h1>
        <p>Ask me <b>any school topic</b>, from Newton’s laws to how AI works. Or point at the {targets[focus].toLowerCase()} here and ask <b>“Yeh kya hai?”</b> Then tap the {next} while I’m speaking.</p>
      </div>
      <section className="shared-board" aria-label="Interactive filtration diagram">
        <div className="figure-heading"><span>Try pointing</span><h2>How filtration works</h2></div>
        <div ref={scene} className="demonstration" data-showing={subject} data-active={active}>
          <CloseUp key={revision+':'+(subject??'student')} focus={subject??focus} point={busy?undefined:select}/>
        </div>
        <div className="pick-object" role="group" aria-label="Point to an object">
          {(Object.keys(targets) as Focus[]).map(id=><button key={id} disabled={busy}
            aria-pressed={focus===id} data-explaining={subject===id} onClick={event=>{select(id);if(event.detail)event.currentTarget.blur()}}>{targets[id]}</button>)}
        </div>
        <div className="pointer-hint" role="status">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" aria-hidden="true"><path d="M5 4l15 7-7 2-2 7zM14 14l6 6M5 1V0M2 6H0m9-3 1-2"/></svg>
          {subject?(guide?.paused?'Paused on ':'Showing ')+targets[subject].toLowerCase():active?'Pointing to '+targets[focus].toLowerCase():'Tap the diagram to change the focus'}
          {guide&&<button className="pause-guide" onClick={props.togglePause}>{guide.paused?'Resume':'Pause'}</button>}
        </div>
      </section>
      <TalkButton {...props} notice={guide?.paused?'Paused. Resume here or hold to ask a new question.':props.notice}/>
    </main>
    <footer className="wrap"><span>Any school topic · <a href="?page=lessons">Browse lessons</a></span><span>AI can make mistakes. Check important answers.</span></footer>
  </div>
}
import './talk.css'
