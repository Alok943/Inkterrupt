export type Phase = 'opening' | 'linking' | 'listen' | 'hearing' | 'thinking' | 'speaking' | 'retry'
export type Progress = {mic:boolean, transcript:boolean, text:boolean, audio:boolean}
export const emptyProgress:Progress = {mic:false,transcript:false,text:false,audio:false}

export function TurnPanel({phase,teacher,notice,connected,progress}:{
  phase:Phase, teacher:string, notice:string, connected:boolean, progress:Progress
}){
  const cues:Record<Phase,[string,string]>={
    opening:['Allow microphone access','Choose Allow in your browser to begin.'],
    linking:['Connecting to voice…','Wait for the signal to speak.'],
    listen:['Your turn · Speak now','Ask a question in Hinglish. Pause when you finish.'],
    hearing:['I’m listening','Keep speaking, then pause for a reply.'],
    thinking:[teacher+' is preparing a reply','You can interrupt if you want to add something.'],
    speaking:[teacher+' is speaking','Listen, or speak at any time to interrupt.'],
    retry:['Your turn · Try again','Ask the question again or restart the session.']
  }
  const [title,hint]=cues[phase]
  const steps = [
    ['Mic input',progress.mic],['Transcription',progress.transcript],
    ['Teacher text',progress.text],['Playback',progress.audio]
  ] as const
  return <div className="turn-panel" data-phase={phase}>
    <div className="turn-main" role="status" aria-atomic="true">
      <span className="turn-icon" aria-hidden="true">
        {phase==='thinking'||!connected?'…':phase==='retry'?'!':
          <svg viewBox="0 0 32 32" width="28" height="28" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round">
            {phase==='speaking'?<path d="M4 14v4m6-10v16m6-21v26m6-20v14m6-10v6"/>:
              <><rect x="11" y="3" width="10" height="17" rx="5"/><path d="M6 15a10 10 0 0 0 20 0M16 25v4m-4 0h8"/></>}
          </svg>}
      </span>
      <div><strong>{title}</strong><span>{notice||hint}</span></div>
    </div>
    <div className="checks" aria-label="Voice checks">
      {steps.map(([label,ok])=><span key={label} className={ok?'passed':''}>
        <span aria-hidden="true">{ok?'✓':'○'}</span> {label}
        <span className="sr-only">{ok?' verified':' pending'}</span>
      </span>)}
    </div>
    {phase==='listen' && progress.audio && progress.transcript && progress.text &&
      <small className="verified">Voice exchange complete · Ready for your next question</small>}
  </div>
}

// The probe verifies the loopback socket only. It never starts a paid session.
export function probeSocket(signal:AbortSignal){
  return new Promise<void>((resolve,reject)=>{
    signal.throwIfAborted()
    const ws=new WebSocket('/ws?mode=probe')
    function finish(ok=false){
      signal.removeEventListener('abort',abort)
      ws.onmessage=ws.onerror=ws.onclose=null
      ws.close()
      if(ok) resolve()
      else reject(new Error('Socket check failed'))
    }
    const abort=()=>finish()
    signal.addEventListener('abort',abort,{once:true})
    ws.onerror=ws.onclose=abort
    ws.onmessage=event=>{
      try { finish(JSON.parse(event.data).type==='ready') }
      catch { finish() }
    }
  })
}
