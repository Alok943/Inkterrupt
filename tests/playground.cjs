const {chromium}=require('playwright')
const {serveLesson,installFakes}=require('./offline-lesson.cjs')
const assert=require('node:assert/strict')

async function run(){
  const server=await serveLesson()
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-gpu']})
  try{
    const p=await browser.newPage()
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(8000)
    await p.addInitScript(installFakes,{voice:'reply'})
    await p.route('**/api/health',r=>r.fulfill({json:{keyPresent:true}}))
    await p.route('**/api/voices',r=>r.fulfill({json:['mohit']}))
    const button=name=>p.getByRole('button',{name,exact:true})
    const shot=async name=>{
      await p.evaluate(()=>document.fonts.ready)
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      if(process.env.PLAY_SHOTS)await p.screenshot({path:process.env.PLAY_SHOTS+'/'+name+'.png',fullPage:true})
    }
    await p.goto(server.url+'/?page=subjects')
    await button('Class 11').click()
    await p.getByText('Talk to the tutor').click()
    await p.locator('.live-page').waitFor()
    await button('Next example').click()
    for(const width of [320,390,1280]){
      await p.setViewportSize({width,height:820})
      await shot('sample'+width)
    }
    await p.evaluate(()=>{
      const emit=WebSocket.prototype.emit
      WebSocket.prototype.emit=function(type,data){
        return emit.call(this,type,type==='ready'?'recording':data)
      }
    })
    await button('Start microphone').click()
    await p.locator('[data-phase=listen]').waitFor()
    await p.evaluate(()=>{
      const ws=window.ws=sockets.at(-1)
      if(!ws.url.includes('playground=1')||!ws.url.includes('level=11')||ws.url.includes('filterBoard'))throw Error(ws.url)
      window.events=[]
      ws.send=data=>{
        if(typeof data!=='string'){ws.emit('input.forwarded');return}
        if(data.startsWith('{'))events.push(JSON.parse(data))
        if(data==='cancel'){ws.turn++;ws.emit('stopped')}
      }
      ws.turn++
      ws.emit('question','How do clouds form?')
      ws.emit('playground.cue',{kind:'title',labels:['Cloud formation'],ids:['1:0:0'],offset:0,index:0,atSample:0})
      ws.emit('playground.cue',{kind:'flow',labels:['Rising air','Cooling','Condensation'],ids:['1:1:0','1:1:1','1:1:2'],offset:300,index:1,atSample:9600})
      ws.emit('playground.cue',{kind:'note',labels:['Late cue'],ids:['1:2:0'],offset:1,index:2,atSample:180000})
      ws.emit('speech.segment',0)
      ws.emit('text','As moist air rises, it cools.')
      ws.emit('audio',btoa('AB'.repeat(9600)))
      ws.emit('speech.segment',9600)
      ws.emit('text',' Water vapour condenses into tiny droplets.')
    })
    // A single 400 ms packet must start playback without waiting for a second.
    await p.waitForFunction(()=>events.some(e=>e.action==='reveal'))
    const early=await p.evaluate(()=>{
      const result={duration:events.find(e=>e.action==='start')?.duration,
        future:document.querySelector('.spoken')?.textContent.includes('Water vapour'),
        revealed:events.filter(e=>e.action==='reveal').length}
      ws.emit('audio',btoa('AB'.repeat(200000)))
      return result
    })
    assert.deepEqual(early,{duration:400,future:false,revealed:1})
    await button('Condensation').waitFor()
    await p.locator('[data-bv-kind=flow]').first().waitFor()
    // Live audio-cursor highlight marks the latest revealed card as speaking.
    assert.equal(await p.locator('.bv-root[data-speaking=true]').count(),1)
    assert.equal(await button('Late cue').count(),0)
    await button('Pause').click()
    await button('Resume').waitFor()
    await shot('live1280')
    await p.setViewportSize({width:390,height:840})
    await shot('live390')
    await button('Resume').click()
    await button('Condensation').click()
    await p.locator('[data-phase=listen]').waitFor()
    assert.equal(await button('Condensation').getAttribute('aria-pressed'),'true')
    assert.deepEqual(await p.evaluate(()=>events.filter(e=>e.type==='playground.review'&&e.action!=='gap').map(e=>e.action)),
      ['start','reveal','reveal','pause','resume','point','interrupt'])
    assert.equal(await p.evaluate(()=>events.find(e=>e.action==='point').id),'1:1:2')
    await p.evaluate(()=>ws.onmessage({data:JSON.stringify({type:'playground.cue',turn:1,data:{}})}))
    await p.locator('.start-call').focus()
    await p.keyboard.down('Space')
    await p.evaluate(()=>speak(Float32Array.from({length:12800},(_,i)=>.014*Math.sin(i/6)),16000,.8))
    await p.locator('[data-input=forwarded]').waitFor()
    await p.keyboard.up('Space')
    assert.equal(await p.evaluate(()=>events.find(e=>e.type==='playground.start').focus),'1:1:2')
    await p.evaluate(()=>{
      ws.turn++
      ws.emit('question','Yeh kya hai?')
      ws.emit('speech.segment',0)
      ws.emit('text','Water vapour becomes liquid droplets.')
    })
    // Heard cards from Turn 1 stay visible while Turn 2 is thinking/streaming without a new cue yet.
    assert.equal(await button('Condensation').count(),1)
    await p.evaluate(()=>{
      ws.emit('audio',btoa('AB'.repeat(6000)))
      ws.emit('complete',true)
    })
    await p.waitForFunction(()=>events.some(e=>e.type==='playback.done'&&e.turn===ws.turn))
    assert.equal(await p.locator('.bv-root').count(),0)
    // One answer click sends playground.check with exact option ID.
    await p.evaluate(()=>{
      ws.turn++
      ws.emit('question','Quiz me')
      ws.emit('playground.cue',{kind:'quiz',labels:['What forms a cloud?','Droplets','Smoke'],ids:['3:0:0','3:0:1','3:0:2'],offset:0,index:0,atSample:0})
      ws.emit('speech.segment',0)
      ws.emit('text','Think carefully.')
      ws.emit('audio',btoa('AB'.repeat(6000)))
      ws.emit('complete',true)
    })
    await p.waitForFunction(()=>events.some(e=>e.type==='playback.done'&&e.turn===ws.turn))
    // Normal speech must not inherit a pending quiz. The answer mode is one-shot.
    for(const answer of [false,true]){
      if(answer)await button('Answer by voice').click()
      await p.locator('.start-call').focus()
      await p.keyboard.down('Space')
      await p.evaluate(()=>speak(Float32Array.from({length:12800},(_,i)=>.014*Math.sin(i/6)),16000,.8))
      await p.locator('[data-input=forwarded]').waitFor()
      await p.keyboard.up('Space')
      assert.equal(await p.evaluate(()=>events.filter(e=>e.type==='playground.start').at(-1).focus),answer?'3:0:0':null)
      await p.evaluate(()=>ws.emit('input.empty'))
      await p.locator('[data-input=idle]').waitFor()
    }
    await button('Smoke').evaluate(el=>{el.click();el.click()})
    assert.equal(await button('Check with tutor').count(),0)
    assert.equal(await p.evaluate(()=>events.filter(e=>e.type==='playground.check').length),1)
    assert.equal(await p.evaluate(()=>events.find(e=>e.type==='playground.check').focus),'3:0:2')
    // A cue-less wrong-answer hint must keep the QuizVisual on screen so the learner can retry!
    await p.evaluate(()=>{
      ws.turn++
      ws.emit('question','Smoke')
      ws.emit('speech.segment',0)
      ws.emit('text','Smoke is solid particles, not water vapour. Try the other option.')
      ws.emit('audio',btoa('AB'.repeat(6000)))
      ws.emit('complete',true)
    })
    await p.waitForFunction(()=>events.some(e=>e.type==='playback.done'&&e.turn===ws.turn))
    assert.equal(await p.locator('[data-bv-kind=quiz]').count(),1)
    await button('Droplets').click()
    assert.equal(await p.evaluate(()=>events.filter(e=>e.type==='playground.check').length),2)
    assert.equal(await p.evaluate(()=>events.filter(e=>e.type==='playground.check').at(-1).focus),'3:0:1')
    await p.evaluate(()=>{
      ws.turn++
      ws.emit('question','Droplets')
      ws.emit('speech.segment',0)
      ws.emit('text','Correct.')
      ws.emit('audio',btoa('AB'.repeat(6000)))
      ws.emit('complete',true)
    })
    await p.waitForFunction(()=>events.some(e=>e.type==='playback.done'&&e.turn===ws.turn))
    const typed=p.getByRole('textbox',{name:'Your answer'})
    await typed.fill('Water droplets')
    await typed.press('Enter')
    assert.deepEqual(await p.evaluate(()=>events.find(e=>e.type==='playground.answer')),
      {type:'playground.answer',focus:'3:0:0',answer:'Water droplets'})
    await p.evaluate(()=>ws.emit('input.retry','Try again'))
    // Live language toggle stays active while connected and preserves the board.
    await button('English').click()
    assert.equal(await button('English').getAttribute('aria-pressed'),'true')
    assert.deepEqual(await p.evaluate(()=>events.find(e=>e.type==='playground.lang')),{type:'playground.lang',lang:'en'})
    assert.equal(await p.locator('[data-bv-kind=quiz]').count(),1)
    // Capture worklet resampler: simulate a 48 kHz sine wave -> 640-sample / 40 ms frames at 16 kHz.
    const resampled=await p.evaluate(async ()=>{
      const code=await (await fetch('/capture.js?v=3')).text()
      const posted=[]
      let Ctor
      const fn=new Function('AudioWorkletProcessor','registerProcessor','sampleRate','currentTime',code)
      fn(class{constructor(){this.port={postMessage:(m)=>posted.push(m)}}},(_n,c)=>{Ctor=c},48000,0)
      const proc=new Ctor()
      // 3840 samples at 48 kHz = 80 ms = 1280 samples at 16 kHz = exactly 2 frames of 640 samples.
      const chunk=Float32Array.from({length:3840},(_,i)=>0.5*Math.sin(2*Math.PI*440*i/48000))
      proc.process([[chunk]])
      return {count:posted.length,lengths:posted.map(m=>new Int16Array(m.frame).length),rms:posted.map(m=>m.rms)}
    })
    assert.equal(resampled.count,2)
    assert.deepEqual(resampled.lengths,[640,640])
    assert.ok(resampled.rms[0]>0.3&&resampled.rms[1]>0.3)
    // A packet gap must not advance the board. A short tail flushes at completion.
    await p.evaluate(()=>{
      ws.turn++
      ws.emit('question','One more example?')
      ws.emit('speech.segment',0)
      ws.emit('text','First.')
      ws.emit('audio',btoa('AB'.repeat(30000)))
      ws.emit('playground.cue',{kind:'math',labels:['x^2'],ids:['4:0:0'],offset:0,index:0,atSample:30000})
      ws.emit('speech.segment',30000)
      ws.emit('text',' Second.')
    })
    await p.waitForTimeout(1500)
    assert.equal(await p.locator('[data-bv-kind=math]').count(),0)
    await p.evaluate(()=>ws.emit('audio',btoa('AB'.repeat(2400))))
    await p.waitForTimeout(100)
    assert.equal(await p.locator('[data-bv-kind=math]').count(),0)
    await p.evaluate(()=>ws.emit('complete',true))
    await p.locator('[data-bv-kind=math]').waitFor()
    await p.waitForFunction(()=>events.some(e=>e.type==='playback.done'&&e.turn===ws.turn))
    assert.ok(await p.evaluate(()=>events.some(e=>e.action==='gap'&&e.duration>100)))
    // Two cues arrive ahead of the sound. Pause and interrupt during the first.
    await p.evaluate(()=>{
      ws.turn++
      ws.emit('question','How does a plant get energy?')
      ws.emit('speech.segment',0)
      ws.emit('playground.cue',{kind:'sketch',symbols:['sun','leaf'],labels:['Light reaches leaves'],ids:['5:0:0'],offset:0,index:0,atSample:0})
      ws.emit('playground.cue',{kind:'step',labels:['Future ink'],ids:['5:1:0'],offset:36,index:1,atSample:72000})
      ws.emit('audio',btoa('AB'.repeat(96000)))
    })
    const ink=p.locator('.board-ink:has(.ink-art)')
    await ink.waitFor()
    const progress=()=>ink.evaluate(el=>Number(el.style.getPropertyValue('--ink')))
    await p.waitForFunction(()=>Number(document.querySelector('.board-ink')?.style.getPropertyValue('--ink'))>0.04)
    await button('Pause').click()
    await button('Resume').waitFor()
    const frozen=await progress()
    assert(frozen>0 && frozen<1)
    assert.equal(await ink.locator('.ink-art path').count(),3)
    await p.waitForTimeout(180)
    assert.equal(await progress(),frozen)
    await button('Resume').click()
    await p.waitForFunction(v=>Number(document.querySelector('.board-ink').style.getPropertyValue('--ink'))>v,frozen)
    await button('Light reaches leaves').click()
    const stopped=await progress()
    await p.waitForTimeout(220)
    assert.equal(await progress(),stopped)
    assert.equal(await button('Future ink').count(),0)
    await p.evaluate(()=>{
      ws.turn++
      ws.emit('question','How do we draw a parabola?')
      ws.emit('speech.segment',0)
      ws.emit('text','Trace the graph.')
      ws.emit('playground.cue',{kind:'plot',labels:['y = x^2','Vertex'],ids:['6:0:0','6:0:1'],
        plot:{expr:'x^2',xMin:-3,xMax:3,marks:[{x:0,y:0}]},index:0,offset:0,atSample:0})
      ws.emit('audio',btoa('AB'.repeat(144000)))
      ws.emit('complete',true)
    })
    const pen=p.locator('.bv-plot-pen')
    await pen.waitFor()
    await button('Pause').click()
    const pos=await pen.getAttribute('transform')
    assert.match(await p.locator('.bv-plot-curve').evaluate(e=>getComputedStyle(e).clipPath),/inset/)
    assert.equal(await p.locator('.bv-plot-mark').isVisible(),false)
    await p.waitForTimeout(160)
    assert.equal(await pen.getAttribute('transform'),pos)
    await button('Resume').click()
    await p.locator('.bv-plot-mark').waitFor()
    assert.notEqual(await pen.getAttribute('transform'),pos)
    assert.equal(await pen.isVisible(),false)
    assert.deepEqual(errors,[])
    console.log('Dynamic board, interruption, focus, caption fallback and drain passed.')
  }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
