import {useEffect, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'

function Lab(){
  const [status, setStatus] = useState('Checking backend…')
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState(false)
  const [question, ask] = useState('')
  const [reply, say] = useState('')
  const [time, metric] = useState(0)
  const stop = useRef(()=>{})
  const cut = useRef(()=>{})
  async function check(){
    try {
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
    setActive(true)
    setStatus('Opening microphone…')
    const context = new AudioContext({sampleRate:16000})
    let mic: MediaStream|undefined, socket: WebSocket|undefined
    let closed=false, until=0, turn=-1, ignore=false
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
      setActive(false)
      setStatus(message)
    }
    stop.current=()=>end('Session ended')
    cut.current=()=>{
      if(socket?.readyState!==WebSocket.OPEN) return
      silence()
      ignore=true
      socket.send('interrupt')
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
      socket = new WebSocket('/ws')
      socket.onclose=e=>end(e.code===4401?'Missing API key':'Disconnected · check key, network and quota')
      capture.port.onmessage=({data})=>{
        if(data.speech && playing.size) cut.current()
        if(socket?.readyState===WebSocket.OPEN){
          if(socket.bufferedAmount>64000) return end('Network too slow · try again')
          socket.send(data.frame)
        }
      }
      socket.onmessage=({data:raw})=>{
        if(closed) return
        const {type,data,turn:id}=JSON.parse(raw)
        if(type==='ready'){
          setStatus('Listening · live Sarvam session')
          source.connect(capture).connect(context.destination)
        }
        if(type==='stopped'){ignore=false;turn=id;return}
        if(ignore || id<turn) return
        if(type==='partial') ask(data)
        if(type==='question'){silence();turn=id;ask(data);say('');metric(0)}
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
          until+=buffer.duration
        }
      }
    } catch { end('Microphone unavailable · check browser permissions') }
  }
  return <main>
    <header>inkterrupt<span>.</span><small>01 / Voice lab</small></header>
    <section>
      <small aria-live="polite">{status}</small>
      <h1>Talk through a problem.</h1>
      <p>Try “Binary search mein left half kyun hata sakte hain?”</p>
      <div className="controls">
        <button disabled={!ready && !active} onClick={()=>active?stop.current():start()}>{active?'End session':'Start microphone'}</button>
        {active?<button onClick={()=>cut.current()}>Interrupt</button>:<button onClick={check}>Check connection</button>}
      </div>
      <p>Starting the microphone streams speech to Sarvam and may use API credits.</p>
    </section>
    <article><small>You</small><div>{question||'Your transcript will appear here.'}</div></article>
    <article><small>Tutor</small><div>{reply||'Waiting for a question.'}</div></article>
    <footer>Final transcript to first audio at server <b>{time?time+' ms':'—'}</b></footer>
  </main>
}
createRoot(document.getElementById('root')!).render(<Lab/>)
