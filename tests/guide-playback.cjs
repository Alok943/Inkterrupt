const {chromium}=require('playwright')
const {serveLesson,installFakes}=require('./offline-lesson.cjs')
const assert=require('node:assert/strict')

async function run(){
  const server=await serveLesson()
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
  try{
    const p=await browser.newPage()
    const errors=[]
    p.setDefaultTimeout(15000)
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(installFakes,{voice:'reply'})
    await p.route('**/api/health',r=>r.fulfill({json:{keyPresent:true}}))
    await p.route('**/api/voices',r=>r.fulfill({json:['mohit']}))
    const button=name=>p.getByRole('button',{name,exact:true})
    const showing=name=>p.locator('[data-showing='+name+']').waitFor()
    const state=()=>p.evaluate(()=>[output.currentTime,document.querySelector('.salt-ion').getAnimations()[0]?.currentTime])
    for(const width of [390,1280]){
      await p.setViewportSize({width,height:840})
      await p.goto(server.url+'/?topic=board')
      await button('Start microphone').click()
      await p.locator('[data-phase=listen]').waitFor()
      await p.evaluate(()=>{
        const ws=window.ws=sockets.at(-1)
        const send=ws.send.bind(ws)
        ws.send=f=>{
          if(typeof f==='string'&&f.includes('filter.select')){
            ws.turn++
            ws.emit('stopped')
          }else send(f)
        }
        const start=AudioBufferSourceNode.prototype.start
        AudioBufferSourceNode.prototype.start=function(...args){
          window.output=this.context
          return start.apply(this,args)
        }
        window.reply=text=>{ws.turn++;ws.emit('question','What passes through?');ws.emit('text',text)}
        window.sound=seconds=>{for(let i=0;i<seconds;i++)ws.emit('audio',btoa('AB'.repeat(24000)))}
        reply('नमक पानी में घुल जाता है।')
        ws.emit('text','Sand stays behind.')
        ws.emit('audio',btoa('\0'.repeat(9600)))
      })
      assert.equal(await p.locator('[data-showing]').count(),0)
      await p.evaluate(()=>{sound(8);ws.emit('complete')})
      await showing('salt')
      assert.equal(await button('Dissolved salt').getAttribute('data-explaining'),'true')
      assert.equal(await button('Sand grain').getAttribute('aria-pressed'),'true')
      await button('Pause').click()
      await p.waitForFunction(()=>output.state==='suspended')
      await p.waitForFunction(()=>document.querySelector('.salt-ion').getAnimations()[0]?.playState==='paused')
      const before=await state()
      await p.waitForTimeout(250)
      assert.deepEqual(await state(),before)
      assert.equal(await p.evaluate(()=>ws.played),undefined)
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      if(process.env.POINT_SHOTS)await p.screenshot({path:process.env.POINT_SHOTS+'/guide'+width+'.png',fullPage:true})
      await button('Resume').click()
      await p.waitForFunction(t=>output.currentTime>t+.1,before[0])
      assert.ok((await state())[1]>before[1])
      await button('Pause').click()
      await button('Paper fibres').click()
      await p.locator('[data-phase=listen]').waitFor()
      await p.waitForFunction(()=>output.state==='running')
      assert.equal(await p.locator('[data-showing]').count(),0)
      await p.evaluate(()=>{reply('Ret yahin rukti hai.');sound(1);ws.emit('complete')})
      await showing('sand')
      await p.waitForFunction(()=>ws.played===ws.turn)
      assert.equal(await p.locator('[data-showing]').count(),0)
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.evaluate(()=>{reply('Filter paper has small gaps.');sound(5)})
      await showing('paper')
      assert.equal(await p.locator('.filter-art').evaluate(el=>el.getAnimations({subtree:true}).filter(a=>a.animationName).length),0)
      await p.evaluate(()=>{reply('Clouds can form.');sound(5)})
      await button('Pause').click()
      assert.equal(await p.locator('[data-showing]').count(),0)
      await button('Hold to talk').focus()
      await p.keyboard.down('Space')
      await p.waitForFunction(()=>mic.enabled && output.state==='running')
      assert.equal(await button('Resume').count(),0)
      await p.keyboard.up('Space')
      await p.waitForFunction(()=>!mic.enabled)
      await p.evaluate(()=>{reply('Namak passes through.');sound(5)})
      await showing('salt')
      await button('Pause').click()
      await button('End session').click()
      await p.waitForFunction(()=>output.state==='closed'&&mic.readyState==='ended')
      await p.emulateMedia({reducedMotion:'no-preference'})
      console.log(width,'playback, pause, resume, cancellation, drain and reduced motion passed')
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
