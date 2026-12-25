import {useEffect,useRef,useState} from 'react'
import {openSession} from '../session'
import {TurnPanel,emptyProgress,type Phase} from '../turns'
import type {Drawing} from './drawRide'

// The parallel styling pass is optional in a bare checkout.
import.meta.glob('./drawCoach.css',{eager:true})

export function useDrawingCoach(state:Drawing,stopClip:()=>void){
  const session=useRef<ReturnType<typeof openSession>|null>(null)
  const [live,setLive]=useState(false)
  const [connected,setConnected]=useState(false)
  const [phase,setPhase]=useState<Phase>('opening')
  const [notice,setNotice]=useState('')
  const [error,setError]=useState('')
  const [checks,setChecks]=useState(emptyProgress)
  const [question,setQuestion]=useState('')
  const [reply,setReply]=useState('')
  const [interval,setIntervalFocus]=useState<'first'|'second'|null>(null)

  function close(){
    session.current?.stop()
    session.current=null
    setError('')
    setIntervalFocus(null)
    setLive(false)
  }
  useEffect(()=>{
    function hide(){if(document.hidden) close()}
    document.addEventListener('visibilitychange',hide)
    window.addEventListener('pagehide',close)
    return ()=>{
      document.removeEventListener('visibilitychange',hide)
      window.removeEventListener('pagehide',close)
      close()
    }
  },[])

  function ask(){
    const [a,b]=state.points
    if(!state.checked||a===null||b===null||!state.first||session.current) return
    stopClip()
    setPhase('opening')
    setLive(true)
    setConnected(false)
    setChecks(emptyProgress)
    setNotice('')
    setQuestion('')
    setReply('')
    setError('')
    setIntervalFocus(null)
    session.current=openSession('mohit',{
      connected:()=>setConnected(true),checks:setChecks,
      cue:(p,n)=>{
        setPhase(p)
        setNotice(n||'')
        if(p==='hearing'||p==='listen'||p==='retry') setIntervalFocus(null)
      },
      end:(message,failed)=>{
        session.current=null
        setLive(false)
        setIntervalFocus(null)
        if(failed) setError(message)
      },
      drawFocus:setIntervalFocus,
      question:text=>{setQuestion(text);setIntervalFocus(null)},
      reply:part=>setReply(prev=>part?prev+part:''),
      select:()=>{},serverTime:()=>{},playbackTime:()=>{}
    },{plot:[a,b],original:state.first})
  }

  const focus=live&&phase==='speaking'?interval:null
  const controls=state.checked&&<div className="draw-coach" data-live={live}>
    {live?<><button className="coach-end" onClick={close}>End Q&amp;A</button>
      <TurnPanel phase={phase} teacher="Mohit" notice={notice} connected={connected} progress={checks}/>
      <p className="coach-note">Moving a point ends Q&amp;A.</p>
      <div className="coach-transcript">
        {question&&<p>You · {question}</p>}
        {reply&&<p>Mohit · {reply}</p>}
      </div>
    </>:<>
      <button className="coach-ask" onClick={ask}>Ask Mohit about my graph · Use mic</button>
      {error&&<p className="coach-note" role="alert">{error}</p>}
    </>}
  </div>
  return {close,controls,live,focus}
}
