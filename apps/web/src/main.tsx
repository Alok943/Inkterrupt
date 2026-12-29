import type {BoardCue,Language} from './session'
import {useEffect, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {DistanceTimeGraph} from './classroom/DistanceTimeGraph'
import {DISTANCE_TIME_POINTS, DISTANCE_TIME_SEGMENTS, INITIAL_BOARD_REVISION} from './classroom/motionFixture'
import {openSession,type InputState} from './session'
import {LimitCard,TurnsLeft,judgeLink,limitOf,ownKey,type Access} from './limits'
import {TurnPanel,emptyProgress,probeSocket,type Phase} from './turns'
import './classroom/classroom.css'
import './style.css'
import {DrawRide} from './lesson/RideDrawing'
import {MotionLesson} from './lesson/MotionLesson'
import './lesson/motion.css'
import './home.css'
import {FilterLab,type Guess,type Focus} from './lesson/FilterLab'

import {Studio} from './studio/Studio'
import {NightHome,SubjectBrowser} from './landing/NightSignal'
import type {Guide} from './studio/guide'
import {PointLesson} from './studio/PointLesson'
import {Playground} from './studio/Playground'
import {CoursePage} from './studio/course/CoursePage'
import {Showcase} from './studio/Showcase'
import {Science} from './studio/science/Science'
import {English} from './studio/english/English'
import {CourseContents} from './studio/course/CourseContents'

function voiceName(id:string){
  return id.charAt(0).toUpperCase()+id.slice(1)
}

function levelPilot(){
  const code=params.get('pilot')
  return params.get('class')!=='11'&&(code==='S10-OPT-01'||code==='M10-POL-01')?code:undefined
}
const levels=['6','7','8','9','10','11','12','college'] as const
function Lab({open,chemistry=false,board=false,dynamic=false}:{open:boolean,chemistry?:boolean,board?:boolean,dynamic?:boolean}){
  const control=useRef<import('./studio/curated/Practice').PracticeControl>({})
  const pilot=levelPilot()
  const [blocks,setBlocks]=useState<BoardCue[]>([])
  const [target,setTarget]=useState<string|null>(null)
  const [speakingIndex,setSpeakingIndex]=useState<number|null>(null)
  const [lang,setLang]=useState<Language>(() => {
    const raw=params.get('lang')
    return raw==='en'?'en':'hinglish'
  })
  const [input,setInput]=useState<InputState>('idle')
  const meter=useRef<HTMLDivElement>(null)
  const [guide,setGuide]=useState<Guide>()
  const [focus,setFocus]=useState<Focus|undefined>(board?'sand':undefined)
  const [guess,choose]=useState<Guess|null>(null)

  const [level,setLevel]=useState<typeof levels[number]>(dynamic?(params.get('class')==='11'?'11':'10'):'9')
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
  const showTutor=!chemistry || (guess!==null && (active || (ready && !!voice)))
  const sample = useRef<HTMLAudioElement>(null)
  const session=useRef<ReturnType<typeof openSession>|null>(null)
  const [checking,setChecking]=useState(true)
  const [phase,setPhase]=useState<Phase>('opening')
  const [notice,note]=useState('')
  const [progress,checks]=useState(emptyProgress)
  const [failed,fail]=useState(false)
  const [access,setAccess]=useState<Access>({})
  const checkingRef=useRef<AbortController|null>(null)

  async function check(){
    checkingRef.current?.abort()
    const controller=new AbortController()
    checkingRef.current=controller
    const {signal}=controller
    const timeout=window.setTimeout(()=>controller.abort(),7000)
    setChecking(true);setReady(false);fail(false);setStatus('Checking the lesson server…')
    const judge=await judgeLink
    let error='Server unavailable. Check that the voice lab is running.'
    try{
      const [options,{keyPresent,...allowance}]=await Promise.all(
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
      const personal=!!ownKey(), usable=keyPresent||personal
      setAccess(personal?{tier:'byok'}:allowance)
      setReady(usable);fail(!usable)
      if(judge===false&&allowance.tier==='public') note('That judge link was not accepted. You have the public demo.')
      setStatus(usable?'Server ready · Microphone off':'Server online · Add a Sarvam API key and recheck.')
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
  const spent=!!limitOf(access)
  useEffect(()=>{
    // Free the line once the last free answer has played or failed.
    if(active&&spent&&(phase==='listen'||phase==='retry')) session.current?.stop()
  },[active,spent,phase])
  const [textOnly,setTextOnly]=useState(false)
  function start(initialText?:string){
    setTextOnly(!!initialText)
    if(dynamic){setBlocks([]);setTarget(null);setSpeakingIndex(null)}
    sample.current?.pause()
    setPhase('opening');note('');checks(emptyProgress)
    setActive(true);fail(false)
    setStatus('Starting session')
    session.current=openSession(voice,{
      lesson:()=>control.current.ref,
      lessonDone:(ref,checkin)=>control.current.done?.(ref,checkin),
      dictation:()=>control.current.dictate,
      guide:setGuide,
      board:cue=>{
        if(!cue)setTarget(null)
        setBlocks(prev=>cue?[...prev,cue]:[])
      },
      speaking:setSpeakingIndex,
      language:setLang,
      access:value=>setAccess(prev=>({...prev,...value})),
      input:setInput,
      level:rms=>{
        // Map -65 to -15 dBFS onto the button without re-rendering the diagram.
        const strength=Math.min(1,Math.max(0,(20*Math.log10(Math.max(.00001,rms))+65)/50))
        meter.current?.style.setProperty('--level',strength.toFixed(3))
      },
      cue:(next,message='')=>{setPhase(next);note(message)},
      checks,select,question:ask,reply:part=>say(prev=>part?prev+part:''),
      serverTime:metric,playbackTime:playback,
      connected:()=>{connect(true);setStatus('Voice connected · Mic on')},
      end:(message,error)=>{
        setActive(false);note('');connect(false);fail(error);setStatus(message);setSpeakingIndex(null)
        ask('');say('');metric(0);playback(0);select('')
      }
    },open?{topic:'open',level,initialText,playground:dynamic,lang:dynamic?lang:undefined,filterBoard:board,filterGuess:guess??undefined,filterFocus:focus}:undefined)
  }
  function point(object:Focus){
    if(active) session.current?.interrupt(object)
    setFocus(object)
  }
  // These pages listen continuously, which the public tier does not allow.
  const handsFree=limitOf(access,true)
  // ?course=N opens a full topic lesson. It shares this session with the open board.
  const course=Number(params.get('course'))
  const Page=Number.isInteger(course)&&course>0?CoursePage:Playground
  if(dynamic) return <Page number={course} pilot={pilot} control={control} blocks={blocks} target={target} speakingIndex={speakingIndex}
    lang={lang} setLang={next=>{setLang(next);session.current?.setLanguage(next)}} grade={level} guide={guide}
    point={id=>{if(session.current?.point(id))setTarget(id)}}
    askText={(text,more)=>{control.current.pause?.();if(!active&&text){start(text);return true}
      return session.current?.askText(text,more)??false}}
    enableMic={textOnly?async()=>{if(await session.current?.enableMic())setTextOnly(false)}:undefined}
    check={(id,answer)=>{if(session.current?.check(id,answer))setTarget(id)}}
    pause={()=>session.current?.togglePause()} interrupt={()=>session.current?.interrupt()}
    active={active} connected={connected}
    ready={ready&&!!voice} checking={checking} failed={failed} status={status} notice={notice}
    phase={phase} progress={progress} teacher={voiceName(voice)} question={question} reply={reply}
    input={input} meter={meter} press={id=>{control.current.pause?.();return session.current?.press(id)??false}} release={()=>session.current?.release()}
    access={access} start={()=>start()} stop={()=>session.current?.stop()} retry={check}/>
  if(board) return <PointLesson guide={guide} togglePause={()=>session.current?.togglePause()} focus={focus??'sand'} point={point} active={active} connected={connected}
    ready={ready&&!!voice} checking={checking} failed={failed} status={status} notice={notice}
    phase={phase} progress={progress} teacher={voiceName(voice)} question={question} reply={reply}
    input={input} meter={meter} press={()=>session.current?.press()??false} release={()=>session.current?.release()}
    access={access} start={start} stop={()=>session.current?.stop()} retry={check}/>
  if(open) return <main className={chemistry?"home chemistry":"home"}>
    <header>
      {(!chemistry||active)&&<div role="status" className="home-status" data-ready={!failed && !checking && (!active || connected)}>
        {checking?'Checking connection…':failed?'Connection issue':connected?'Connected · Mic on':active?'Connecting…':'Server ready · Microphone off'}
      </div>}
    </header>
    <section>
      {chemistry?<FilterLab guess={guess} focus={focus} connecting={active&&!connected} inspect={point} choose={value=>{setFocus(undefined);choose(value)}} active={active}/>:!active && <>
        <h1>Where are you stuck<span>?</span></h1>
        <p>Ask your AI tutor in Hinglish. You can interrupt mid-sentence.</p>
      </>}
      {showTutor&&<>
      <div className="preferences">
        {!chemistry&&<select aria-label="Level" disabled={active} value={level}
          onChange={e=>setLevel(levels[e.currentTarget.selectedIndex])}>
          {levels.map(value=><option key={value} value={value}>{value==='college'?'College':'Class '+value}</option>)}
        </select>}
        {voice && <>
          <select aria-label="Teacher voice" disabled={active} value={voice}
            onChange={e=>{sample.current?.pause();setVoice(e.currentTarget.value)}}>
            {voices.map(id=><option key={id} value={id}>{voiceName(id)}</option>)}
          </select>
          {!active && <>
            <button className="preview" aria-label={'Preview '+voiceName(voice)} title="Play or stop voice sample"
              onClick={()=>{
                const player=sample.current
                if(!player) return
                if(!player.paused) player.pause()
                else {player.currentTime=0;void player.play().catch(()=>note('Voice sample unavailable.'))}
              }}>
              <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12"/>
              </svg>
            </button>
            <audio key={voice} ref={sample} preload="none" src={'/voices/'+voice+'.wav'}/>
          </>}
        </>}
      </div>
      {active ? <>
        <TurnPanel teacher={voiceName(voice)} phase={phase} notice={notice} progress={progress} connected={connected}/>
        <div className="home-actions">
          <button className="primary" disabled={!connected} onClick={()=>session.current?.interrupt()}>Interrupt</button>
          <button onClick={()=>session.current?.stop()}>End session</button>
        </div>
        <article aria-live="polite">
          {question && <p><b>You</b>{question}</p>}
          {reply && <p><b>{voiceName(voice)}</b>{reply}</p>}
        </article>
      </> : <>
        {failed && <div role="alert">{status} <button onClick={check}>Check connection</button></div>}
        {!failed && notice && <div role="status">{notice}</div>}
        {handsFree?<LimitCard limit={handsFree} retry={check}/>:<>
        <button className="primary" disabled={!ready || !voice} onClick={()=>start()}>
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
            <rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v4"/>
          </svg>{chemistry?'Ask about the experiment':'Start microphone'}
        </button>
        <small>Audio goes to Sarvam when you start. API charges may apply.</small><TurnsLeft access={access}/></>}
        {!chemistry&&<a className="lesson" href="?lesson=mixtures">Try pointing at the diagram <span>→</span></a>}
      </>}
      </>}
      {chemistry && guess && !showTutor && <small>Voice tutor unavailable. You can still try the experiment.</small>}
    </section>
    <footer><span>AI can make mistakes. Check important answers.</span>
      {!active && chemistry && <a href="?topic=open">Ask any topic ↗</a>}
      {!active && !chemistry && <a href="?topic=motion">Voice lab ↗</a>}
    </footer>
  </main>
  return <main className="voice-lab">
    <header>Voice lab</header>
    <section>
      <div className="connection" data-state={failed?'error':connected?'live':checking||active?'busy':'local'} role="status">
        {status}
      </div>
      <h1>Read a distance–time graph.</h1>
      {!active&&<a className="practice-link" href="?topic=open">Ask any topic</a>}
      <a className="practice-link" href="?lesson=guided">Guided lesson</a>
      <p>Class 9 Science · Motion · Hinglish</p>
      {!active && <a className="practice-link" href="?lesson=guided">Learn with Mohit · Guided ride →</a>}
      {!active && <a className="practice-link" href="?lesson=motion">Try the cyclist experiment · No microphone needed →</a>}
      {!active && <p>Try the teacher’s voice below. Start the microphone to connect, then select AB and ask “Yahaan distance kyun nahi badh raha?”</p>}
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
      {handsFree&&!active&&<LimitCard limit={handsFree} retry={check}/>}
      <div className="controls">
        <button disabled={(!ready || !voice || !!handsFree) && !active} onClick={()=>active?session.current?.stop():start()}>{active?'End session':'Start microphone'}</button>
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
const params=new URLSearchParams(location.search)
const lesson=params.get('lesson')
const topic=params.get('topic')
const page=params.get('page')
const home=!lesson&&!topic&&!page&&!params.has('theme')

if(topic==='playground')document.title='Voice playground · Inkterrupt'
if(home)document.title='Inkterrupt · Interactive learning'
if(page==='subjects'&&!lesson&&!topic)document.title='Explore subjects · Inkterrupt'
if(page==='course'&&!lesson&&!topic)document.title='Class 10 Maths · Inkterrupt'
createRoot(document.getElementById('root')!).render(
  topic==='playground'?<Lab open dynamic/>:
  topic==='board'?<Lab open board/>:
  page==='showcase'?<Showcase/>:
  !lesson&&!topic&&page==='science'?<Science/>:
  !lesson&&!topic&&page==='english'?<English/>:
  !lesson&&!topic&&page==='course'?<CourseContents/>:
  !lesson&&!topic&&page==='subjects'?<SubjectBrowser grade={params.get('class')==='11'?'11':'10'}/>:
  home?<NightHome/>:<Studio>
    {lesson==='mixtures'?<Lab open chemistry/>:
      lesson==='draw'?<DrawRide/>:
      lesson==='motion'||lesson==='guided'?<MotionLesson guided={lesson==='guided'}/>:
      topic==='motion'||topic==='open'?<Lab open={topic==='open'}/>:null}
  </Studio>
)
