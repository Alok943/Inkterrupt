import {InkClock} from './studio/visuals/inkClock'
import {ownKey,type Access} from './limits'
import {firstSubject,type Guide} from './studio/guide'
import type {BoardCue} from './studio/visuals/types'
import type {Focus} from './lesson/FilterLab'
import type {Selection} from './classroom/types'
import {INITIAL_BOARD_REVISION} from './classroom/motionFixture'
import {emptyProgress,type Phase,type Progress} from './turns'

import type {Submission} from './lesson/drawRide'

export type {BoardCue}
export type InputState = 'idle'|'holding'|'forwarded'|'submitted'|'confirmed'
export type Language = 'hinglish'|'en'|'hi'

type View = {
  lessonDone?:(ref:import('./studio/curated/Practice').LessonRef,checkin:boolean)=>void
  dictation?:()=>((spoken:string)=>void)|undefined
  lesson?:()=>import('./studio/curated/Practice').LessonRef|undefined
  board?:(cue?:BoardCue)=>void
  speaking?:(index:number|null)=>void
  language?:(lang:Language)=>void
  access?:(value:Access)=>void
  level?:(rms:number)=>void
  input?:(state:InputState)=>void
  guide?:(state?:Guide)=>void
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

type TutorOptions = {initialText?:string,playground?:boolean,lang?:Language,filterBoard?:boolean,filterFocus?:Focus,filterGuess?:import('./lesson/FilterLab').Guess,topic:'motion'|'open',level?:'6'|'7'|'8'|'9'|'10'|'11'|'12'|'college'}

type Snapshot = TutorOptions | {at:number,prediction:string|null,answer:number|null} | {plot:Submission,original:Submission}

export function openSession(voice:string, view:View, snapshot?:Snapshot){
  let mic:MediaStream|undefined, socket:WebSocket|undefined, context:AudioContext
  // The board can pause output without suspending microphone capture.
  let output:AudioContext
  let paused=false, onsetAt=-1, frame=0, firstPhrase:string|undefined
  // Exclude leading silence and packet gaps. A suspended output clock also
  // freezes the guide while the microphone remains available for a new turn.
  const elapsed=()=>Math.max(0,Math.min(output.currentTime,until)-onsetAt)*1000
  function refreshGuide(){
    if(!manual || onsetAt<0) return
    cancelAnimationFrame(frame)
    frame=0
    if(output.currentTime<onsetAt){
      if(!paused) frame=requestAnimationFrame(refreshGuide)
      return
    }
    view.guide?.({subject:firstSubject(firstPhrase??''),elapsed,paused,flowing:playing.size>0})
  }
  function resetGuide(){
    cancelAnimationFrame(frame)
    frame=0
    firstPhrase=undefined
    onsetAt=-1
    // A failed restart is retried by the next hold, which reports it if it still fails.
    if(paused && !closed) void output.resume().catch(()=>{})
    paused=false
    if(manual) view.guide?.()
  }
  function togglePause(){
    if(!manual || !response || closed || onsetAt<0 || output.currentTime<onsetAt) return
    paused=!paused
    reviewBoard(paused?'pause':'resume')
    if(dynamic && !paused)reveal()
    clearTimeout(timer)
    void (paused?output.suspend():output.resume()).catch(()=>end('Playback unavailable. Restart the session.'))
    refreshGuide()
  }
  // Set once the server has counted the last free question. Its answer still plays in full.
  let spent=false
  let closed=false, live=false, until=0, turn=-1, pending=0
  let lastSpeech=-1, endpoint=-1, waiting=false, measured=false, response=false
  let timer:number|undefined, captureTimer:number|undefined, lastFrame=0
  // Audio scheduled for this turn and the silence before its first sound, in seconds.
  let queued=0, lead=0
  let selecting=false
  let progress={...emptyProgress}
  const dynamic=!!(snapshot&&'topic' in snapshot&&snapshot.playground)
  const manual=dynamic||!!(snapshot&&'topic' in snapshot&&snapshot.filterBoard)
  let focus:string|null=null
  let quizId:string|null=null
  let dictate:((spoken:string)=>void)|undefined
  let spokenAnswer:string|null=null
  let visible:string[]=[]
  let enableMic:()=>Promise<boolean>=async()=>false
  let reviewing=false
  function reviewBoard(action:'reveal'|'point'|'clear'|'pause'|'resume'|'interrupt',id?:string){
    if(!dynamic || !reviewing || closed || socket?.readyState!==WebSocket.OPEN)return
    socket.send(JSON.stringify({type:'playground.review',action,id,turn,ms:heardMs()}))
  }
  const ink=new InkClock()
  let boardFrame=0
  const cues:BoardCue[]=[]
  const revealed:{index:number,atSample?:number,offset:number}[]=[]
  let speakingIndex:number|null=null
  let boardDirty=false
  let preserveQuiz=false
  let keepOnDrain=false
  let segmentStart:number|undefined
  const captions:{sample:number,text:string}[]=[]
  const pendingAudio:Int16Array[]=[]
  let pendingSamples=0
  const sampleRate=24000
  function setSpeaking(next:number|null){
    if(speakingIndex===next)return
    speakingIndex=next
    view.speaking?.(next)
  }
  function reviewAudio(action:'start'|'gap',duration:number){
    if(!reviewing || closed || socket?.readyState!==WebSocket.OPEN)return
    socket.send(JSON.stringify({type:'playground.review',action,turn,ms:heardMs(),duration:Math.round(duration*1000)}))
  }
  // TTS has no word timestamps here. Use played audio, excluding pauses and packet gaps.
  function reveal(done=false){
    cancelAnimationFrame(boardFrame)
    if(!done && (!measured || paused || heardMs()===0)){
      if(measured && !paused && (cues.length || captions.length || ink.busy))boardFrame=requestAnimationFrame(()=>reveal())
      return
    }
    // HTTP cues and captions share the exact PCM boundary of the next segment.
    // Flash does not expose phrase boundaries, so keep its character estimate.
    const played=heardMs()
    // Never show the following segment during an underrun at its boundary.
    const sample=Math.min((played/1000+lead)*sampleRate,Math.round(queued*sampleRate)-1)
    while(captions.length && (done || captions[0].sample<=sample))view.reply(captions.shift()!.text)
    while(cues.length && (done || (cues[0].atSample===undefined
      ? cues[0].offset*80<=played : cues[0].atSample<=sample))){
      const item=cues.shift()!
      if(boardDirty){visible=[];quizId=null;boardDirty=false;keepOnDrain=false;view.board?.()}
      revealed.push({index:item.index,atSample:item.atSample,offset:item.offset})
      if(item.kind==='quiz')quizId=item.ids[0]
      else if(item.ids[0])visible.push(item.ids[0])
      // If a frame was delayed, catch the pen up to its PCM boundary.
      const at=item.atSample===undefined ? played : Math.max(0,item.atSample*1000/sampleRate-lead*1000)
      ink.start(item,at)
      view.board?.(item)
      reviewBoard('reveal',item.ids[0])
    }
    ink.advance(played,done)
    if(done){
      setSpeaking(null)
    }else if(measured && revealed.length){
      let active:number|null=null
      for(const r of revealed){
        if(r.atSample===undefined ? r.offset*80<=played : r.atSample<=sample) active=r.index
      }
      setSpeaking(active)
    }
    if(cues.length || captions.length || ink.busy)boardFrame=requestAnimationFrame(()=>reveal())
  }
  function point(id:string|null){
    if(!dynamic || !live || closed || held || submitted)return false
    if(id)reviewBoard('point',id)
    else reviewBoard('clear')
    if(response)interrupt()
    focus=id
    return true
  }
  function check(id:string,answer?:string){
    if(!dynamic || spent || !live || closed || held || submitted || socket?.readyState!==WebSocket.OPEN)return false
    if(response)interrupt()
    // A tap is a complete answer, never a sticky focus for the next microphone turn.
    focus=null
    submitted=true
    view.input?.('submitted')
    preserveQuiz=true
    socket.send(JSON.stringify(answer===undefined
      ? {type:'playground.check',focus:id}
      : {type:'playground.answer',focus:id,answer}))
    return true
  }
  let lessonTurn:ReturnType<NonNullable<View['lesson']>>
  let checkin=false
  function askText(text:string,more=false){
    if(!dynamic||spent||!live||closed||held||submitted||socket?.readyState!==WebSocket.OPEN)return false
    if(!more&&(!text.trim()||text.trim().length>400))return false
    if(response)interrupt()
    preserveQuiz=false
    submitted=true
    view.input?.('submitted')
    lessonTurn=view.lesson?.()
    socket.send(JSON.stringify({type:'playground.ask',text:text.trim(),more,focus,visible,lesson:lessonTurn}))
    return true
  }
  function setLanguage(next:Language){
    if(!dynamic || !live || closed || held || submitted || socket?.readyState!==WebSocket.OPEN)return false
    socket.send(JSON.stringify({type:'playground.lang',lang:next}))
    return true
  }
  let held=false, sent=false, submitted=false, peak=0, pressedAt=0
  let finalTimer:number|undefined
  const playing=new Set<AudioBufferSourceNode>()
  function update(flags:Partial<Progress>){
    progress={...progress,...flags}
    view.checks(progress)
  }
  function cue(phase:Phase,notice=''){
    clearTimeout(timer)
    view.cue(phase,notice)
  }
  // Speech that has left the output clock. Packet gaps and queued audio do not count.
  function heardMs(){
    if(!measured) return 0
    const latency=output.outputLatency||output.baseLatency||0
    return Math.max(0,Math.floor(1000*(queued-lead-Math.max(0,until-output.currentTime)-latency)))
  }
  function silence(){
    cancelAnimationFrame(boardFrame)
    ink.freeze()
    cues.length=0
    revealed.length=0
    setSpeaking(null)
    captions.length=0
    segmentStart=undefined
    pendingAudio.length=pendingSamples=0
    for(const source of playing){
      source.onended=null
      source.stop()
    }
    playing.clear()
    resetGuide()
    until=0
    response=false
    waiting=false
  }
  function end(message:string,failed=true){
    if(closed) return
    closed=true
    if(socket?.readyState===WebSocket.OPEN) socket.send(JSON.stringify({type:'session.end',reason:message}))
    delete document.documentElement.dataset.recording
    clearTimeout(timer)
    clearInterval(captureTimer)
    clearTimeout(finalTimer)
    if(manual){view.level?.(0);view.input?.('idle')}
    silence()
    mic?.getTracks().forEach(track=>track.stop())
    socket?.close()
    if(output && output!==context) void output.close()
    if(context) void context.close()
    view.end(message,failed)
  }
  function interrupt(selection?:Selection|Focus, reason:'cancel'|'interrupt'='cancel'){
    if(closed || !live || socket?.readyState!==WebSocket.OPEN) return
    if(response)reviewBoard('interrupt')
    // A new selection clears the conversation, so only plain interruptions report progress.
    if(!selection && response) socket.send(JSON.stringify({type:'playback.heard',turn,ms:heardMs()}))
    silence()
    pending++
    update({transcript:false,text:false,audio:false})
    if(typeof selection==='string'){
      if(manual){
        if(held)release()
        if(!submitted)view.input?.('idle')
        update({mic:false})
      }
      view.question('')
      view.reply('')
      listen()
      selecting=true
      socket.send(JSON.stringify({type:'filter.select',id:selection}))
      return
    }
    if(selection){selecting=true;view.select(selection.selected_id)}
    listen()
    socket.send(selection ? JSON.stringify({type:'board.select',...selection}) : reason)
  }
  function listen(){
    cue('listen')
    if(!manual&&!progress.mic){
      timer=window.setTimeout(()=>view.cue('listen','No speech detected yet. Try saying “Hello” or check your microphone.'),12000)
    }
  }
  // Only the shared board uses push-to-talk. Other lessons still stream continuously.
  function press(answerId?:string){
    const track=mic?.getAudioTracks()[0]
    if(!manual||spent||held||submitted||!live||closed||!track||socket?.readyState!==WebSocket.OPEN)return false
    if(playing.size||waiting||response)interrupt()
    // The browser can suspend either clock on its own. A frozen output would hide the whole reply.
    for(const clock of new Set([context,output])){
      if(clock.state!=='running')void clock.resume().catch(()=>end('Audio paused. Reconnect to enable playback.'))
    }
    held=true
    dictate=view.dictation?.()
    spokenAnswer=answerId && answerId===quizId ? answerId : null
    preserveQuiz=!!spokenAnswer
    sent=false
    peak=0
    pressedAt=context.currentTime
    track.enabled=true
    view.question('')
    view.reply('')
    update(emptyProgress)
    view.input?.('holding')
    cue('hearing')
    return true
  }
  function release(){
    if(!held||closed)return
    held=false
    const track=mic?.getAudioTracks()[0]
    if(track)track.enabled=false
    view.level?.(0)
    if(!sent){
      view.input?.('idle')
      cue('retry',context.currentTime-pressedAt<.2?'Hold longer while you speak.':'No mic signal. Check mute and the selected input device.')
      return
    }
    if(socket?.readyState!==WebSocket.OPEN)return end('Connection lost before release. Please reconnect.')
    submitted=true
    socket.send('speech_end')
    view.input?.('submitted')
    cue('hearing',peak<.004?'Very quiet input. Waiting for words…':'Waiting for words…')
    // Do not let a late transcript become the next question after a timeout.
    finalTimer=window.setTimeout(()=>end('Mic input detected, but no transcript came back. Reconnect and retry.'),10000)
  }
  function inputFrame(data:{rms:number,frame:ArrayBuffer,frameTime:number}){
    if(!held||data.frameTime<=pressedAt||socket?.readyState!==WebSocket.OPEN)return
    const rms=data.rms
    view.level?.(rms)
    peak=Math.max(peak,rms)
    if(!sent){
      if(rms<.0001)return
      sent=true
      update({mic:true})
      lessonTurn=view.lesson?.()
      socket.send(dynamic?JSON.stringify({type:'playground.start',focus:spokenAnswer??focus,lesson:lessonTurn,...(dictate?{dictate:true}:{}),...(visible.length?{visible}:{})}):'speech_start')
    }
    if(socket.bufferedAmount>64000)return end('Network too slow. Reconnect and try again.')
    lastSpeech=data.frameTime
    socket.send(data.frame)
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
    if(dynamic){
      reveal(true)
      if(boardDirty){
        boardDirty=false
        if(!keepOnDrain){visible=[];quizId=null;view.board?.()}
        keepOnDrain=false
      }
    }
    if(measured && socket?.readyState===WebSocket.OPEN){
      socket.send(JSON.stringify({type:'playback.done',turn}))
    }
    response=false
    resetGuide()
    listen()
    if(lessonTurn?.teaching)view.lessonDone?.(lessonTurn,checkin)
    lessonTurn=undefined
    checkin=false
  }
  function play(data:string){
    const samples=new Int16Array(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer)
    if(!dynamic || segmentStart===undefined)return schedule(samples)
    pendingAudio.push(samples)
    pendingSamples+=samples.length
    // Build a runway before starting or recovering from starvation. While playing,
    // coalesce tiny network packets but never wait when the runway is short.
    const ahead=until-output.currentTime
    // Start at 240 ms of PCM. Rebuild a larger buffer only after a real underrun.
    const seconds=!measured?0.24:ahead<=0 ? 0.48 : ahead<0.25 ? 0 : 0.08
    if(pendingSamples>=sampleRate*seconds)flushAudio()
  }
  function flushAudio(){
    if(!pendingSamples)return
    const samples=new Int16Array(pendingSamples)
    let offset=0
    for(const block of pendingAudio){
      samples.set(block,offset)
      offset+=block.length
    }
    pendingAudio.length=pendingSamples=0
    if(!measured)reviewAudio('start',samples.length/sampleRate)
    else if(output.currentTime>until)reviewAudio('gap',output.currentTime-until)
    schedule(samples)
  }
  function schedule(samples:Int16Array){
    const buffer=output.createBuffer(1,samples.length,sampleRate)
    buffer.getChannelData(0).set(Float32Array.from(samples,v=>v/32768))
    const node=output.createBufferSource()
    node.buffer=buffer
    node.connect(output.destination)
    playing.add(node)
    node.onended=()=>{
      if(!playing.delete(node) || closed || playing.size) return
      if(waiting){
        refreshGuide()
        // Avoid changing speakers between closely spaced network packets.
        timer=window.setTimeout(()=>cue('thinking','Waiting for the rest of the audio…'),650)
      }else drained()
    }
    if(onsetAt>=0 && output.currentTime>until) onsetAt+=output.currentTime-until
    until=Math.max(output.currentTime,until)
    if(dynamic && segmentStart!==undefined && !queued)until+=.04
    node.start(until)
    const hadAudio=measured
    if(!measured){
      const onset=samples.findIndex(v=>Math.abs(v)>327)
      if(onset>=0){
        measured=true
        lead=queued+onset/24000
        if(manual) onsetAt=until+onset/24000
        update({audio:true})
        if(endpoint>=0) view.playbackTime(Math.round(1000*(context.currentTime-endpoint+until-output.currentTime+onset/24000)))
      }
    }
    until+=buffer.duration
    queued+=buffer.duration
    if(measured){
      if(dynamic)reveal()
      if(!hadAudio || playing.size===1) refreshGuide()
      cue('speaking')
    }
  }
  async function start(){
    let failure='Audio unavailable. Check your browser and output device.'
    try{
      try{
        context=new AudioContext({sampleRate:16000})
      }catch{
        context=new AudioContext()
      }
      if(manual){
        try{
          output=new AudioContext({sampleRate:24000})
        }catch{
          output=new AudioContext()
        }
      }else output=context
      await Promise.all(output===context?[context.resume()]:[context.resume(),output.resume()])
      if(closed) return
      const initialText=dynamic&&snapshot&&'topic' in snapshot?snapshot.initialText:undefined
      let attach=()=>{}
      let requesting=false
      async function prepareMic(){
        failure='Microphone unavailable. Allow microphone access and check your input device.'
        mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1}})
        if(closed){mic.getTracks().forEach(t=>t.stop());return}
        const track=mic.getAudioTracks()[0]
        if(manual)track.enabled=false
        track.onended=()=>end('Microphone disconnected. Reconnect it and start again.')
        failure='Audio capture could not start. Reload the page and try again.'
        await context.audioWorklet.addModule('/capture.js?v=3')
        if(closed) return
        const capture=new AudioWorkletNode(context,'capture')
        capture.onprocessorerror=()=>end('Microphone processing failed. Restart the session.')
        const source=context.createMediaStreamSource(mic)
        capture.port.onmessage=({data})=>{
          if(closed || !live) return
          lastFrame=performance.now()
          if(manual){inputFrame(data);return}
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
        attach=()=>{
            source.connect(capture).connect(context.destination)
            lastFrame=performance.now()
            captureTimer=window.setInterval(()=>{
              if(manual&&!held)return
              if(track.muted || track.readyState==='ended' || performance.now()-lastFrame>5000)
                end('Microphone input stopped. Check your device and restart.')
            },2000)
        }
      }
      enableMic=async()=>{
        if(requesting||closed||mic)return false
        requesting=true
        try{
          await prepareMic()
          if(closed)return false
          attach()
          return true
        }catch{
          const failedMic=mic as MediaStream|undefined
          failedMic?.getTracks().forEach(t=>t.stop())
          mic=undefined
          view.cue('retry','Microphone unavailable. You can still type.')
          return false
        }finally{requesting=false}
      }
      if(!initialText)await prepareMic()
      if(closed)return
      cue('linking')
      timer=window.setTimeout(()=>end('Voice connection timed out. Check the network and try again.'),15000)
      failure='Voice connection unavailable. Check the server and try again.'
      const params=new URLSearchParams({voice,revision:String(INITIAL_BOARD_REVISION)})
      if(snapshot&&'topic' in snapshot){
        params.set('topic',snapshot.topic)
        if(snapshot.level) params.set('level',snapshot.level)
        if(dynamic){
          params.set('playground','1')
          params.set('pushToTalk','1')
          if(snapshot.lang && snapshot.lang!=='hinglish') params.set('lang',snapshot.lang)
        }
        if(snapshot.filterBoard){
          params.set('filterBoard','1')
          params.set('pushToTalk','1')
        }
        if(snapshot.filterGuess) params.set('filterGuess',snapshot.filterGuess)
        if(snapshot.filterFocus) params.set('filterFocus',snapshot.filterFocus)
      }else if(snapshot&&'plot' in snapshot){
        params.set('plot',snapshot.plot.join(','))
        params.set('original',snapshot.original.join(','))
      }else if(snapshot){
        params.set('at',String(snapshot.at))
        if(snapshot.prediction) params.set('prediction',snapshot.prediction)
        if(snapshot.answer!==null) params.set('answer',String(snapshot.answer))
      }
      const personal=ownKey()
      if(personal) params.set('byok','1')
      socket=new WebSocket('/ws?'+params)
      // The key travels in the first frame. A URL would be written to access logs.
      if(personal) socket.onopen=()=>socket?.send(JSON.stringify({type:'auth','x-sarvam-key':personal}))
      socket.onclose=e=>end(e.code===4401?'Missing API key. Configure Sarvam and recheck.':
        'Voice disconnected. Check the server, network and Sarvam access.')
      socket.onmessage=({data:raw})=>{
        if(closed) return
        try{
          const message=JSON.parse(raw)
          const {type,data,turn:id}=message
          if(type==='quota'){
            spent=message.remainingTurns===0
            view.access?.({remainingTurns:message.remainingTurns,publicPoolOpen:message.publicPoolOpen})
            return
          }
          if(type==='limit'){
            if(message.code==='turns') view.access?.({remainingTurns:0})
            if(message.code==='pool') view.access?.({publicPoolOpen:false})
            return end(message.reason)
          }
          if(type==='ready' && !live){
            live=true
            // Say so on screen whenever the local server saves conversation text.
            reviewing=data==='recording'
            if(reviewing) document.documentElement.dataset.recording='on'
            attach()
            view.connected()
            listen()
            if(initialText)askText(initialText)
            return
          }
          // An older server also answers this way to a progress report it does not know.
          // That must not end the conversation or use up the reply to the interruption.
          if(type==='invalidSelection' && !selecting) return
          if(type==='stopped' || type==='invalidSelection'){
            pending=Math.max(0,pending-1);turn=id
            if(!pending) selecting=false
            if(type==='invalidSelection' && snapshot && 'topic' in snapshot && (snapshot.filterGuess || snapshot.filterBoard)){
              end('Selection unavailable. Restart the voice session.')
              return
            }
            if(type==='invalidSelection'){view.select('');cue('retry','Select the graph segment again.')}
            return
          }
          if(manual){
            if(type==='input.error')return end(data)
            if(type==='input.dictation'){
              clearTimeout(finalTimer)
              submitted=false
              view.input?.('idle')
              if(typeof data==='string')dictate?.(data)
              dictate=undefined
              listen()
              return
            }
            if(type==='input.retry'){
              preserveQuiz=false
              clearTimeout(finalTimer)
              submitted=held=false
              mic?.getTracks().forEach(t=>{t.enabled=false})
              view.level?.(0)
              view.input?.('idle')
              return cue('retry',data)
            }
            if(type==='input.capped'){
              // The server already ended this hold at 15 seconds and is transcribing it.
              if(!held) return
              held=false
              submitted=true
              mic?.getTracks().forEach(t=>{t.enabled=false})
              view.level?.(0)
              view.input?.('submitted')
              cue('hearing','That is the 15 second limit. Answering what you said…')
              finalTimer=window.setTimeout(()=>end('Mic input detected, but no transcript came back. Reconnect and retry.'),10000)
              return
            }
            if(type==='input.forwarded'){
              if(held)view.input?.('forwarded')
              return
            }
            if(type==='question'||type==='input.empty'||type==='input.discarded'){
              clearTimeout(finalTimer)
              submitted=false
              if(type==='input.empty'){
                view.input?.('idle')
                return cue('retry','Audio reached recognition, but no words were detected.')
              }
              if(type==='input.discarded'||pending||id<turn){
                view.input?.('idle')
                return
              }
              view.input?.('confirmed')
            }
          }
          if(type==='language' && (data==='hinglish'||data==='en'||data==='hi')){
            view.language?.(data)
            return
          }
          if(pending || id<turn) return
          if(type==='partial' && !response){view.question(data);if(!manual)hearing()}
          if(type==='question'){
            checkin=false
            silence()
            turn=id
            if(dynamic){
              const keep=preserveQuiz
              preserveQuiz=false
              keepOnDrain=keep
              // The visible quiz remains clickable for retries. Don't treat every
              // future utterance as a new answer to the same prompt.
              spokenAnswer=null
              focus=null
              boardDirty=true
            }
            view.question(data)
            view.reply('')
            view.serverTime(0)
            view.playbackTime(0)
            update({transcript:true,text:false,audio:false})
            endpoint=lastSpeech;lastSpeech=-1;waiting=true;response=true;measured=false;queued=lead=0
            thinking()
          }
          if(!response || id!==turn) return
          if(dynamic && type==='lesson.checkin')checkin=true
          if(dynamic && type==='playground.cue'){
            cues.push(data)
            reveal()
          }
          if(dynamic && type==='speech.segment' && Number.isSafeInteger(data) && data>=0)segmentStart=data
          if(type==='drawFocus'&&(data==='first'||data==='second')) view.drawFocus?.(data)
          if(type==='text'){
            if(manual && firstPhrase===undefined && typeof data==='string') firstPhrase=data
            if(!progress.text) update({text:true})
            if(dynamic && segmentStart!==undefined){
              captions.push({sample:segmentStart,text:data})
              reveal()
            }else view.reply(data)
          }
          if(type==='firstAudio') view.serverTime(data)
          if(type==='audio') play(data)
          if(type==='error'){
            silence()
            cue('retry',data+' Ask again or restart the session.')
          }
          if(type==='complete'){
            flushAudio()
            waiting=false
            if(!measured){silence();cue('retry','No audible reply received. Ask again or restart.')}
            else if(!playing.size) drained()
          }
        }catch{end('Could not play the teacher response. Restart the session.')}
      }
    }catch(error){
      if(error instanceof DOMException){
        if(error.name==='NotAllowedError')failure='Microphone permission denied. Allow access for this site or try Chrome.'
        if(error.name==='NotFoundError')failure='No microphone found. Connect an input device and retry.'
        if(error.name==='NotReadableError')failure='Microphone unavailable. Close other recording apps and retry.'
      }
      end(failure)
    }
  }
  void start()
  return {point,check,askText,enableMic,setLanguage,interrupt,press,release,togglePause,stop:()=>end('Session ended · Microphone off',false)}
}
