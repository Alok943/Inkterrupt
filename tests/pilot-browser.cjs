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
  await btn('Play lesson').waitFor()
  await shot(subject)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await btn('Play lesson').click()
  const t=()=>p.locator('.guided10 audio').evaluate(el=>el.currentTime)
  await p.waitForFunction(()=>document.querySelector('.guided10 audio').currentTime>.25)
  await p.locator('.guided10 [data-target="'+initial+'"]').first().press('Enter')
  const at=await t()
  await p.waitForTimeout(160)
  assert.equal(await t(),at)
  await btn('Resume lesson').click()
  await p.waitForFunction(pos=>document.querySelector('.guided10 audio').currentTime>pos+.05,at)
  await btn('Pause lesson').click()
  await btn('Next step').click()
  for(const l of ['हिन्दी','Hinglish','English']){
    await btn(l).click()
    assert.equal(await p.locator('.g-head b').innerText(),'Step 2 / 4')
  }
  await btn('Next step').click();await btn('Next step').click()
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
