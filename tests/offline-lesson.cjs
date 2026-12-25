// Shared by the guided browser tests. Serves a built lesson with silent narration and no backend.
const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const dist=path.resolve(process.env.INKTERRUPT_DIST||path.join(__dirname,'../apps/web/dist'))
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.wav':'audio/wav'}

function silence(seconds){
  const size=Math.round(8000*seconds)*2, wav=Buffer.alloc(44+size)
  wav.write('RIFF',0);wav.writeUInt32LE(36+size,4);wav.write('WAVEfmt ',8)
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22)
  wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34)
  wav.write('data',36);wav.writeUInt32LE(size,40)
  return wav
}

async function serveLesson(clipSeconds=3){
  if(!fs.existsSync(path.join(dist,'index.html'))) throw Error('Build apps/web first or set INKTERRUPT_DIST')
  const clip=silence(clipSeconds)
  const server=http.createServer((req,res)=>{
    const {pathname}=new URL(req.url,'http://127.0.0.1')
    const file=path.join(dist,pathname==='/'?'index.html':pathname)
    const narration=pathname.startsWith('/narration/')
    if(!narration&&(!file.startsWith(dist+path.sep)||!fs.existsSync(file))){res.writeHead(404).end();return}
    res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'})
    res.end(narration?clip:fs.readFileSync(file))
  })
  await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok))
  return {url:'http://127.0.0.1:'+server.address().port,close:()=>server.close()}
}

// Runs in the page before the lesson. Replaces the microphone and, unless live, the voice socket.
function installFakes({voice,denied=false,live=false}){
  window.getTrack=()=>track
  let track
  const Native=Audio
  window.Audio=class extends Native{
    constructor(src){super(src);track=this}
  }
  const start=AudioBufferSourceNode.prototype.start
  let micContext
  // Page timers and AudioContext time are read together. Expect tens of ms of clock error.
  const at=(context,when)=>performance.now()+1000*(when-context.currentTime)
  window.marks={}
  AudioBufferSourceNode.prototype.start=function(when=0,...rest){
    if(this.context!==micContext&&marks.scheduled===undefined){
      const onset=this.buffer.getChannelData(0).findIndex(v=>Math.abs(v)>0.01)
      if(onset>=0) marks.scheduled=at(this.context,Math.max(when,this.context.currentTime)+onset/this.buffer.sampleRate)
    }
    return start.call(this,when,...rest)
  }
  document.addEventListener('click',event=>{
    if(event.target.closest('button')?.textContent.startsWith('Ask Mohit')) marks.ask=event.timeStamp
  },true)
  new MutationObserver(()=>{
    if(marks.ask!==undefined&&marks.ready===undefined&&document.querySelector('[data-phase=listen]')) marks.ready=performance.now()
  }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-phase']})

  window.holdPermission=false
  navigator.mediaDevices.getUserMedia=async()=>{
    if(denied) throw Error('Permission denied')
    if(holdPermission) await new Promise(allow=>{window.allowMic=allow})
    const context=micContext=new AudioContext({sampleRate:16000}), out=context.createMediaStreamDestination()
    await context.resume()
    // samples: mono floats. speechEnd: seconds from clip start to the known end of speech.
    window.speak=(samples,rate,speechEnd)=>{
      const source=context.createBufferSource()
      source.buffer=context.createBuffer(1,samples.length,rate)
      source.buffer.getChannelData(0).set(samples)
      source.connect(out)
      const when=context.currentTime+0.05
      marks.speechEnd=at(context,when+speechEnd)
      source.start(when)
    }
    window.mic=out.stream.getAudioTracks()[0]
    return out.stream
  }
  if(live) return

  // voice: reply | deaf | refuse | error | silent
  window.sockets=[]
  window.WebSocket=class{
    static OPEN=1
    readyState=1
    bufferedAmount=0
    constructor(url){
      this.url=url
      sockets.push(this)
      this.loud=false;this.quiet=0;this.turn=0
      setTimeout(()=>voice==='refuse'?this.drop():this.emit('ready'),50)
    }
    emit(type,data=''){if(this.readyState===1) this.onmessage?.({data:JSON.stringify({type,turn:this.turn,data})})}
    drop(){this.readyState=3;this.onclose?.({code:1011})}
    close(){this.readyState=3}
    send(frame){
      if(typeof frame==='string'&&frame.startsWith('{')){
        const control=JSON.parse(frame)
        if(control.type==='playback.done') this.played=control.turn
        return
      }
      if(frame==='interrupt'||frame==='cancel'){this.turn++;this.emit('stopped');return}
      const pcm=new Int16Array(frame)
      if(Math.sqrt(pcm.reduce((sum,v)=>sum+v*v,0)/pcm.length)>200){this.loud=true;this.quiet=0;return}
      if(!this.loud||++this.quiet<9||voice==='deaf') return
      this.loud=false
      this.turn++
      this.emit('question','synthetic question')
      setTimeout(()=>this.answer(),200)
    }
    answer(){
      if(voice==='error') return this.emit('error','Reply failed.')
      this.emit('text','synthetic reply')
      // 100 ms of leading silence, then 200 ms of tone at 24 kHz.
      const pcm=Int16Array.from({length:7200},(_,i)=>voice==='silent'||i<2400?0:8000*Math.sin(i/5))
      this.emit('audio',btoa(String.fromCharCode(...new Uint8Array(pcm.buffer))))
      this.emit('complete',true)
    }
  }
}
module.exports={serveLesson,installFakes}
