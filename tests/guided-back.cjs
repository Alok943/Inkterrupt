// Offline. Build apps/web, then run: node tests/guided-back.cjs
// Checks a real back-forward cache restore. No provider, backend or microphone.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {serveLesson,installFakes}=require('./offline-lesson.cjs')
const clip=3, ask='Ask Mohit · Use mic'

async function main(){
  const lesson=await serveLesson(clip)
  let browser
  try{
    browser=await chromium.launch({channel:'chrome',args:['--mute-audio'],ignoreDefaultArgs:['--disable-back-forward-cache']})
    async function open(){
      const page=await (await browser.newContext()).newPage()
      page.errors=[]
      page.on('pageerror',e=>page.errors.push(e.message))
      page.setDefaultTimeout(12000)
      await page.addInitScript(installFakes,{voice:'reply'})
      await page.goto(lesson.url+'/?lesson=guided')
      await page.evaluate(()=>addEventListener('pageshow',e=>{window.restored=e.persisted}))
      return page
    }
    const click=(page,name)=>page.getByRole('button',{name,exact:true}).click()
    const count=(page,name)=>page.getByRole('button',{name,exact:true}).count()
    const read=page=>page.evaluate(()=>({
      time:parseFloat(document.querySelector('.motion-readings b').textContent),
      metres:parseFloat(document.querySelectorAll('.motion-readings b')[1].textContent),
      dot:Number(document.querySelector('.trace > circle').getAttribute('cx')),
      clip:getTrack()?.src.split('/').pop(), at:getTrack()?.currentTime, paused:getTrack()?.paused
    }))
    async function ride(page,seconds){
      await click(page,'Start lesson')
      if(seconds>20){
        await click(page,'Falls')
        await page.waitForFunction(()=>getTrack().src.endsWith('test.wav'))
      }
      await page.waitForFunction(s=>parseFloat(document.querySelector('.motion-readings b').textContent)>=s,seconds,{polling:'raf'})
    }
    async function leaveAndReturn(page){
      await page.getByRole('link',{name:'Silent practice'}).click()
      await page.getByRole('button',{name:'Start ride'}).waitFor()
      await page.evaluate(()=>{history.back()})
      // Locators can wait forever for a load event that a cached page never fires.
      let restored
      for(let i=0;i<50&&restored===undefined;i++){
        await new Promise(done=>setTimeout(done,100))
        restored=await page.evaluate(()=>location.search==='?lesson=guided'?window.restored??false:undefined).catch(()=>undefined)
      }
      assert.equal(restored,true,'Chrome did not restore the page from its cache')
      await page.getByRole('button',{name:'Resume',exact:true}).waitFor()
    }
    function aligned(state,seconds){
      const start=seconds>20?20:0
      assert.equal(state.clip,seconds>20?'test.wav':'ride.wav')
      assert.ok(Math.abs(state.time-(start+20*state.at/clip))<0.5,JSON.stringify(state))
      assert.ok(Math.abs(state.metres-Math.min(60,state.time*3))<0.2,JSON.stringify(state))
      assert.ok(Math.abs(state.dot-(58+state.time*12.7))<1,JSON.stringify(state))
    }
    async function finishes(page,seconds){
      await click(page,'Resume')
      if(seconds<20){
        await page.getByText('Your turn',{exact:true}).waitFor()
        assert.equal((await read(page)).time,20)
        for(const name of ['Rises','Stays flat','Falls']) assert.equal(await count(page,name),1)
        assert.equal(await count(page,'3 m/s'),0)
      }else{
        await page.getByRole('button',{name:'3 m/s'}).waitFor()
        assert.equal((await read(page)).time,40)
        assert.equal(await count(page,'Rises'),0)
        assert.match(await page.locator('.compare-summary').innerText(),/Sketch:\s*Falls/)
      }
    }
    async function restore(seconds,mic){
      const page=await open()
      await ride(page,seconds)
      if(mic==='pending') await page.evaluate(()=>{holdPermission=true})
      if(mic) await click(page,ask)
      if(mic==='live') await page.locator('[data-phase=listen]').waitFor()
      if(mic==='pending') await page.waitForFunction(()=>window.allowMic)
      const before=await read(page)
      await leaveAndReturn(page)
      const after=await read(page)
      assert.ok(after.paused)
      assert.ok(after.time>=before.time&&after.time<before.time+3)
      if(mic) assert.ok(Math.abs(after.at-before.at)<0.001)
      aligned(after,seconds)
      await page.waitForTimeout(150)
      assert.deepEqual(await read(page),after)
      assert.match(await page.locator('.guide p[role=status]').innerText(),/Mic off/)
      if(mic==='pending'){
        await page.evaluate(()=>allowMic())
        await page.waitForFunction(()=>window.mic?.readyState==='ended')
        assert.equal(await page.evaluate(()=>sockets.length),0)
      }
      if(mic==='live') assert.deepEqual(await page.evaluate(()=>[mic.readyState,...sockets.map(s=>s.readyState)]),['ended',3])
      await finishes(page,seconds)
      assert.deepEqual(page.errors,[])
      console.log('restored at',seconds,'s · mic',mic||'unused')
      await page.context().close()
    }
    async function reload(){
      const page=await open()
      await ride(page,12)
      await page.reload()
      await page.getByRole('button',{name:'Start lesson'}).waitFor()
      assert.equal(await page.evaluate(()=>performance.getEntriesByType('navigation')[0].type),'reload')
      assert.equal(await page.evaluate(()=>window.restored),undefined)
      assert.equal((await read(page)).time,0)
      await click(page,'Start lesson')
      await page.waitForFunction(()=>getTrack()?.currentTime>0.5)
      aligned(await read(page),12)
      assert.deepEqual(page.errors,[])
      console.log('fresh reload starts over')
      await page.context().close()
    }
    for(const seconds of [12,30]) for(const mic of ['','live','pending']) await restore(seconds,mic)
    await reload()
    console.log('Guided back navigation passed')
  }finally{await browser?.close();lesson.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
