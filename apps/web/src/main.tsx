import {useEffect, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {DistanceTimeGraph} from './classroom/DistanceTimeGraph'
import {DISTANCE_TIME_POINTS, DISTANCE_TIME_SEGMENTS, INITIAL_BOARD_REVISION} from './classroom/motionFixture'
import {openSession} from './session'
import {TurnPanel,emptyProgress,probeSocket,type Phase} from './turns'
import './classroom/classroom.css'
import './style.css'
import {DrawRide} from './lesson/RideDrawing'
import {MotionLesson} from './lesson/MotionLesson'
import './lesson/motion.css'

function voiceName(id:string){
  return id.charAt(0).toUpperCase()+id.slice(1)
}

const levels=['6','7','8','9','10','11','12','college'] as const
function Lab({open}:{open:boolean}){
  const [level,setLevel]=useState<typeof levels[number]>('9')
  const [status, setStatus] = useState('Checking backend…')
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState(false)
  const [question, ask] = useState('')
  const [reply, say] = useState('')
  const [time, metric] = useState(0)
  const [delay, playback] = useState(0)
  const [selected, select] = useState('')
  const [connected, connect] = useState(false)
  const [voices, setVoices] = useState<string[]>([])
  const [voice, setVoice] = useState('')
  const sample = useRef<HTMLAudioElement>(null)
  const session=useRef<ReturnType<typeof openSession>|null>(null)
  const [checking,setChecking]=useState(true)
  const [phase,setPhase]=useState<Phase>('opening')
  const [notice,note]=useState('')
  const [progress,checks]=useState(emptyProgress)
  const [failed,fail]=useState(false)
  const checkingRef=useRef<AbortController|null>(null)

  async function check(){
    checkingRef.current?.abort()
    const controller=new AbortController()
    checkingRef.current=controller
    const {signal}=controller
    const timeout=window.setTimeout(()=>controller.abort(),7000)
    setChecking(true);setReady(false);fail(false);setStatus('Checking the lesson server…')
    let error='Server unavailable. Check that the voice lab is running.'
    try{
      const [options,{keyPresent}]=await Promise.all(
        ['/api/voices','/api/health'].map(async path=>{
          const res=await fetch(path,{signal,cache:'no-store'})
          if(!res.ok) throw Error()
          return res.json()
        })
      )
      if(signal.aborted || !options.length) throw Error()
      setVoices(options)
      setVoice(previous=>options.includes(previous)?previous:options[0])
      error='Socket unavailable. Check your connection and try again.'
      await probeSocket(signal)
      if(signal.aborted) throw Error()
      setReady(keyPresent);fail(!keyPresent)
      setStatus(keyPresent?'Server ready · Microphone off':'Server online · Add a Sarvam API key and recheck.')
    }catch{
      if(checkingRef.current===controller){
        fail(true)
        setStatus(signal.aborted?'Connection check timed out. Try again.':error)
      }
    }finally{
      clearTimeout(timeout)
      if(checkingRef.current===controller) setChecking(false)
    }
  }
  useEffect(()=>{
    void check()
    function stop(){session.current?.stop()}
    window.addEventListener('pagehide',stop)
    return ()=>{
      window.removeEventListener('pagehide',stop)
      checkingRef.current?.abort()
      checkingRef.current=null
      stop()
    }
  },[])
  function start(){
    sample.current?.pause()
    setPhase('opening');note('');checks(emptyProgress)
    setActive(true);fail(false)
    setStatus('Starting session')
    session.current=openSession(voice,{
      cue:(next,message='')=>{setPhase(next);note(message)},
      checks,select,question:ask,reply:part=>say(prev=>part?prev+part:''),
      serverTime:metric,playbackTime:playback,
      connected:()=>{connect(true);setStatus('Voice connected · Mic on')},
      end:(message,error)=>{
        setActive(false);connect(false);fail(error);setStatus(message)
        ask('');say('');metric(0);playback(0);select('')
      }
    },open?{topic:'open',level}:undefined)
  }
  return <main className="voice-lab">
    <header>inkterrupt<span>.</span><small>01 / Voice lab</small></header>
    <section>
      <div className="connection" data-state={failed?'error':connected?'live':checking||active?'busy':'local'} role="status">
        {status}
      </div>
      {open?<><h1>Ask any topic</h1>
        <p>Ask a school or college question in Hinglish. AI answers can be wrong.</p>
        <label>Level <select disabled={active} value={level}
          onChange={e=>setLevel(levels[e.currentTarget.selectedIndex])}>
          {levels.map(value=><option key={value} value={value}>{value==='college'?'College':'Class '+value}</option>)}
        </select></label>
        {!active&&<a className="practice-link" href="/">Back to motion</a>}
      </>:<>
      <h1>Read a distance–time graph.</h1>
      {!active&&<a className="practice-link" href="?topic=open">Ask any topic</a>}
      <p>Class 9 Science · Motion · Hinglish</p>
      {!active && <a className="practice-link" href="?lesson=guided">Learn with Mohit · Guided ride →</a>}
      {!active && <a className="practice-link" href="?lesson=motion">Try the cyclist experiment · No microphone needed →</a>}
      {!active && <p>Try the teacher’s voice below. Start the microphone to connect, then select AB and ask “Yahaan distance kyun nahi badh raha?”</p>}
      </>}
      {!active && voice && <fieldset className="teacher-picker">
        <legend>Choose your teacher’s voice</legend>
        <div className="teacher-options">
          {voices.map(id=><label key={id}>
            <input type="radio" name="teacher" value={id} checked={voice===id}
              onChange={()=>{sample.current?.pause();setVoice(id)}}/>
            {voiceName(id)}
          </label>)}
        </div>
        <div className="teacher-sample">
          <small>Hear {voiceName(voice)} · AI voice</small>
          <audio key={voice} ref={sample} controls preload="none" aria-label={'Preview '+voiceName(voice)}
            src={'/voices/'+voice+'.wav'} />
        </div>
      </fieldset>}
      <div className={active?'live-controls':''}>
      {active && <TurnPanel teacher={voiceName(voice)} phase={phase} notice={notice}
        progress={progress} connected={connected}/>}
      <div className="controls">
        <button disabled={(!ready || !voice) && !active} onClick={()=>active?session.current?.stop():start()}>{active?'End session':'Start microphone'}</button>
        {active?<button disabled={!connected} onClick={()=>session.current?.interrupt()}>Interrupt</button>:<button disabled={checking} onClick={check}>Check connection</button>}
      </div>
      </div>
      {!active && <p>The connection check verifies the server, socket and presence of a key. Starting the mic sends speech to Sarvam and may use credits.</p>}
      {!open && connected && <div className="ic-shell live-plot">
        <DistanceTimeGraph points={DISTANCE_TIME_POINTS} segments={DISTANCE_TIME_SEGMENTS}
          selectedId={selected || null} boardRevision={INITIAL_BOARD_REVISION}
          helperText="Select a segment to interrupt and ask about it."
          onSelect={selection=>session.current?.interrupt(selection)}/>
      </div>}
    </section>
    {active && <>
    <article><small>You</small><div>{question||'Your transcript will appear here.'}</div></article>
    <article><small>{voiceName(voice)||'Tutor'}</small><div>{reply||'Waiting for a question.'}</div></article>
    <details><summary>Connection details</summary>
    <p>Checks light up as this session detects speech and receives a transcript, teacher text and audio. Playback shows audio scheduled by the browser. Check your volume if you cannot hear it.</p>
    <footer>Final transcript to first audio at server <b>{time?time+' ms':'—'}</b></footer>
    <footer>Speech end to scheduled playback (estimate) <b>{delay?delay+' ms':'—'}</b></footer>
    </details></>}
  </main>
}
const lesson=new URLSearchParams(location.search).get('lesson')
createRoot(document.getElementById('root')!).render(
  lesson==='draw'?<DrawRide/>:
  lesson==='motion'||lesson==='guided'?<MotionLesson guided={lesson==='guided'}/>:<Lab open={new URLSearchParams(location.search).get('topic')==='open'}/>
)
