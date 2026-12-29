const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const base=process.env.PILOT_URL||'http://127.0.0.1:8767/'
const {installFakes}=require('./offline-lesson.cjs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-gpu']})
 try{
 const p=await b.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(5500)
 const btn=name=>p.getByRole('button',{name,exact:true})
 const shot=async name=>{if(process.env.PILOT_SHOTS)await p.screenshot({path:process.env.PILOT_SHOTS+'/'+name+'.png',fullPage:true})}
 await p.addInitScript(installFakes,{voice:'reply'})
 await p.route('**/api/health',r=>r.fulfill({json:{keyPresent:true}}))
 await p.route('**/api/voices',r=>r.fulfill({json:['mohit']}))
 for(const [subject,initial,choice,wrong,final,w] of [['Science','incident','60°','30°','35',1280],['Mathematics','curve','-2, 2','-4','3, -3',360]]){
  await p.setViewportSize({width:w,height:820})
  await p.goto(base+'?page=subjects')
  await p.locator('a.night-subject-card').filter({has:p.getByText(subject,{exact:true})}).first().click()
  if(subject==='Mathematics'){
    // The subject card opens the contents. The graph lessons and the 11 topics are two steps in.
    await p.getByRole('link',{name:/Chapter 2/}).click()
    await p.getByText(/Graph lessons/).click()
    await p.locator('a[href$="&lesson=1"]').click()
    await p.getByRole('link',{name:'All 11 topics'}).click()
    const menu=p.getByLabel('Chapter topic')
    await menu.waitFor()
    assert.equal(await menu.inputValue(),'0')
    await menu.selectOption('3')
  }
  await btn('Play lesson').waitFor()
  // Lessons open in Hinglish, like the tutor. This test reads the English labels.
  await btn('English').click()
  await shot(subject)
  await btn('Start microphone').click()
  await btn('Hold to talk').waitFor()
  await p.evaluate(()=>{
    const ws=sockets.at(-1)
    ws.send=frame=>{
      if(typeof frame==='string'&&frame.startsWith('{')){
        const data=JSON.parse(frame)
        if(data.type==='playground.start')window.lessonRef=data.lesson
        if(data.type==='playground.lang')ws.emit('language',data.lang)
      }
      if(frame==='speech_end'){
        ws.turn++
        setTimeout(()=>ws.emit('question','Why?'),10)
        setTimeout(()=>{if(window.checkin)ws.emit('lesson.checkin',true);ws.answer()},100)
      }
    }
  })
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await btn('Play lesson').click()
  const ratio=()=>p.locator('.guided10 audio').evaluate(el=>el.currentTime/el.duration)
  const switchTrack=async (l,at)=>{
    await btn(l).click()
    await p.waitForFunction(pos=>{
      const a=document.querySelector('.guided10 audio')
      return a?.duration&&a.paused&&Math.abs(a.currentTime/a.duration-pos)<.003
    },at)
  }
  const t=()=>p.locator('.guided10 audio').evaluate(el=>el.currentTime)
  await p.waitForFunction(()=>document.querySelector('.guided10 audio').currentTime>.25)
  const pointer=()=>p.locator('.cs-pointer').getAttribute('data-pointer-x')
  const startX=await pointer()
  if(subject==='Mathematics'){
    assert.equal(await p.locator('[data-target=leftRoot]').count(),0)
    assert.equal(await p.locator('.cs-curve-stroke').getAttribute('d').then(d=>d.includes('L')),false)
  }else assert.equal(await p.locator('[data-target=normal]').isVisible(),false)
  await p.waitForFunction(()=>document.querySelector('.guided10 audio').currentTime>1.2)
  assert.notEqual(await pointer(),startX)
  assert(await btn('Pause lesson').evaluate(el=>el===document.activeElement))
  assert(await p.locator('.lesson-status').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
  await p.keyboard.down('Space')
  await p.getByText('Listening',{exact:true}).first().waitFor()
  const stop=await t()
  await p.evaluate(()=>speak(Float32Array.from({length:12800},(_,i)=>.014*Math.sin(i/6)),16000,.8))
  await p.waitForFunction(()=>!!window.lessonRef)
  await p.keyboard.up('Space')
  await p.waitForFunction(()=>window.lessonRef&&document.querySelector('.talk').dataset.phase==='listen')
  assert.deepEqual(await p.evaluate(()=>[lessonRef.step,lessonRef.target]),[0,initial])
  assert.equal(await t(),stop)
  await btn('Stay paused').waitFor()
  await p.waitForFunction(pos=>document.querySelector('.guided10 audio').currentTime>pos+.08,stop)
  await p.evaluate(()=>{window.lessonRef=null;window.checkin=true})
  await p.locator('.guided10 [data-target="'+initial+'"]').first().focus()
  await p.keyboard.down('Space')
  const second=await t()
  await p.evaluate(()=>speak(Float32Array.from({length:12800},(_,i)=>.014*Math.sin(i/6)),16000,.8))
  await p.waitForFunction(()=>!!window.lessonRef)
  await p.keyboard.up('Space')
  await btn('Ask a follow-up').waitFor()
  await p.waitForFunction(()=>{
    const bar=document.querySelector('.voice-actions').getBoundingClientRect()
    const bottom=document.querySelector('.guided10 .g-buttons').getBoundingClientRect().bottom
    return bottom<=(innerWidth<=850?bar.top:innerHeight)
  })
  await shot(subject+'Check')
  await p.waitForTimeout(2700)
  assert.equal(await t(),second)
  const fraction=await ratio()
  for(const l of ['Hinglish','English']){
    await switchTrack(l,fraction)
    assert.equal(await p.locator('.cs-pointer').getAttribute('data-pointer-target'),initial)
  }
  await btn('Ask a follow-up').click()
  await p.keyboard.type('one two')
  assert.equal(await p.getByLabel('Ask a question').inputValue(),'one two')
  await p.getByLabel('Ask a question').fill('')
  await btn('Resume lesson').click()
  await p.waitForFunction(pos=>document.querySelector('.guided10 audio').currentTime>pos+.1,second)
  console.log(subject,'simulated voice pause and language resume',stop)
  await btn('End session').click()
  await p.locator('.guided10 [data-target="'+initial+'"]').first().press('Enter')
  const at=await t()
  await p.waitForTimeout(160)
  assert.equal(await t(),at)
  const frozen=await ratio()
  for(const language of ['Hinglish','English']){
    await switchTrack(language,frozen)
    assert.equal(await p.locator('.cs-pointer').getAttribute('data-pointer-target'),initial)
  }
  await btn('Resume lesson').click()
  await p.waitForFunction(pos=>document.querySelector('.guided10 audio').currentTime>pos+.05,at)
  for(const language of ['Hinglish','English']){
    const prior=await ratio()
    const old=await p.locator('.guided10 audio').getAttribute('src')
    await btn(language).click()
    await p.waitForFunction(([prev,file])=>{
      const a=document.querySelector('.guided10 audio')
      return a&&!a.paused&&a.getAttribute('src')!==file&&a.currentTime/a.duration>prev
    },[prior,old])
    assert.equal(await p.locator('.g-head b').innerText(),'Step 1 / 4')
  }
  await btn('Pause lesson').click()
  await btn('Next step').click()
  for(const l of ['Hinglish','English']){
    await btn(l).click()
    assert.equal(await p.locator('.g-head b').innerText(),'Step 2 / 4')
  }
  await btn('Next step').click()
  if(subject==='Mathematics'){
    await btn('Play lesson').click()
    await p.locator('[data-target=leftRoot]').waitFor()
    assert.equal(await p.locator('[data-target=rightRoot]').count(),0)
    await p.locator('[data-target=rightRoot]').waitFor()
    await btn('Pause lesson').click()
  }
  await btn('Next step').click()
  await btn('Try the question').click()
  await btn(wrong).click()
  await p.locator('.guided10 [role=status] p').waitFor()
  await btn(choice).click()
  await p.getByText('New example',{exact:true}).waitFor()
  await p.getByLabel('Lesson answer').fill(final)
  await btn('Check').click()
  await p.getByText('Correct on your first try',{exact:true}).waitFor()
  await shot(subject+'Done')
  await p.reload()
  await p.evaluate(()=>document.addEventListener('play',event=>{
    if(event.target.matches('.guided10 audio'))event.target.playbackRate=12
  },true))
  await btn('Play lesson').click()
  await btn(wrong).waitFor({timeout:15000})
  console.log(subject,'passed including automatic playback')
 }
 await p.goto(base+'?topic=playground')
 await p.evaluate(()=>{
   navigator.mediaDevices.getUserMedia=async()=>{window.requested=true;throw Error()}
   window.sent=[]
   const original=WebSocket.prototype.send
   WebSocket.prototype.send=function(data){
     if(typeof data==='string'&&data.startsWith('{'))window.sent.push(JSON.parse(data))
     else original.call(this,data)
   }
 })
 await p.getByLabel('Ask a question').fill('What are zeros?')
 await btn('Ask').click()
 await p.waitForFunction(()=>sent.some(e=>e.type==='playground.ask'))
 assert.equal(await p.evaluate(()=>!!window.requested),false)
 assert.equal(await p.evaluate(()=>sent.find(e=>e.type==='playground.ask').text),'What are zeros?')
 assert.deepEqual(errors,[])
 console.log('No mic permission on typed start')
 }finally{await b.close()}
})()
