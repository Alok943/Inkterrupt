import {useEffect, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {DistanceTimeGraph} from './classroom/DistanceTimeGraph'
import {DISTANCE_TIME_POINTS, DISTANCE_TIME_SEGMENTS, INITIAL_BOARD_REVISION} from './classroom/motionFixture'
import type {Selection} from './classroom/types'
import './classroom/classroom.css'
import './style.css'

function voiceName(id:string){
  return id.charAt(0).toUpperCase()+id.slice(1)
}

function Lab(){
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
  const choose = useRef((_selection?:Selection)=>{})
  const stop = useRef(()=>{})
  const cut = useRef(()=>{})
  async function check(){
    try {
      const options:string[] = await (await fetch('/api/voices')).json()
      setVoices(options)
      setVoice(previous=>options.includes(previous)?previous:options[0])
      const {keyPresent} = await (await fetch('/api/health')).json()
      const probe = new WebSocket('/ws?mode=probe')
      probe.onmessage = () => {
        setReady(keyPresent)
        setStatus(keyPresent?'Connected · key present, unverified':'Connected · add your Sarvam key')
      }
      probe.onerror = () => setStatus('Socket unavailable')
    } catch { setStatus('Backend offline') }
  }
  useEffect(()=>{void check();return ()=>stop.current()},[])
  async function start(){
    sample.current?.pause()
    ask('');say('');metric(0);playback(0);select('')
    setActive(true)
    setStatus('Opening microphone…')
    const context = new AudioContext({sampleRate:16000})
    let mic: MediaStream|undefined, socket: WebSocket|undefined
    let closed=false, until=0, turn=-1, pending=0, lastSpeech=-1, endpoint=-1, waiting=false, measured=false
    const playing = new Set<AudioBufferSourceNode>()
    function silence(){
      for(const source of playing) source.stop()
      playing.clear()
      until=0
    }
    function end(message:string){
      if(closed) return
      closed=true
      silence()
      mic?.getTracks().forEach(track=>track.stop())
      socket?.close()
      void context.close()
      connect(false);select('');ask('');say('');metric(0);playback(0)
      setActive(false)
      setStatus(message)
    }
    stop.current=()=>end('Session ended')
    cut.current=()=>choose.current()
    choose.current=(selection)=>{
      if(socket?.readyState!==WebSocket.OPEN) return
      silence()
      pending++
      waiting=false
      if(selection) select(selection.selected_id)
      socket.send(selection ? JSON.stringify({type:'board.select',...selection}) : 'interrupt')
    }
    try {
      await context.resume()
      mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true, noiseSuppression:true,channelCount:1}})
      if(closed){mic.getTracks().forEach(t=>t.stop());return}
      await context.audioWorklet.addModule('/capture.js')
      if(closed) return
      const capture = new AudioWorkletNode(context,'capture')
      const source = context.createMediaStreamSource(mic)
      setStatus('Connecting to Sarvam…')
      const params = new URLSearchParams({voice,revision:String(INITIAL_BOARD_REVISION)})
      socket = new WebSocket('/ws?'+params)
      socket.onclose=e=>end(e.code===4401?'Missing API key':'Disconnected · check key, network and quota')
      capture.port.onmessage=({data})=>{
        if(closed) return
        if(data.speech){
          lastSpeech=data.frameTime
          if(playing.size || waiting) cut.current()
        }
        if(socket?.readyState===WebSocket.OPEN){
          if(socket.bufferedAmount>64000) return end('Network too slow · try again')
          socket.send(data.frame)
        }
      }
      socket.onmessage=({data:raw})=>{
        if(closed) return
        const {type,data,turn:id}=JSON.parse(raw)
        if(type==='ready'){
          connect(true)
          setStatus('Listening · live Sarvam session')
          source.connect(capture).connect(context.destination)
        }
        if(type==='stopped' || type==='invalidSelection'){
          pending=Math.max(0,pending-1);turn=id
          if(type==='invalidSelection') {select('');setStatus('Select the segment again')}
          return
        }
        if(pending || id<turn) return
        if(type==='partial') ask(data)
        if(type==='question'){
          silence();turn=id;ask(data);say('');metric(0);playback(0)
          endpoint=lastSpeech;lastSpeech=-1;waiting=true;measured=false
        }
        if(type==='complete' || type==='error') waiting=false
        if(type==='text') say(s=>s+data)
        if(type==='error') setStatus(data)
        if(type==='firstAudio') metric(data)
        if(type==='audio'){
          const samples = new Int16Array(Uint8Array.from(atob(data), c=>c.charCodeAt(0)).buffer)
          const buffer = context.createBuffer(1,samples.length,24000)
          buffer.getChannelData(0).set(Float32Array.from(samples,v=>v/32768))
          const node=context.createBufferSource()
          node.buffer=buffer
          node.connect(context.destination)
          playing.add(node)
          node.onended=()=>playing.delete(node)
          until=Math.max(context.currentTime,until)
          node.start(until)
          if(!measured && endpoint>=0){
            const onset=samples.findIndex(v=>Math.abs(v)>327)
            if(onset>=0){
              measured=true
              playback(Math.round(1000*(until+onset/24000-endpoint)))
            }
          }
          until+=buffer.duration
        }
      }
    } catch { end('Microphone unavailable · check browser permissions') }
  }
  return <main className="voice-lab">
    <header>inkterrupt<span>.</span><small>01 / Voice lab</small></header>
    <section>
      <small aria-live="polite">{status}</small>
      <h1>Read a distance–time graph.</h1>
      <p>Class 9 Science · Hinglish · Ask “Yahaan distance kyun nahi badh raha?”</p>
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
      {active && <p>AI teacher · {voiceName(voice)}</p>}
      <div className="controls">
        <button disabled={(!ready || !voice) && !active} onClick={()=>active?stop.current():start()}>{active?'End session':'Start microphone'}</button>
        {active?<button onClick={()=>cut.current()}>Interrupt</button>:<button onClick={check}>Check connection</button>}
      </div>
      {!active && <p>Starting the microphone streams speech to Sarvam and may use API credits.</p>}
      {connected && <div className="ic-shell live-plot">
        <DistanceTimeGraph points={DISTANCE_TIME_POINTS} segments={DISTANCE_TIME_SEGMENTS}
          selectedId={selected || null} boardRevision={INITIAL_BOARD_REVISION}
          helperText="Select a segment to interrupt and ask about it."
          onSelect={selection=>choose.current(selection)}/>
      </div>}
    </section>
    <article><small>You</small><div>{question||'Your transcript will appear here.'}</div></article>
    <article><small>{voiceName(voice)||'Tutor'}</small><div>{reply||'Waiting for a question.'}</div></article>
    <footer>Final transcript to first audio at server <b>{time?time+' ms':'—'}</b></footer>
    <footer>Speech end to scheduled playback (estimate) <b>{delay?delay+' ms':'—'}</b></footer>
  </main>
}
createRoot(document.getElementById('root')!).render(<Lab/>)
