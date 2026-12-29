// Manual. Each run makes a few paid provider calls. Prints timings only.
// node tests/latency-browser.cjs <question 16 kHz mono PCM> [port] [voice turns] [lang]
const {chromium}=require('playwright')
const fs=require('node:fs')
const {spawn}=require('node:child_process')
const [,,file,port='8794',count='2',lang='en']=process.argv
const turns=Number(count)
if(!file||!Number.isInteger(turns)||turns<0||turns>4)throw Error('Usage: question.pcm port 0-4 lang')
const origin='http://127.0.0.1:'+port
;(async()=>{
 // ATTACH=1 uses the server already on that port.
 const server=process.env.ATTACH?undefined:spawn('.venv/Scripts/python.exe',['-m','uvicorn','apps.api.main:app','--host','127.0.0.1','--port',port,'--log-level','warning'],
  {stdio:'inherit',env:{...process.env,INKTERRUPT_REVIEW:'0',INKTERRUPT_ALLOWED_ORIGINS:origin}})
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
  for(let i=0;i<40&&!await fetch(origin+'/api/health').catch(()=>false);i++)await new Promise(r=>setTimeout(r,250))
  const p=await b.newPage()
  p.setDefaultTimeout(30000)
  await p.addInitScript(base64=>{
   const now=()=>performance.now()
   const play=HTMLMediaElement.prototype.play
   HTMLMediaElement.prototype.play=function(){window.clip=this;return play.call(this)}
   window.addEventListener('keydown',e=>{if(e.code==='Space')window.keyAt=now()},true)
   const pause=HTMLMediaElement.prototype.pause
   HTMLMediaElement.prototype.pause=function(){
     if(this===window.clip&&!this.paused&&window.keyAt)window.stopMs=Math.round(now()-window.keyAt)
     return pause.call(this)
   }
   const pcm=new Int16Array(Uint8Array.from(atob(base64),c=>c.charCodeAt(0)).buffer)
   window.rows=[];window.stalls=[]
   new PerformanceObserver(l=>l.getEntries().forEach(e=>stalls.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask',buffered:true})
   window.begin=kind=>{rows.push({kind,at:now(),plays:[],packets:0});return rows.length-1}
   const row=()=>rows.at(-1)
   const stamp=(name)=>{const r=row();if(r&&r[name]===undefined)r[name]=Math.round(now()-r.at)}
   navigator.mediaDevices.getUserMedia=async()=>{
    const ctx=new AudioContext({sampleRate:16000}),dest=ctx.createMediaStreamDestination()
    await ctx.resume()
    window.say=()=>new Promise(done=>{
     const s=ctx.createBufferSource()
     s.buffer=ctx.createBuffer(1,pcm.length,16000)
     s.buffer.getChannelData(0).set(Float32Array.from(pcm,v=>v/32768))
     s.connect(dest);s.onended=done;s.start()
    })
    return dest.stream
   }
   const Socket=WebSocket
   window.WebSocket=class extends Socket{
    constructor(...a){
     super(...a)
     this.addEventListener('open',()=>stamp('socketOpen'))
     this.addEventListener('message',({data})=>{
      const m=JSON.parse(data),r=row()
      if(!r)return
      if(m.type==='question')r.turn=m.turn
      if(m.type==='audio'&&m.turn===r.turn){r.packets++;stamp('audioPacket')}
      else if(['ready','question','error','input.retry','input.empty'].includes(m.type))stamp(m.type)
      if(['firstText','firstPhrase','httpHeaders','firstAudio'].includes(m.type)&&m.turn===r.turn)(r.server??={})[m.type]=m.data
     })
    }
    send(x){if(x==='speech_end')begin('voice');else if(typeof x==='string'&&x.includes('playground.ask'))stamp('asked');super.send(x)}
   }
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(when=0){
    const r=row()
    if(r&&when>0&&r.turn!==undefined){
     const due=now()-r.at+1000*(when-this.context.currentTime)
     const last=r.plays.at(-1)
     if(!last){r.play=Math.round(due);r.latency=Math.round(1000*(this.context.outputLatency||0));r.state=this.context.state}
     else if(due-last>15)(r.gaps??=[]).push(Math.round(due-last))
     r.plays.push(due+1000*this.buffer.duration)
    }
    return start.call(this,when)
   }
  },fs.readFileSync(file).toString('base64'))
  await p.goto(origin+'/?topic=playground&class=10&lang='+lang+'&pilot=M10-POL-01&chapter=polynomials')
  const start=p.getByRole('button',{name:'Start microphone',exact:true})
  await start.waitFor()
  await p.waitForFunction(()=>[...document.querySelectorAll('button')].some(x=>x.textContent.includes('Start microphone')&&!x.disabled))
  const show=async()=>{
   const r=await p.evaluate(()=>{const {plays,at,...r}=rows.at(-1);return {...r,stall:stalls.filter(([t])=>t>at).reduce((n,[,d])=>n+d,0)}})
   console.log(JSON.stringify(r))
  }
  const heard=()=>p.waitForFunction(()=>rows.at(-1).play!==undefined||rows.at(-1).error||rows.at(-1)['input.retry']||rows.at(-1)['input.empty'])
  if(!turns||process.env.TYPED){
   await p.evaluate(()=>{begin('click')})
   await p.getByRole('button',{name:/Explain this step|Ask the tutor|Explain/}).first().click()
   await heard();await p.waitForTimeout(2500);await show()
  }else{
   await p.evaluate(()=>{begin('connect')})
   await start.click()
   await p.getByRole('button',{name:'Hold to talk'}).waitFor()
   await show()
  }
  for(let i=0;i<turns&&!process.env.TYPED;i++){
   if(process.env.INTERRUPT){
     const btn=name=>p.getByRole('button',{name,exact:true})
     if(i){
       await p.waitForFunction(()=>document.querySelector('[aria-label="Chapter topic"]')?.disabled===false)
       await btn(i%2?'Hinglish':'English').click()
     }
     await btn('Play narration').click()
     await p.waitForFunction(()=>window.clip&&!clip.paused&&clip.currentTime>.65)
     console.log('before',await p.evaluate(()=>({audio:clip.currentTime/clip.duration,board:Number(document.querySelector('.chapter-board-stage [data-progress]')?.dataset.progress)})))
   }
   await p.evaluate(()=>document.activeElement?.blur?.())
   await p.keyboard.down('Space')
   await p.waitForTimeout(150)
   await p.evaluate(()=>say())
   if(process.env.INTERRUPT)console.log('during',await p.evaluate(()=>({stopMs:window.stopMs,paused:clip.paused,audio:clip.currentTime/clip.duration,board:Number(document.querySelector('.chapter-board-stage [data-progress]')?.dataset.progress)})))
   await p.keyboard.up('Space')
   await heard();await p.waitForTimeout(3500);await show()
   if(process.env.INTERRUPT){
     const resume=p.getByRole('button',{name:'Resume narration',exact:true})
     await resume.click()
     await p.waitForTimeout(450)
     console.log('resume',await p.evaluate(()=>({paused:clip.paused,audio:clip.currentTime/clip.duration,board:Number(document.querySelector('.chapter-board-stage [data-progress]')?.dataset.progress)})))
     await p.getByRole('button',{name:'Pause narration',exact:true}).click()
   }
  }
  await p.close()
 }finally{await b.close();server?.kill()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
