// Offline. Checks what the browser tells the server about playback. Synthetic audio and socket only.
const {chromium}=require('playwright')
const {serveLesson,installFakes}=require('./offline-lesson.cjs')
const assert=require('node:assert/strict')

const cases={
  async 'Voice lab confirms each finished reply once'(p,url){
    await open(p,url+'/?topic=motion')
    for(const order of ['complete first','audio first']){
      await p.evaluate(late=>{reply('It stays flat.',1);if(!late)ws.emit('complete',true)},order==='audio first')
      await p.locator('[data-phase=speaking]').waitFor()
      assert.deepEqual(await reports(p,'playback.done'),[],order+' was confirmed early')
      if(order==='audio first'){
        await p.waitForFunction(()=>output.currentTime>finish+.1)
        assert.deepEqual(await reports(p,'playback.done'),[])
        await p.evaluate(()=>ws.emit('complete',true))
      }
      await p.waitForFunction(()=>sent.some(x=>x.type==='playback.done'))
      await p.waitForTimeout(150)
      assert.deepEqual(await reports(p,'playback.done'),[{type:'playback.done',turn:await p.evaluate(()=>ws.turn)}])
    }
  },
  async 'Interrupting reports played speech, not queued speech'(p,url){
    await open(p,url+'/?topic=board')
    await p.evaluate(()=>{reply('Because sand particles are larger than the gaps.',8,.5);ws.emit('complete',true)})
    await p.waitForFunction(()=>output.currentTime>begin+2)
    const clock=await p.evaluate(()=>{
      const now=1000*(output.currentTime-begin-.5)
      document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'Space',bubbles:true,cancelable:true}))
      return now
    })
    await p.waitForFunction(()=>sent.includes('cancel'))
    const sent=await p.evaluate(()=>window.sent)
    const [heard]=sent.filter(x=>x.type==='playback.heard')
    assert.ok(sent.indexOf(sent.find(x=>x.type==='playback.heard'))<sent.indexOf('cancel'))
    assert.ok(heard.ms<=clock+60&&heard.ms>clock-350,`heard ${heard.ms} ms, clock ${clock} ms`)
    assert.equal(sent.some(x=>x.type==='playback.done'),false)
  },
  async 'Stopping before sound reports zero and selection reports nothing'(p,url){
    await open(p,url+'/?topic=board')
    await p.evaluate(()=>{reply('Sand.',0)})
    await p.locator('[data-phase=thinking]').waitFor()
    await p.keyboard.down('Space')
    await p.waitForFunction(()=>sent.includes('cancel'))
    assert.deepEqual((await reports(p,'playback.heard')).map(x=>x.ms),[0])
    await p.keyboard.up('Space')
    await p.evaluate(()=>reply('Sand.',5))
    await p.locator('[data-phase=speaking]').waitFor()
    await p.getByRole('button',{name:'Paper fibres',exact:true}).click()
    await p.waitForFunction(()=>sent.some(x=>x.type==='filter.select'))
    assert.deepEqual(await reports(p,'playback.heard'),[])
  },
  async 'A rejected progress report keeps the session open'(p,url){
    await open(p,url+'/?topic=board')
    const opened=await p.evaluate(()=>sockets.length)
    await p.evaluate(()=>{
      const send=ws.send
      ws.send=frame=>{send(frame);if(String(frame).includes('playback.heard'))ws.emit('invalidSelection')}
      reply('Sand.',5)
    })
    await p.locator('[data-phase=speaking]').waitFor()
    await p.keyboard.down('Space')
    await p.waitForFunction(()=>sent.includes('cancel'))
    await p.waitForTimeout(150)
    assert.equal(await p.evaluate(()=>mic.readyState),'live')
    assert.equal(await p.evaluate(()=>sockets.length),opened)
    await p.keyboard.up('Space')
    // A selection the server refuses must still end the shared board.
    await p.evaluate(()=>{ws.send=()=>ws.emit('invalidSelection')})
    await p.getByRole('button',{name:'Paper fibres',exact:true}).click()
    await p.waitForFunction(()=>mic.readyState==='ended')
  },
  async 'The page says when conversation text is being saved'(p,url){
    const label=()=>p.evaluate(()=>getComputedStyle(document.body,'::after').content)
    await open(p,url+'/?topic=board')
    assert.equal(await label(),'none')
    await p.addInitScript(()=>{
      const emit=WebSocket.prototype.emit
      WebSocket.prototype.emit=function(type,data){return emit.call(this,type,type==='ready'?'recording':data)}
    })
    await open(p,url+'/?topic=board')
    assert.match(await label(),/Saving conversation text/)
    await p.getByRole('button',{name:'End session',exact:true}).click()
    assert.equal(await label(),'none')
  },
  async 'Hold to talk restarts a suspended speaker'(p,url){
    await open(p,url+'/?topic=board')
    await p.evaluate(()=>{reply('Sand.',1);ws.emit('complete',true)})
    await p.waitForFunction(()=>sent.some(x=>x.type==='playback.done'))
    await p.evaluate(()=>output.suspend())
    assert.equal(await p.evaluate(()=>output.state),'suspended')
    await p.keyboard.down('Space')
    await p.waitForFunction(()=>output.state==='running')
    await p.keyboard.up('Space')
    await p.evaluate(()=>{reply('Salt.',1);ws.emit('complete',true)})
    await p.waitForFunction(()=>sent.some(x=>x.type==='playback.done'))
  },
  async 'A speaker that cannot restart ends the session visibly'(p,url){
    await open(p,url+'/?topic=board')
    await p.evaluate(()=>{reply('Sand.',1);ws.emit('complete',true)})
    await p.waitForFunction(()=>sent.some(x=>x.type==='playback.done'))
    await p.evaluate(async()=>{await output.suspend();output.resume=()=>Promise.reject(Error('blocked'))})
    await p.keyboard.down('Space')
    await p.waitForFunction(()=>mic.readyState==='ended')
    await p.getByText(/Audio paused/).first().waitFor()
    await p.keyboard.up('Space')
  }
}

const reports=(p,type)=>p.evaluate(t=>sent.filter(x=>x.type===t),type)

async function open(p,url){
  await p.goto(url)
  await p.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent.includes('Start microphone')&&!b.disabled))
  await p.getByRole('button',{name:'Start microphone'}).click()
  await p.locator('[data-phase=listen]').waitFor()
  await p.evaluate(()=>{
    window.ws=sockets.at(-1)
    window.sent=[]
    ws.send=frame=>{
      if(typeof frame!=='string') return
      sent.push(frame.startsWith('{')?JSON.parse(frame):frame)
      if(['cancel','interrupt'].includes(frame)||frame.includes('filter.select')){ws.turn++;ws.emit('stopped')}
    }
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(when=0,...rest){
      window.output=this.context
      window.begin??=Math.max(when,output.currentTime)
      window.finish=Math.max(when,output.currentTime)+this.buffer.duration
      return start.call(this,when,...rest)
    }
    // Whole seconds of tone, with optional leading silence in the first packet.
    window.reply=(text,seconds,silent=0)=>{
      sent.length=0
      window.begin=undefined
      ws.turn++
      ws.emit('question','Why?')
      ws.emit('text',text)
      for(let s=0;s<seconds;s++){
        const pcm=Int16Array.from({length:24000},(_,i)=>s===0&&i<silent*24000?0:8000*Math.cos(i/5))
        const bytes=new Uint8Array(pcm.buffer)
        let raw=''
        for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192))
        ws.emit('audio',btoa(raw))
      }
    }
  })
}

async function run(){
  const server=await serveLesson()
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
  let failed=0
  try{
    for(const [name,check] of Object.entries(cases)){
      const p=await browser.newPage({viewport:{width:1280,height:840}})
      const errors=[]
      p.setDefaultTimeout(9000)
      p.on('pageerror',e=>errors.push(e.message))
      await p.addInitScript(installFakes,{voice:'reply'})
      await p.route('**/api/health',r=>r.fulfill({json:{keyPresent:true}}))
      await p.route('**/api/voices',r=>r.fulfill({json:['mohit']}))
      try{await check(p,server.url);assert.deepEqual(errors,[]);console.log('passed',name)}
      catch(e){failed++;console.error('FAILED',name,'\n ',String(e.message).split('\n').slice(0,3).join(' '))}
      await p.close()
    }
  }finally{await browser.close();server.close()}
  if(failed)process.exitCode=1
}
run().catch(e=>{console.error(e);process.exitCode=1})
