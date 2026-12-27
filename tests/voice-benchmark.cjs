const {chromium}=require('playwright')
const fs=require('node:fs')
const {spawn}=require('node:child_process')
const url='http://127.0.0.1:8765'
async function main(){
  const pcm=fs.readFileSync(process.argv[2])
  const n=Number(process.argv[3]||1)
  if(!Number.isInteger(n)||n<1||n>30) throw Error('Expected 1–30 turns')
  if(await fetch(url+'/api/health').catch(()=>false)) throw Error('Port 8765 already in use')
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-fake-device-for-media-stream']})
  const server=spawn(process.env.INKTERRUPT_PYTHON||'.venv/Scripts/python.exe',['-m','uvicorn','apps.api.main:app','--host','127.0.0.1','--port','8765'],{stdio:'inherit'})
  try{
    for(let i=0;i<60;i++){
      await new Promise(r=>setTimeout(r,200))
      if(server.exitCode!==null) throw Error('Server failed')
      if(await fetch(url+'/api/health').catch(()=>false)) break
    }
    const page=await browser.newPage()
    page.on('pageerror',e=>console.error(e.message))
    await page.addInitScript(base64=>{
      const samples=new Int16Array(Uint8Array.from(atob(base64),c=>c.charCodeAt(0)).buffer)
      window.results=[]
      let active=0
      const start=AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start=function(...args){
        active++
        this.addEventListener('ended',()=>active--)
        return start.apply(this,args)
      }
      window.drained=()=>!active
      navigator.mediaDevices.getUserMedia=async()=>{
        const ctx=new AudioContext({sampleRate:16000})
        const dest=ctx.createMediaStreamDestination()
        await ctx.resume()
        window.ask=()=>{
          const source=ctx.createBufferSource()
          source.buffer=ctx.createBuffer(1,samples.length,24000)
          source.buffer.getChannelData(0).set(Float32Array.from(samples,v=>v/32768))
          source.connect(dest)
          source.start()
        }
        return dest.stream
      }
      // Same threshold as capture.js. Use one browser clock for transport timing.
      let lastSpeech,finalAt
      const Socket=WebSocket
      window.WebSocket=class extends Socket{
        send(frame){
          if(frame instanceof ArrayBuffer){
            const pcm=new Int16Array(frame)
            let energy=0
            for(const sample of pcm) energy+=sample*sample
            if(Math.sqrt(energy/pcm.length)>32767*0.035) lastSpeech=performance.now()
          }
          super.send(frame)
        }
        constructor(...args){
          super(...args)
          this.addEventListener('message',({data})=>{
            const msg=JSON.parse(data)
            if(msg.type==='question'){
              finalAt=performance.now()
              results.push({speechToFinal:lastSpeech===undefined?null:Math.round(finalAt-lastSpeech)})
              lastSpeech=undefined
            }
            if(msg.type==='audio' && results.at(-1)?.finalToPCM===undefined && finalAt!==undefined)
              results.at(-1).finalToPCM=Math.round(performance.now()-finalAt)
            if(['voiceReady','httpHeaders','firstText','firstPhrase','firstAudio','complete','error'].includes(msg.type))
              results.at(-1)[msg.type]=msg.data
          })
        }
      }
    },pcm.toString('base64'))
    await page.goto(url+'/?topic=motion')
    if(process.env.BENCH_VOICE){
      await page.locator('input[name="teacher"][value="'+process.env.BENCH_VOICE+'"]').check()
    }
    await page.getByText('Start microphone').click()
    await page.getByRole('button',{name:/^Segment AB/}).click()
    for(let i=0;i<n;i++){
      await page.evaluate(()=>window.ask())
      await page.waitForFunction(i=>(results[i]?.complete && drained())||results[i]?.error,i,{timeout:45000})
      const row=await page.evaluate(i=>({...results[i],playback:parseInt(document.querySelectorAll('footer b')[1].textContent)}),i)
      console.log(JSON.stringify(row))
      if(row.error || !row.playback) throw Error('Missing playback')
    }
    await page.getByText('End session').click()
  }finally{server.kill();await browser.close()}
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
