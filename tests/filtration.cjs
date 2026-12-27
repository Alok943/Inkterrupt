const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {serveLesson,installFakes}=require('./offline-lesson.cjs')
async function run(){
  const s=await serveLesson()
  const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
  try{
    const p=await b.newPage()
    p.setDefaultTimeout(20000)
    const errors=[]
    p.on('pageerror',err=>errors.push(err.message))
    await p.route('**/api/health',r=>r.fulfill({json:{keyPresent:true}}))
    await p.route('**/api/voices',r=>r.fulfill({json:['mohit']}))
    await p.addInitScript(installFakes,{voice:'reply'})
    const click=name=>p.getByRole('button',{name,exact:true}).click()
    const snap=async name=>{
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      if(process.env.CHEM_SHOTS)await p.screenshot({path:process.env.CHEM_SHOTS+'/'+name+'.png',fullPage:true})
    }
    for(const width of [360,1280]){
      await p.setViewportSize({width,height:800})
      await p.goto(s.url+'/?lesson=mixtures')
      await p.getByText('What stays on the filter?').waitFor()
      await snap('ask'+width)
      for(const name of ['Sand only','Salt only','Neither','Both']){
        await click(name)
        await p.getByText(/Only the sand stays/).waitFor()
        if(name!=='Both')await click('Try again')
      }
      await p.getByText('Ask about the experiment').waitFor()
      const sand=p.getByRole('button',{name:'Follow sand'})
      const salt=p.getByRole('button',{name:'Follow salt'})
      await click('Follow sand')
      await p.getByText(/wider than the gaps/).waitFor()
      assert.equal(await sand.getAttribute('aria-pressed'),'true')
      await click('Follow salt')
      await p.getByText(/blue dots represent/).waitFor()
      assert.equal(await sand.getAttribute('aria-pressed'),'false')
      await p.locator('.salt-ion').evaluateAll(items=>Promise.all(items.flatMap(x=>x.getAnimations().map(a=>a.finished))))
      await snap('result'+width)
      await click('Ask about the experiment')
      await p.locator('[data-phase=listen]').waitFor()
      const params=new URL(await p.evaluate(()=>sockets.at(-1).url),s.url).searchParams
      assert.equal(params.get('filterGuess'),'both')
      assert.equal(params.get('filterFocus'),'salt')
      assert.ok(await salt.isEnabled())
      await p.evaluate(()=>{
        const ws=sockets.at(-1), send=ws.send.bind(ws)
        window.selectedIds=[]
        ws.send=frame=>{
          if(typeof frame==='string' && frame.startsWith('{')){
            const msg=JSON.parse(frame)
            if(msg.type==='filter.select'){
              selectedIds.push(msg.id)
              ws.turn++
              ws.emit('stopped')
              return
            }
          }
          send(frame)
        }
        const stop=AudioBufferSourceNode.prototype.stop
        window.stops=0
        AudioBufferSourceNode.prototype.stop=function(...args){stops++;return stop.apply(this,args)}
        ws.turn++
        ws.emit('question','What is this?')
        ws.emit('text','Old answer')
        const audio=btoa('AB'.repeat(24000))
        for(let i=0;i<15;i++)ws.emit('audio',audio)
      })
      await p.locator('[data-phase=speaking]').waitFor()
      await p.locator('[data-target=sand]').click()
      await p.locator('[data-phase=listen]').waitFor()
      assert.ok(await p.evaluate(()=>stops>0))
      assert.equal(await sand.getAttribute('aria-pressed'),'true')
      await p.locator('[data-target=dots]').click()
      await p.getByRole('button',{name:'Paper fibres'}).press('Enter')
      await p.getByText(/Tiny spaces/).waitFor()
      assert.deepEqual(await p.evaluate(()=>selectedIds),['sand','salt','paper'])
      assert.equal(await p.evaluate(()=>mic.readyState),'live')
      await p.evaluate(()=>{
        const ws=sockets.at(-1)
        ws.turn++
        ws.emit('question','What is this?')
        ws.emit('text','Paper answer')
      })
      await p.getByText(/Paper answer/).waitFor()
      await p.locator('.salt-ion').evaluateAll(items=>Promise.all(items.flatMap(x=>x.getAnimations().map(a=>a.finished))))
      const end=await p.getByRole('button',{name:'End session'}).boundingBox()
      assert.ok(end.y+end.height<=800)
      await snap('point'+width)
      assert.equal(params.get('level'),'9')
      assert.equal(params.get('topic'),'open')
      assert.equal(await p.getByText('Try again').count(),0)
      await click('Interrupt')
      await click('End session')
      assert.equal(await p.evaluate(()=>mic.readyState),'ended')
      await click('Try again')
      await click('Sand only')
      await click('Ask about the experiment')
      await p.locator('[data-phase=listen]').waitFor()
      assert.ok(!new URL(await p.evaluate(()=>sockets.at(-1).url),s.url).searchParams.has('filterFocus'))
      assert.match(await p.evaluate(()=>sockets.at(-1).url),/filterGuess=sand/)
      await click('End session')
      console.log(width,'passed')
    }
    await p.route('**/api/health',r=>r.fulfill({json:{keyPresent:false}}))
    await p.emulateMedia({reducedMotion:'reduce'})
    await p.reload()
    await click('Neither')
    await click('Follow sand')
    assert.equal(await p.locator('.filter-art').evaluate(el=>el.getAnimations({subtree:true}).length),0)
    await p.getByText(/Voice tutor unavailable/).waitFor()
    await click('Try again')
    assert.deepEqual(errors,[])
    console.log('Offline retry passed')
  }finally{await b.close();s.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
