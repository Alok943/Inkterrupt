import {useEffect,useRef,useState,type RefObject} from 'react'
import type {InputState} from '../session'
import type {Phase,Progress} from '../turns'
import {LimitCard,TurnsLeft,limitOf,type Access} from '../limits'

export type VoiceProps={
  lessonPlaying?:boolean, pauseLesson?:()=>void,
  input:InputState,meter:RefObject<HTMLDivElement|null>,press:(answerId?:string)=>boolean,enableMic?:()=>Promise<void>,answering?:boolean,release:()=>void,
  active:boolean,connected:boolean,ready:boolean,checking:boolean,failed:boolean,status:string,
  notice:string,phase:Phase,progress:Progress,teacher:string,question:string,reply:string,
  access:Access,start:()=>void,stop:()=>void,retry:()=>void
}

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
  function begin(key:number|string){
    if(owner.current!==null||!latest.current.connected||latest.current.enableMic)return
    sound.current?.pause()
    if(latest.current.press())owner.current=key
  }
  function finish(key:number|string|null){
    if(owner.current===null||owner.current!==key)return
    owner.current=null
    latest.current.release()
  }
  useEffect(()=>{
    if(!connected)owner.current=null
    function down(e:KeyboardEvent){
      if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.isComposing||e.defaultPrevented)return
      const target=e.target as HTMLElement
      if(e.code!=='Space' && !(e.code==='Enter'&&target===button.current))return
      if(target.isContentEditable||target.closest('input,select,textarea,[role="textbox"]'))return
      const guided=!!latest.current.pauseLesson&&e.code==='Space'
      if(!guided&&target!==button.current&&target.closest('button,a,[role="button"]'))return
      if(!connected||latest.current.enableMic){
        if(guided&&latest.current.lessonPlaying){
          e.preventDefault()
          if(!e.repeat)latest.current.pauseLesson?.()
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
  },[connected,!!props.pauseLesson])
  useEffect(()=>{if(!held)owner.current=null},[held])
  const message=notice||(held?
    (input==='forwarded'?'Mic signal sent to recognition. Release to finish.':
      progress.mic?'Mic signal detected. Sending…':'Listening for mic input…'):
    waiting?'Waiting for words…':
    phase==='speaking'?teacher+' is speaking. Hold to interrupt.':
    phase==='thinking'?(progress.text?'Reply received. Waiting for audio…':'Question received. Waiting for the tutor…'):
    phase==='opening'?'Allow microphone access in your browser.':
    phase==='linking'?'Connecting to the tutor…':
    progress.audio?'Audio played in the browser. Hold to ask again.':'Hold the button or Space. Release when done.')
  const state=props.failed?'Connection failed':props.checking?'Checking connection':
    !active?(props.lessonPlaying?'Lesson playing · Mic off':'Live tutor off'):
    !connected?'Connecting…':held?'Listening':waiting?'Transcribing…':
    phase==='thinking'?'Thinking…':phase==='speaking'?'Tutor speaking':
    phase==='retry'?'Try again':props.enableMic?'Text connected · Mic off':
    props.lessonPlaying?'Lesson playing · Mic ready':'Ready · Hold Space to talk'
  const steps=[['Mic',progress.mic],['Words',progress.transcript],['Reply',progress.text],['Audio',progress.audio]] as const
  const limit=limitOf(props.access)
  // The last answer finishes first. The session ends itself once playback is done.
  if(limit&&!active) return <div className="talk" ref={meter} data-phase="off"><LimitCard limit={limit} retry={props.retry}/></div>
  return <div className="talk" ref={meter} data-phase={active?phase:'off'} data-input={input}>
    <div className="voice-actions">
      {props.pauseLesson&&<div className="lesson-status" role="status">{state}</div>}
      <button ref={button} className="start-call" type="button"
        aria-keyshortcuts={connected?'Space':undefined} aria-describedby="talk-help"
        aria-pressed={connected?held:undefined}
        aria-label={connected?(props.enableMic?'Enable microphone':props.answering?'Hold to answer':'Hold to talk'):active?'Connecting':'Start microphone'}
        disabled={!active&&(!props.ready||props.checking)}
        aria-disabled={active&&(!connected||waiting||!!limit)}
        onClick={()=>{if(connected&&props.enableMic){void props.enableMic();return}if(!active){sound.current?.pause();props.start()}}}
        onContextMenu={e=>e.preventDefault()}
        onPointerDown={e=>{
          if(!connected||!e.isPrimary||e.button!==0||waiting)return
          e.currentTarget.setPointerCapture(e.pointerId)
          begin(e.pointerId)
        }}
        onPointerUp={e=>finish(e.pointerId)}
        onPointerCancel={e=>finish(e.pointerId)}
        onLostPointerCapture={e=>finish(e.pointerId)}>
        {held?<span className="meter-bars" aria-hidden="true">
          {[9,16,25,13,20,10,15].map((h,i)=><i key={i} style={{height:'calc(3px + var(--level) * '+h+'px)'}}/>)}
        </span>:<Mic/>}
        {props.checking?'Checking…':!active?'Start microphone':!connected?'Connecting…':
          props.enableMic?'Enable microphone':held?'Release to send':waiting?'Sending…':props.answering?'Hold to answer':'Hold to talk'}
        {connected&&!props.enableMic&&!held&&!waiting&&<kbd>Space</kbd>}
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
    <div id="talk-help" role="status" className="voice-hint">
      {props.failed?<>{props.status} <button onClick={props.retry}>Check connection</button></>:
        active?message:notice||'Then hold the button or Space to speak. Audio goes to Sarvam while held. API charges may apply.'}
    </div>
    <TurnsLeft access={props.access}/>
    {connected&&<div className="signal-path" aria-label="Voice progress">{steps.map(([name,on])=>
      <span key={name} data-ok={on}><i aria-hidden="true">{on?'✓':''}</i>{name}<span className="sr-only">{on?' confirmed':' pending'}</span></span>
    )}</div>}
    {active&&<div className="spoken" aria-live="polite">
      {question&&<p><b>You</b> {question}</p>}{reply&&<p><b>{teacher}</b> {reply}</p>}
    </div>}
  </div>
}
