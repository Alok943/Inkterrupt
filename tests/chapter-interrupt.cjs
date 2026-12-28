// Cached audio, genuine SVG and synthetic microphone/socket. No provider calls.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {installFakes}=require('./offline-lesson.cjs')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
  try{
    const p=await browser.newPage({viewport:{width:390,height:840}})
    p.setDefaultTimeout(8000)
    await p.addInitScript(installFakes,{voice:'reply'})
    await p.addInitScript(()=>{
      const AudioElement=window.Audio
      window.Audio=class extends AudioElement{constructor(src){super(src);window.clip=this}}
    })
    await p.route('**/api/health',r=>r.fulfill({json:{keyPresent:true}}))
    await p.route('**/api/voices',r=>r.fulfill({json:['mohit']}))
    const button=name=>p.getByRole('button',{name,exact:true})
    await p.goto((process.env.PILOT_URL||'http://127.0.0.1:8767/')+'?topic=playground&class=10&lang=en&pilot=M10-POL-01&chapter=polynomials')
    await p.getByLabel('Chapter topic').selectOption('2')
    await button('Next step').click()
    await button('Start microphone').click()
    await button('Hold to talk').waitFor()
    await p.evaluate(()=>{
      const ws=sockets.at(-1)
      ws.send=frame=>{
        if(typeof frame!=='string'||!frame.startsWith('{'))return
        const data=JSON.parse(frame)
        if(data.type==='playground.lang')ws.emit('language',data.lang)
        if(data.type==='playground.ask'||data.type==='playground.start')window.request=data
      }
    })
    await button('Play narration').click()
    await p.waitForFunction(()=>Number(document.querySelector('[data-line-progress]')?.dataset.lineProgress)>.1)
    const state=()=>p.evaluate(()=>({
      board:+document.querySelector('.chapter-board-stage [data-progress]').dataset.progress,
      line:+document.querySelector('[data-line-progress]').dataset.lineProgress,
      audio:clip.currentTime/clip.duration, paused:clip.paused,src:clip.src
    }))
    await p.keyboard.down('Space')
    const stop=await state()
    await p.keyboard.up('Space')
    assert(stop.paused&&stop.line>0&&stop.line<1)
    assert(Math.abs(stop.board-stop.audio)<.05)
    await p.waitForTimeout(250)
    assert.deepEqual(await state(),stop)
    let last=stop
    for(const lang of ['हिन्दी','Hinglish','English']){
      await button(lang).click()
      await p.waitForFunction(src=>clip.src!==src&&clip.duration&&!clip.seeking,last.src)
      last=await state()
      assert(last.paused&&last.line===stop.line&&Math.abs(last.audio-stop.board)<.003)
    }
    await button('Resume narration').click()
    await p.waitForFunction(v=>Number(document.querySelector('[data-line-progress]').dataset.lineProgress)>v+.04,stop.line)
    await p.locator('[data-target=line]').press('Enter')
    const selected=await state()
    assert(selected.paused&&selected.line>stop.line&&selected.line<1)
    await button('Explain this step').click()
    await p.waitForFunction(()=>window.request?.type==='playground.ask')
    assert.deepEqual(await p.evaluate(()=>[request.lesson.topic,request.lesson.lines,request.lesson.target]),[2,2,'line'])
    assert.deepEqual(await state(),selected)
    console.log('Graph interruption passed',stop.line,selected.line,'normalized drift',Math.abs(stop.audio-stop.board))
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
