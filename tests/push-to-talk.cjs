const {chromium}=require('playwright')
const {serveLesson,installFakes}=require('./offline-lesson.cjs')
const assert=require('node:assert/strict')

async function run(){
  const server=await serveLesson()
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
  try{
    const p=await browser.newPage()
    p.setDefaultTimeout(6500)
    p.setDefaultNavigationTimeout(12000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(installFakes,{voice:'reply'})
    await p.route('**/api/health',r=>r.fulfill({json:{keyPresent:true}}))
    await p.route('**/api/voices',r=>r.fulfill({json:['mohit']}))
    const btn=name=>p.getByRole('button',{name,exact:true})
    const snap=async name=>{
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      if(process.env.POINT_SHOTS)await p.screenshot({path:process.env.POINT_SHOTS+'/'+name+'.png',fullPage:true})
    }
    const box=async()=>p.locator('.shared-board').boundingBox()
    const wait=selector=>p.locator(selector).waitFor()
    const tone=()=>p.evaluate(()=>speak(Float32Array.from({length:12800},(_,i)=>.014*Math.sin(i/6)),16000,.8))
    for(const width of [390,1280,320,768]){
      await p.setViewportSize({width,height:840})
      await p.goto(server.url+'/?topic=board')
      await btn('Start microphone').waitFor()
      await p.waitForFunction(()=>!document.querySelector('.start-call').disabled)
      await p.evaluate(()=>document.fonts.ready)
      await snap('idle'+width)
      const before=await box()
      await btn('Test sound').click()
      await p.waitForFunction(()=>document.querySelector('audio').currentTime>0)
      assert.equal(await p.evaluate(()=>window.mic),undefined)
      await btn('Start microphone').click()
      await wait('[data-phase=listen]')
      assert.equal(await p.evaluate(()=>mic.enabled),false)
      await p.evaluate(()=>{
        const ws=sockets.at(-1)
        if(!ws.url.includes('pushToTalk=1'))throw Error('No manual endpointing')
        window.events=[]
        ws.send=data=>{
          if(typeof data==='string'){
            events.push(data)
            if(data==='cancel'){ws.turn++;ws.emit('stopped')}
          }else{
            if(!events.includes('frame'))ws.emit('input.forwarded')
            events.push('frame')
          }
        }
      })
      await p.keyboard.down('Space')
      await tone()
      await wait('[data-input=forwarded]')
      await p.waitForFunction(()=>parseFloat(document.querySelector('.talk').style.getPropertyValue('--level'))>.3)
      await snap('held'+width)
      assert.deepEqual(await box(),before)
      await p.keyboard.down('Space')
      await p.keyboard.up('Space')
      await wait('[data-input=submitted]')
      assert.equal(await p.evaluate(()=>mic.enabled),false)
      assert.deepEqual(await p.evaluate(()=>events.filter(x=>x!=='frame')),['speech_start','speech_end'])
      await p.waitForFunction(()=>performance.now()>marks.speechEnd+180)
      assert.equal(await p.evaluate(()=>events.at(-1)),'speech_end')
      await p.evaluate(()=>{
        const ws=sockets.at(-1)
        ws.turn++
        ws.emit('question','Yeh kya hai?')
        ws.emit('text','This is a grain of sand.')
        ws.emit('audio',btoa('AB'.repeat(48000)))
      })
      await wait('[data-phase=speaking]')
      assert.equal(await p.locator('[data-ok=true]').count(),4)
      await snap('answer'+width)
      assert.deepEqual(await box(),before)
      const talk=btn('Hold to talk')
      await talk.hover()
      await p.mouse.down()
      await wait('[data-input=holding]')
      assert.equal(await p.evaluate(()=>events.at(-1)),'cancel')
      await p.mouse.move(2,1)
      await p.mouse.up()
      assert.equal(await p.evaluate(()=>mic.enabled),false)
      await p.evaluate(()=>new Promise(resolve=>setTimeout(resolve,1000)))
      await p.keyboard.down('Space')
      await wait('[data-input=holding]')
      await p.evaluate(()=>new Promise(resolve=>setTimeout(resolve,300)))
      await p.keyboard.up('Space')
      await p.getByText(/No mic signal/).waitFor()
      await p.keyboard.down('Space')
      await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
      assert.equal(await p.evaluate(()=>mic.enabled),false)
      await p.keyboard.up('Space')
      await btn('End session').click()
      assert.equal(await p.evaluate(()=>mic.readyState),'ended')
      console.log(width,'speaker sample, low input, held frames, key repeat, playback, pointer interruption, silence and blur passed')
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
