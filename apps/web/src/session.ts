import type {Selection} from './classroom/types'
import {INITIAL_BOARD_REVISION} from './classroom/motionFixture'
import {emptyProgress,type Phase,type Progress} from './turns'

import type {Submission} from './lesson/drawRide'

type View = {
  drawFocus?:(interval:'first'|'second')=>void
  cue:(phase:Phase,notice?:string)=>void
  checks:(value:Progress)=>void
  connected:()=>void
  end:(message:string,failed:boolean)=>void
  select:(id:string)=>void
  question:(text:string)=>void
  reply:(text:string)=>void
  serverTime:(ms:number)=>void
  playbackTime:(ms:number)=>void
}

type TutorOptions = {topic:'motion'|'open',level?:'6'|'7'|'8'|'9'|'10'|'11'|'12'|'college'}

type Snapshot = TutorOptions | {at:number,prediction:string|null,answer:number|null} | {plot:Submission,original:Submission}

export function openSession(voice:string, view:View, snapshot?:Snapshot){
  let mic:MediaStream|undefined, socket:WebSocket|undefined, context:AudioContext
  let closed=false, live=false, until=0, turn=-1, pending=0
  let lastSpeech=-1, endpoint=-1, waiting=false, measured=false, response=false
  let timer:number|undefined, captureTimer:number|undefined, lastFrame=0
  let progress={...emptyProgress}
  const playing=new Set<AudioBufferSourceNode>()
  function update(flags:Partial<Progress>){
    progress={...progress,...flags}
    view.checks(progress)
  }
  function cue(phase:Phase,notice=''){
    clearTimeout(timer)
    view.cue(phase,notice)
  }
  function silence(){
    for(const source of playing){
      source.onended=null
      source.stop()
    }
    playing.clear()
    until=0
    response=false
    waiting=false
  }
  function end(message:string,failed=true){
    if(closed) return
    closed=true
    clearTimeout(timer)
    clearInterval(captureTimer)
    silence()
    mic?.getTracks().forEach(track=>track.stop())
    socket?.close()
    if(context) void context.close()
    view.end(message,failed)
  }
  function interrupt(selection?:Selection, reason:'cancel'|'interrupt'='cancel'){
    if(closed || !live || socket?.readyState!==WebSocket.OPEN) return
    silence()
    pending++
    update({transcript:false,text:false,audio:false})
    if(selection) view.select(selection.selected_id)
    listen()
    socket.send(selection ? JSON.stringify({type:'board.select',...selection}) : reason)
  }
  function listen(){
    cue('listen')
    if(!progress.mic){
      timer=window.setTimeout(()=>view.cue('listen','No speech detected yet. Try saying “Hello” or check your microphone.'),12000)
    }
  }
  function hearing(){
    cue('hearing')
    timer=window.setTimeout(()=>cue('retry','No final transcript yet. Speak closer to the mic and pause.'),8000)
  }
  function thinking(){
    cue('thinking')
    timer=window.setTimeout(()=>view.cue('thinking','Taking longer than usual. You can interrupt and try again.'),6000)
  }
  // Confirm a completed reply only after the final scheduled source has drained.
  function drained(){
    if(snapshot && measured && socket?.readyState===WebSocket.OPEN){
      socket.send(JSON.stringify({type:'playback.done',turn}))
    }
    response=false
    listen()
  }
  function play(data:string){
    const samples=new Int16Array(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer)
    const buffer=context.createBuffer(1,samples.length,24000)
    buffer.getChannelData(0).set(Float32Array.from(samples,v=>v/32768))
    const node=context.createBufferSource()
    node.buffer=buffer
    node.connect(context.destination)
    playing.add(node)
    node.onended=()=>{
      if(!playing.delete(node) || closed || playing.size) return
      if(waiting){
        // Avoid changing speakers between closely spaced network packets.
        timer=window.setTimeout(()=>cue('thinking','Waiting for the rest of the audio…'),650)
      }else drained()
    }
    until=Math.max(context.currentTime,until)
    node.start(until)
    if(!measured){
      const onset=samples.findIndex(v=>Math.abs(v)>327)
      if(onset>=0){
        measured=true
        update({audio:true})
        if(endpoint>=0) view.playbackTime(Math.round(1000*(until+onset/24000-endpoint)))
      }
    }
    if(measured) cue('speaking')
    until+=buffer.duration
  }
  async function start(){
    let failure='Audio unavailable. Check your browser and output device.'
    try{
      context=new AudioContext({sampleRate:16000})
      await context.resume()
      if(closed) return
      failure='Microphone unavailable. Allow microphone access and check your input device.'
      mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1}})
      if(closed){mic.getTracks().forEach(t=>t.stop());return}
      const track=mic.getAudioTracks()[0]
      track.onended=()=>end('Microphone disconnected. Reconnect it and start again.')
      failure='Audio capture could not start. Reload the page and try again.'
      await context.audioWorklet.addModule('/capture.js')
      if(closed) return
      const capture=new AudioWorkletNode(context,'capture')
      capture.onprocessorerror=()=>end('Microphone processing failed. Restart the session.')
      const source=context.createMediaStreamSource(mic)
      cue('linking')
      timer=window.setTimeout(()=>end('Voice connection timed out. Check the network and try again.'),15000)
      failure='Voice connection unavailable. Check the server and try again.'
      const params=new URLSearchParams({voice,revision:String(INITIAL_BOARD_REVISION)})
      if(snapshot&&'topic' in snapshot){
        params.set('topic',snapshot.topic)
        if(snapshot.level) params.set('level',snapshot.level)
      }else if(snapshot&&'plot' in snapshot){
        params.set('plot',snapshot.plot.join(','))
        params.set('original',snapshot.original.join(','))
      }else if(snapshot){
        params.set('at',String(snapshot.at))
        if(snapshot.prediction) params.set('prediction',snapshot.prediction)
        if(snapshot.answer!==null) params.set('answer',String(snapshot.answer))
      }
      socket=new WebSocket('/ws?'+params)
      socket.onclose=e=>end(e.code===4401?'Missing API key. Configure Sarvam and recheck.':
        'Voice disconnected. Check the server, network and Sarvam access.')
      capture.port.onmessage=({data})=>{
        if(closed || !live) return
        lastFrame=performance.now()
        if(data.speech){
          if(!progress.mic) update({mic:true})
          lastSpeech=data.frameTime
          if(playing.size || waiting) interrupt(undefined,'interrupt')
          if(progress.transcript) update({transcript:false,text:false,audio:false})
          hearing()
        }
        if(socket?.readyState===WebSocket.OPEN){
          if(socket.bufferedAmount>64000) return end('Network too slow. Reconnect and try again.')
          socket.send(data.frame)
        }
      }
      socket.onmessage=({data:raw})=>{
        if(closed) return
        try{
          const {type,data,turn:id}=JSON.parse(raw)
          if(type==='ready' && !live){
            live=true
            source.connect(capture).connect(context.destination)
            lastFrame=performance.now()
            captureTimer=window.setInterval(()=>{
              if(track.muted || track.readyState==='ended' || performance.now()-lastFrame>5000)
                end('Microphone input stopped. Check your device and restart.')
            },2000)
            view.connected()
            listen()
            return
          }
          if(type==='stopped' || type==='invalidSelection'){
            pending=Math.max(0,pending-1);turn=id
            if(type==='invalidSelection'){view.select('');cue('retry','Select the graph segment again.')}
            return
          }
          if(pending || id<turn) return
          if(type==='partial' && !response){view.question(data);hearing()}
          if(type==='question'){
            silence()
            turn=id
            view.question(data)
            view.reply('')
            view.serverTime(0)
            view.playbackTime(0)
            update({transcript:true,text:false,audio:false})
            endpoint=lastSpeech;lastSpeech=-1;waiting=true;response=true;measured=false
            thinking()
          }
          if(!response || id!==turn) return
          if(type==='drawFocus'&&(data==='first'||data==='second')) view.drawFocus?.(data)
          if(type==='text'){
            if(!progress.text) update({text:true})
            view.reply(data)
          }
          if(type==='firstAudio') view.serverTime(data)
          if(type==='audio') play(data)
          if(type==='error'){
            silence()
            cue('retry',data+' Ask again or restart the session.')
          }
          if(type==='complete'){
            waiting=false
            if(!measured){silence();cue('retry','No audible reply received. Ask again or restart.')}
            else if(!playing.size) drained()
          }
        }catch{end('Could not play the teacher response. Restart the session.')}
      }
    }catch{end(failure)}
  }
  void start()
  return {interrupt,stop:()=>end('Session ended · Microphone off',false)}
}
