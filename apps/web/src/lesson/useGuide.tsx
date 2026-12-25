import {useEffect,useRef,useState,type Dispatch} from 'react'
import {openSession} from '../session'
import {TurnPanel,emptyProgress,type Phase} from '../turns'
import {stop,depart,type Ride,type Action} from './motion'

type Clip='ride'|'predict'|'test'|'challenge'|'correct'|'zero'|'total'
type Status='ready'|'loading'|'playing'|'paused'|'choose'|'complete'|'error'
type Track={audio:HTMLAudioElement,clip:Clip}
const labels={
  ready:'Ready to start',loading:'Loading audio…',playing:'Mohit is speaking',
  paused:'Lesson paused',choose:'Your turn · Choose an answer',complete:'Lesson complete',
  error:'Audio unavailable. Retry or open silent practice.'
}

export function useGuide(ride:Ride,dispatch:Dispatch<Action>,reduced:boolean,answer:number|null){
  const track=useRef<Track|null>(null)
  const frame=useRef(0)
  const session=useRef<ReturnType<typeof openSession>|null>(null)
  const [status,setStatus]=useState<Status>('ready')
  const [live,setLive]=useState(false)
  const [phase,setPhase]=useState<Phase>('opening')
  const [notice,setNotice]=useState('')
  const [connected,setConnected]=useState(false)
  const [checks,setChecks]=useState(emptyProgress)
  const [question,setQuestion]=useState('')
  const [reply,setReply]=useState('')
  const [delay,setDelay]=useState(0)
  const [failure,setFailure]=useState('')

  function pause(){
    cancelAnimationFrame(frame.current)
    const audio=track.current?.audio
    if(audio){
      audio.onended=null
      audio.pause()
      setStatus('paused')
    }
  }
  function close(){
    session.current?.stop()
    session.current=null
    setLive(false)
  }
  function reset(){
    pause()
    track.current=null
    close()
    setFailure('')
    setStatus('ready')
  }
  useEffect(()=>{
    function hide(){
      if(document.hidden){pause();close()}
    }
    // Back can restore this page with the ride intact, so keep the matching clip and position.
    function leave(){pause();close()}
    document.addEventListener('visibilitychange',hide)
    window.addEventListener('pagehide',leave)
    return ()=>{
      document.removeEventListener('visibilitychange',hide)
      window.removeEventListener('pagehide',leave)
      reset()
    }
  },[])

  function play(current:Track){
    const {audio,clip}=current
    setFailure('')
    setStatus('loading')
    function follow(){
      if(track.current!==current||audio.paused) return
      if(!reduced && (clip==='ride'||clip==='test') && audio.duration>0){
        const start=clip==='ride'?0:stop.t
        const end=clip==='ride'?stop.t:depart.t
        // Only ended may unlock a question.
        dispatch({type:'sync',seconds:Math.min(end-0.1,start+(end-start)*audio.currentTime/audio.duration)})
        frame.current=requestAnimationFrame(follow)
      }
    }
    audio.onplaying=()=>{
      if(track.current!==current||audio.paused) return
      setStatus('playing')
      cancelAnimationFrame(frame.current)
      follow()
    }
    audio.onwaiting=()=>{if(track.current===current&&!audio.paused) setStatus('loading')}
    function finish(){
      if(track.current!==current) return
      track.current=null
      if(clip==='ride'||clip==='test'){
        dispatch({type:'sync',seconds:clip==='ride'?stop.t:depart.t})
        start(clip==='ride'?'predict':'challenge')
      }else setStatus(clip==='predict'||clip==='challenge'?'choose':'complete')
    }
    audio.onended=finish
    if(audio.ended){finish();return}
    void audio.play().catch(error=>{
      if(track.current===current&&error.name!=='AbortError') setStatus('error')
    })
  }
  function start(clip:Clip){
    pause()
    const current={clip,audio:new Audio('/narration/motion/'+clip+'.wav')}
    track.current=current
    play(current)
  }
  function resume(){
    close()
    setFailure('')
    if(track.current){
      if(status==='error') start(track.current.clip)
      else play(track.current)
    }else if(status==='ready') start('ride')
  }
  function ask(){
    pause()
    setLive(true)
    setConnected(false)
    setChecks(emptyProgress)
    setQuestion('')
    setReply('')
    setNotice('')
    setDelay(0)
    setFailure('')
    setPhase('opening')
    session.current=openSession('mohit',{
      connected:()=>setConnected(true),checks:setChecks,
      cue:(p,n)=>{setPhase(p);setNotice(n||'')},
      end:(message,failed)=>{setLive(false);if(failed) setFailure(message)},
      question:setQuestion,reply:part=>setReply(prev=>part?prev+part:''),
      select:()=>{},serverTime:()=>{},playbackTime:setDelay
    },{at:Math.round(ride.seconds*10),prediction:ride.prediction,answer})
  }
  const playing=status==='playing'||status==='loading'
  const controls=<div className="guide">
    {live?<><TurnPanel phase={phase} teacher="Mohit" notice={notice} connected={connected} progress={checks}/>
      {question&&<p>You · {question}</p>}
      {reply&&<p>Mohit · {reply}</p>}
      {delay>0&&<small>Speech end to scheduled playback · {delay} ms</small>}
    </>:<p role="status">{failure&&failure+' '}{labels[status]} · Mic off</p>}
    <div className="ride-buttons">
      {live?<button className="btn-primary" onClick={resume}>End Q&amp;A and resume</button>:<>
        {status!=='choose'&&status!=='complete'&&<button className="btn-primary" onClick={playing?pause:resume}>
          {playing?'Pause':status==='ready'?'Start lesson':status==='error'?'Retry audio':'Resume'}
        </button>}
        {status!=='ready'&&status!=='error'&&<button onClick={ask}>Ask Mohit · Use mic</button>}
      </>}
    </div>
  </div>
  return {controls,live,playing,start,reset}
}
