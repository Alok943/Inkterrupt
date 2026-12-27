const {chromium}=require('playwright')
const {serveLesson,installFakes}=require('./offline-lesson.cjs')
const assert=require('node:assert/strict')

async function run(){
  const s=await serveLesson()
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
  try{
    const p=await browser.newPage()
    p.setDefaultTimeout(8000)
    const errors=[]
    p.on('pageerror',error=>errors.push(error.message))
    await p.addInitScript(installFakes,{voice:'reply'})
    await p.route('**/api/health',r=>r.fulfill({json:{keyPresent:true}}))
    await p.route('**/api/voices',r=>r.fulfill({json:['mohit']}))
    const button=name=>p.getByRole('button',{name,exact:true})
    const screenshot=async name=>{
      await p.evaluate(()=>document.fonts.ready)
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      if(process.env.POINT_SHOTS)await p.screenshot({path:process.env.POINT_SHOTS+'/'+name+'.png',fullPage:true})
    }
    for(const width of [320,390,768,1280,1440]){
      await p.setViewportSize({width,height:width<390?650:840})
      await p.goto(s.url+'/?topic=board')
      await button('Start microphone').waitFor()
      await p.waitForFunction(()=>!document.querySelector('.start-call').disabled)
      assert.equal(await p.evaluate(()=>window.mic),undefined)
      assert.equal(await button('Sand grain').getAttribute('aria-pressed'),'true')
      await p.locator('.filter-art').evaluate(e=>Promise.all(e.getAnimations({subtree:true}).map(a=>a.finished)))
      await screenshot('home'+width)
      await button('Start microphone').click()
      await p.locator('[data-phase=listen]').waitFor()
      const params=new URL(await p.evaluate(()=>sockets.at(-1).url),s.url).searchParams
      assert.equal(params.get('filterFocus'),'sand')
      assert.equal(params.get('filterBoard'),'1')
      assert.equal(params.has('filterGuess'),false)
      await p.evaluate(()=>{
        const ws=sockets.at(-1)
        const send=ws.send.bind(ws)
        window.selections=[]
        ws.send=frame=>{
          if(typeof frame==='string'&&frame.startsWith('{')){
            const msg=JSON.parse(frame)
            if(msg.type==='filter.select'){
              selections.push(msg.id)
              ws.turn++
              ws.emit('stopped')
              return
            }
          }
          send(frame)
        }
        window.stopped=0
        const stop=AudioBufferSourceNode.prototype.stop
        AudioBufferSourceNode.prototype.stop=function(...args){stopped++;return stop.apply(this,args)}
        ws.turn++
        ws.emit('question','Yeh kya hai?')
        ws.emit('text','Sand reply')
        for(let i=0;i<8;i++)ws.emit('audio',btoa('AB'.repeat(24000)))
      })
      await p.locator('[data-phase=speaking]').waitFor()
      await screenshot('speaking'+width)
      await p.locator('[data-target=dots]').click()
      await p.locator('[data-phase=listen]').waitFor()
      assert.equal(await button('Dissolved salt').getAttribute('aria-pressed'),'true')
      assert.equal(await p.evaluate(()=>stopped),8)
      assert.equal(await p.evaluate(()=>mic.readyState),'live')
      assert.deepEqual(await p.evaluate(()=>selections),['salt'])
      await p.evaluate(()=>{
        const ws=sockets.at(-1)
        ws.turn++
        ws.emit('question','Yeh kya hai?')
        ws.emit('text','Salt reply')
        ws.turn-=2
        ws.emit('text','Late sand reply')
        ws.emit('audio',btoa('AB'.repeat(24000)))
        ws.turn+=2
      })
      await p.getByText('Salt reply',{exact:false}).waitFor()
      assert.doesNotMatch(await p.locator('.spoken').innerText(),/sand/i)
      assert.equal(await p.locator('[data-phase]').getAttribute('data-phase'),'thinking')
      await button('Paper fibres').press('Enter')
      assert.deepEqual(await p.evaluate(()=>selections),['salt','paper'])
      await button('End session').click()
      assert.equal(await p.evaluate(()=>mic.readyState),'ended')
      console.log(width,'point, interrupt, stale audio and text, keyboard and mic cleanup passed')
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close();s.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
