import {useEffect,useRef,useState,type RefObject} from 'react'
import type {InputState} from '../session'
import type {Phase,Progress} from '../turns'
import {LimitCard,TurnsLeft,limitOf,type Access} from '../limits'
import {follow} from './follow'

export type VoiceProps={
  // A lesson is engaged from Start lesson until it finishes, including while paused.
  lessonPlaying?:boolean, lessonEngaged?:boolean, pauseLesson?:()=>void,
  input:InputState,meter:RefObject<HTMLDivElement|null>,press:(answerId?:string)=>boolean,enableMic?:()=>Promise<void>,answering?:boolean,release:()=>void,
  active:boolean,connected:boolean,ready:boolean,checking:boolean,failed:boolean,status:string,
  notice:string,phase:Phase,progress:Progress,teacher:string,question:string,reply:string,
  access:Access,start:()=>void,stop:()=>void,retry:()=>void
}

// Only an already granted microphone may start recording without a second hold.
const micGranted=()=>Promise.resolve(navigator.permissions?.query({name:'microphone' as PermissionName}))
  .then(state=>state?.state==='granted',()=>false)

function Mic(){
  return <svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" fill="none" aria-hidden="true">
    <rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v4M9 22h6"/>
  </svg>
}

export function TalkButton(props:VoiceProps){
  const {input,meter,connected,active,progress,phase,notice,question,teacher,reply}=props
  const held=input==='holding'||input==='forwarded'
  const waiting=input==='submitted'
  const owner=useRef<number|string|null>(null)
  const button=useRef<HTMLButtonElement>(null)
  const sound=useRef<HTMLAudioElement>(null)
  const [sample,setSample]=useState('Test sound')
  const latest=useRef(props)
  latest.current=props
  // A hold that began before the microphone was ready. Nothing is recorded while it waits.
  const waitingFor=useRef<{granted:Promise<boolean>}|null>(null)
  const [pending,setPending]=useState(false)
  const [local,say]=useState('')
  const spoken=useRef<HTMLDivElement>(null)
  const lessonOn=!!props.pauseLesson&&(!!props.lessonPlaying||!!props.lessonEngaged)
  function forget(){
    waitingFor.current=null
    owner.current=null
    setPending(false)
  }
  function begin(key:number|string){
    if(owner.current!==null)return
    const now=latest.current
    if(now.connected&&!now.enableMic){
      sound.current?.pause()
      say('')
      if(now.press())owner.current=key
      return
    }
    // While a lesson is on, a hold connects the tutor from wherever the learner is.
    if(!now.pauseLesson||!(now.lessonPlaying||now.lessonEngaged))return
    now.pauseLesson()
    if(limitOf(now.access))return
    if(!now.active&&(!now.ready||now.checking)){say('The live tutor is unavailable. Your lesson is paused.');return}
    sound.current?.pause()
    say('')
    owner.current=key
    waitingFor.current={granted:micGranted()}
    setPending(true)
    if(now.enableMic)void now.enableMic()
    else if(!now.active)now.start()
  }
  function finish(key:number|string|null){
    if(owner.current===null||owner.current!==key)return
    if(waitingFor.current){
      forget()
      say('Released before the mic was ready. Nothing was recorded. Hold again to speak.')
      return
    }
    owner.current=null
    latest.current.release()
  }
  useEffect(()=>{
    const hold=waitingFor.current
    if(!hold||!connected||props.enableMic)return
    void hold.granted.then(granted=>{
      // Released, lost focus or ended while we were connecting.
      if(waitingFor.current!==hold)return
      waitingFor.current=null
      setPending(false)
      if(granted&&owner.current!==null&&latest.current.press())return
      owner.current=null
      say('Microphone ready. Release, then hold again to speak.')
    })
  },[connected,!!props.enableMic,pending])
  useEffect(()=>{if(!active)forget()},[active])
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>follow(spoken.current?.lastElementChild))
    return ()=>cancelAnimationFrame(frame)
  },[question,reply])
  useEffect(()=>{
    function down(e:KeyboardEvent){
      if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.isComposing||e.defaultPrevented)return
      const target=e.target as HTMLElement
      if(e.code!=='Space' && !(e.code==='Enter'&&target===button.current))return
      // Typing keeps its spaces. Sliders do not use Space, so holding it there still asks.
      if(target.isContentEditable||target.closest('input:not([type=range]),select,textarea,[role="textbox"]'))return
      const now=latest.current
      const guided=!!now.pauseLesson&&e.code==='Space'
      // Key repeat while holding must not scroll the page or press the focused button.
      if(owner.current===e.code){e.preventDefault();e.stopPropagation();return}
      if(!guided&&target!==button.current&&target.closest('button,a,[role="button"]'))return
      if(!now.connected||now.enableMic){
        if(guided&&(now.lessonPlaying||now.lessonEngaged)){
          e.preventDefault()
          e.stopPropagation()
          if(!e.repeat)begin(e.code)
        }
        return
      }
      if(guided)e.stopPropagation()
      e.preventDefault()
      if(!e.repeat)begin(e.code)
    }
    function up(e:KeyboardEvent){
      if(owner.current===e.code){e.preventDefault();finish(e.code)}
    }
    function reset(){finish(owner.current)}
    function visibility(){if(document.hidden)reset()}
    window.addEventListener('keydown',down,!!props.pauseLesson)
    window.addEventListener('keyup',up)
    window.addEventListener('blur',reset)
    document.addEventListener('visibilitychange',visibility)
    return ()=>{
      window.removeEventListener('keydown',down,!!props.pauseLesson)
      window.removeEventListener('keyup',up)
      window.removeEventListener('blur',reset)
      document.removeEventListener('visibilitychange',visibility)
      reset()
    }
  },[!!props.pauseLesson])
  useEffect(()=>{if(!connected&&!waitingFor.current)owner.current=null},[connected])
  useEffect(()=>{if(!held&&!waitingFor.current)owner.current=null},[held])
  const message=notice||(pending?(connected?'Turning on the mic…':'Connecting. Keep holding, then speak when it says Listening.'):
    local&&!held&&!waiting&&phase!=='speaking'&&phase!=='thinking'?local:held?
    (input==='forwarded'?'Mic signal sent to recognition. Release to finish.':
      progress.mic?'Mic signal detected. Sending…':'Listening for mic input…'):
    waiting?'Waiting for words…':
    phase==='speaking'?teacher+' is speaking. Hold to interrupt.':
    phase==='thinking'?(progress.text?'Reply received. Waiting for audio…':'Question received. Waiting for the tutor…'):
    phase==='opening'?'Allow microphone access in your browser.':
    phase==='linking'?'Connecting to the tutor…':
    progress.audio?'Audio played in the browser. Hold to ask again.':'Hold the button or Space. Release when done.')
  const state=props.failed?'Connection failed':props.checking?'Checking connection':
    pending?'Connecting… keep holding':
    !active?(props.lessonPlaying?'Lesson running · Hold Space to ask':lessonOn?'Lesson paused · Hold Space to ask':'Live tutor off'):
    !connected?'Connecting…':held?'Listening':waiting?'Transcribing…':
    phase==='thinking'?'Thinking…':phase==='speaking'?'Tutor speaking':
    phase==='retry'?'Try again':props.enableMic?'Text connected · Mic off':
    props.lessonPlaying?'Lesson playing · Mic ready':'Ready · Hold Space to talk'
  const steps=[['Mic',progress.mic],['Words',progress.transcript],['Reply',progress.text],['Audio',progress.audio]] as const
  const limit=limitOf(props.access)
  // The last answer finishes first. The session ends itself once playback is done.
  if(limit&&!active) return <div className="talk" ref={meter} data-phase="off"><LimitCard limit={limit} retry={props.retry}/></div>
  // Off, but a lesson is on: the button is press-and-hold, on screens without a Space key too.
  const coldHold=pending||(!active&&lessonOn)
  const alert=!!(props.failed||notice||local||pending)
  return <div className="talk" ref={meter} data-phase={active?phase:'off'} data-input={input}>
    <div className="voice-actions">
      {props.pauseLesson&&<div className="lesson-status" role="status">{state}</div>}
      <button ref={button} className="start-call" type="button"
        aria-keyshortcuts={connected||coldHold?'Space':undefined} aria-describedby="talk-help"
        aria-pressed={connected?held:undefined}
        aria-label={coldHold?'Hold to ask':connected?(props.enableMic?'Enable microphone':props.answering?'Hold to answer':'Hold to talk'):active?'Connecting':'Start microphone'}
        disabled={!active&&(!props.ready||props.checking)}
        aria-disabled={active&&!pending&&(!connected||waiting||!!limit)}
        onClick={()=>{
          if(pending)return
          if(connected&&props.enableMic){void props.enableMic();return}
          if(!active){sound.current?.pause();props.start()}
        }}
        onContextMenu={e=>e.preventDefault()}
        onPointerDown={e=>{
          if(!(connected||coldHold)||!e.isPrimary||e.button!==0||waiting)return
          e.currentTarget.setPointerCapture(e.pointerId)
          begin(e.pointerId)
        }}
        onPointerUp={e=>finish(e.pointerId)}
        onPointerCancel={e=>finish(e.pointerId)}
        onLostPointerCapture={e=>finish(e.pointerId)}>
        {held?<span className="meter-bars" aria-hidden="true">
          {[9,16,25,13,20,10,15].map((h,i)=><i key={i} style={{height:'calc(3px + var(--level) * '+h+'px)'}}/>)}
        </span>:<Mic/>}
        {props.checking?'Checking…':pending?'Keep holding…':!active?(lessonOn?'Hold to ask':'Start microphone'):!connected?'Connecting…':
          props.enableMic?'Enable microphone':held?'Release to send':waiting?'Sending…':props.answering?'Hold to answer':'Hold to talk'}
        {(coldHold||connected&&!props.enableMic)&&!pending&&!held&&!waiting&&<kbd>Space</kbd>}
      </button>
      {active?<button className="end-call" onClick={props.stop}><span/>End session</button>:
        <button className="test-sound" onClick={()=>{
          const player=sound.current
          if(!player)return
          if(!player.paused){player.pause();return}
          player.currentTime=0
          void player.play().catch(()=>setSample('Audio unavailable'))
        }}>{sample}</button>}
      <audio ref={sound} preload="none" src="/voices/mohit.wav"
        onPlay={()=>setSample('Stop sound')} onPause={()=>setSample('Test sound')}/>
    </div>
    <div id="talk-help" role="status" className="voice-hint" data-alert={alert||undefined}>
      {props.failed?<>{props.status} <button onClick={props.retry}>Check connection</button></>:
        active?message:notice||local||(lessonOn?'Hold the button or Space to ask. The mic records only while held. Audio goes to Sarvam. API charges may apply.':
          'Then hold the button or Space to speak. Audio goes to Sarvam while held. API charges may apply.')}
    </div>
    <TurnsLeft access={props.access}/>
    {connected&&<div className="signal-path" aria-label="Voice progress">{steps.map(([name,on])=>
      <span key={name} data-ok={on}><i aria-hidden="true">{on?'✓':''}</i>{name}<span className="sr-only">{on?' confirmed':' pending'}</span></span>
    )}</div>}
    {active&&<div className="spoken" aria-live="polite" ref={spoken}>
      {question&&<p><b>You</b> {question}</p>}{reply&&<p><b>{teacher}</b> {reply}</p>}
    </div>}
  </div>
}
