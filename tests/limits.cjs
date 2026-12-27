// Public quota, judge unlock and own-key flows in the built app. No backend and no provider calls.
const {chromium}=require('playwright')
const {serveLesson,installFakes}=require('./offline-lesson.cjs')
const assert=require('node:assert/strict')

async function run(){
  const server=await serveLesson()
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-gpu']})
  // One fake server state per page, answering the two endpoints the real server adds.
  async function open(path,state){
    const context=await browser.newContext({viewport:{width:1280,height:840}})
    const p=await context.newPage()
    p.setDefaultTimeout(8000)
    p.problems=[]
    p.on('pageerror',e=>p.problems.push(e.message))
    await p.addInitScript(installFakes,{voice:'reply'})
    await p.route('**/api/voices',r=>r.fulfill({json:['mohit']}))
    await p.route('**/api/health',r=>r.fulfill({json:{keyPresent:true,tier:'public',remainingTurns:4,maxTurns:4,publicPoolOpen:true,byokAllowed:true,...state}}))
    await p.route('**/api/unlock',r=>{
      p.token=r.request().postDataJSON().token
      const ok=p.token==='good'
      if(ok)Object.assign(state,{tier:'vip',remainingTurns:null,maxTurns:null})
      return r.fulfill({status:ok?200:403,json:{unlocked:ok}})
    })
    await p.goto(server.url+path)
    p.button=name=>p.getByRole('button',{name,exact:true})
    p.shot=async name=>{
      await p.evaluate(()=>document.fonts.ready)
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+name)
      if(process.env.LIMIT_SHOTS)await p.screenshot({path:process.env.LIMIT_SHOTS+'/'+name+'.png',fullPage:true})
    }
    p.live=async()=>{
      await p.waitForFunction(()=>document.querySelector('.start-call')?.disabled===false)
      await p.button('Start microphone').click()
      await p.locator('[data-phase=listen]').waitFor()
      await p.evaluate(()=>{
        const ws=window.ws=sockets.at(-1)
        window.sent=[]
        ws.send=data=>{
          if(typeof data!=='string'){if(!sent.includes('frame')){sent.push('frame');ws.emit('input.forwarded')}return}
          sent.push(data)
          if(data==='cancel'){ws.turn++;ws.emit('stopped')}
        }
        window.flat=message=>ws.onmessage({data:JSON.stringify(message)})
      })
    }
    return p
  }
  const flows={
    async lastTurn(){
      const p=await open('/?topic=playground',{remainingTurns:1})
      await p.getByText('1 free voice question left').waitFor()
      await p.shot('badge')
      await p.live()
      await p.evaluate(()=>{
        ws.turn++
        ws.emit('question','Why?')
        flat({type:'quota',remainingTurns:0,publicPoolOpen:true})
        ws.emit('text','Because of gravity.')
        ws.emit('audio',btoa('AB'.repeat(36000)))
        ws.emit('complete',true)
      })
      await p.locator('[data-phase=speaking]').waitFor()
      // The last answer keeps playing, and another hold cannot cut it off.
      assert.equal(await p.locator('.limit-card').count(),0)
      await p.keyboard.down('Space');await p.keyboard.up('Space')
      assert.equal(await p.evaluate(()=>sent.includes('cancel')),false)
      await p.locator('[data-limit=turns]').waitFor()
      const order=await p.evaluate(()=>sent.filter(x=>x.startsWith('{')).map(x=>JSON.parse(x).type))
      assert.deepEqual(order.slice(-2),['playback.done','session.end'])
      assert.equal(await p.evaluate(()=>mic.readyState),'ended')
      for(const name of ['Draw her ride','Solar eclipses','Separating mixtures'])await p.getByRole('link',{name}).waitFor()
      for(const width of [1280,768,390,320]){
        await p.setViewportSize({width,height:840})
        await p.shot('turns'+width)
      }
      // A wrong code explains itself. The right one restores voice at once.
      await p.getByText('Have a hackathon judge code?').click()
      await p.getByLabel('Judge code').fill('bad')
      await p.button('Unlock voice').click()
      await p.getByText(/code was not accepted/).waitFor()
      await p.shot('badcode')
      await p.getByLabel('Judge code').fill('good')
      await p.button('Unlock voice').click()
      await p.button('Start microphone').waitFor()
      assert.equal(await p.locator('.turns-left').count(),0)
      return p
    },
    async ownKey(){
      const p=await open('/?topic=playground',{publicPoolOpen:false})
      await p.locator('[data-limit=pool]').waitFor()
      await p.getByText('Use your own Sarvam API key').click()
      await p.getByLabel('API key').fill('two words')
      await p.button('Use this key').click()
      await p.getByText(/key could not be used/).waitFor()
      await p.getByLabel('API key').fill('visitor-secret')
      await p.shot('key')
      await p.button('Use this key').click()
      await p.getByText('Using your Sarvam key').waitFor()
      await p.evaluate(()=>{
        const ready=setInterval(()=>{const s=sockets.at(-1);if(s.url.includes('byok')&&s.onopen){
          clearInterval(ready);const send=s.send;s.send=x=>{window.first??=x;send.call(s,x)};s.onopen()}},1)
      })
      await p.button('Start microphone').click()
      await p.locator('[data-phase=listen]').waitFor()
      assert.deepEqual(await p.evaluate(()=>JSON.parse(first)),{type:'auth','x-sarvam-key':'visitor-secret'})
      assert.equal(await p.evaluate(()=>sockets.some(s=>s.url.includes('visitor-secret'))),false)
      assert.equal(await p.evaluate(()=>JSON.stringify(localStorage).includes('visitor-secret')),false)
      await p.button('End session').click()
      await p.button('Remove').click()
      await p.locator('[data-limit=pool]').waitFor()
      return p
    },
    async judgeLink(){
      const p=await open('/?topic=playground&judge=good&class=11',{publicPoolOpen:false})
      await p.button('Start microphone').waitFor()
      assert.equal(p.token,'good')
      assert.equal(new URL(p.url()).search,'?topic=playground&class=11')
      assert.equal(await p.locator('.turns-left,.limit-card').count(),0)
      await p.goto(server.url+'/#judge=good')
      await p.waitForFunction(()=>!location.href.includes('judge'))
      return p
    },
    async badJudgeLink(){
      const p=await open('/?topic=playground&judge=bad',{})
      await p.getByText(/judge link was not accepted/).waitFor()
      await p.getByText('4 free voice questions left').waitFor()
      return p
    },
    async cappedAndBusy(){
      const p=await open('/?topic=playground',{})
      await p.live()
      await p.keyboard.down('Space')
      await p.evaluate(()=>speak(Float32Array.from({length:12800},(_,i)=>.014*Math.sin(i/6)),16000,.8))
      await p.locator('[data-input=forwarded]').waitFor()
      await p.evaluate(()=>ws.emit('input.capped'))
      await p.getByText(/15 second limit/).waitFor()
      assert.equal(await p.evaluate(()=>mic.enabled),false)
      await p.keyboard.up('Space')
      assert.equal(await p.evaluate(()=>sent.includes('speech_end')),false)
      await p.evaluate(()=>flat({type:'limit',code:'busy',reason:'All demo lines busy. Retry in 30 seconds.'}))
      await p.getByText(/All demo lines busy/).waitFor()
      await p.button('Check connection').waitFor()
      return p
    },
    async handsFreePages(){
      const p=await open('/?topic=open',{})
      await p.locator('[data-limit=mode]').waitFor()
      assert.equal(await p.button('Start microphone').count(),0)
      await p.shot('mode')
      await p.goto(server.url+'/?topic=motion')
      await p.locator('[data-limit=mode]').waitFor()
      assert(await p.button('Start microphone').isDisabled())
      await p.shot('motion')
      return p
    }
  }
  try{
    // Separate browser contexts, so the flows can run together.
    await Promise.all(Object.entries(flows).map(async([name,flow])=>{
      let p
      try{p=await flow()}catch(e){e.message=name+': '+e.message;throw e}
      assert.deepEqual(p.problems,[],name)
      console.log(name,'passed')
    }))
  }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
