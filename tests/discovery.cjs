// The one-screen lesson board, guided teaching and hold-to-ask, against the local simulated server:
//   .venv/Scripts/python.exe docs/private/review_server.py
//   node tests/discovery.cjs
// Answers are read from the private lesson pack, so this file names none. Skips without it.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const PACK=path.join(__dirname,'../content/class10/maths/POL-lessons.json')
if(!fs.existsSync(PACK)){console.log('Skipped: private lesson pack not present');process.exit(0)}
const lessons=JSON.parse(fs.readFileSync(PACK,'utf8')).lessons
const base=process.env.PILOT_URL||'http://127.0.0.1:8790/'
const lessonUrl=n=>base+'?topic=playground&class=10&pilot=M10-POL-01&chapter=polynomials&lesson='+n
const SIZES=[[1366,768],[1280,720],[390,844],[360,740]]

// Records what the page asks of the microphone, the voice socket and the device speech engine.
function spy(options){
  window.seen={mic:0,json:[],audio:0,spoken:0}
  const media=navigator.mediaDevices
  const real=media.getUserMedia.bind(media)
  media.getUserMedia=async constraints=>{
    seen.mic++
    if(options.deny)throw new DOMException('denied','NotAllowedError')
    if(options.slow)await new Promise(ok=>setTimeout(ok,options.slow))
    return real(constraints)
  }
  if(options.prompt)navigator.permissions.query=async()=>({state:'prompt'})
  const send=WebSocket.prototype.send
  WebSocket.prototype.send=function(data){
    if(typeof data!=='string')seen.audio++
    else seen.json.push(data.startsWith('{')?JSON.parse(data):{type:data})
    return send.call(this,data)
  }
  if(window.speechSynthesis)speechSynthesis.speak=()=>{seen.spoken++}
}

// Everything that must be true of a board that fits on one screen.
function faults(){
  const out=[], doc=document.documentElement
  if(doc.scrollHeight>innerHeight||doc.scrollWidth>innerWidth)out.push('the page scrolls '+doc.scrollWidth+'x'+doc.scrollHeight)
  if(scrollY)out.push('the page has jumped to '+scrollY)
  const stage=document.querySelector('.dl-stage')
  if(stage&&stage.scrollHeight>stage.clientHeight+1)out.push('the step overflows by '+(stage.scrollHeight-stage.clientHeight))
  const controls='.discovery button,.discovery input,.discovery summary,.voice-actions button,.live-ask input,.live-ask button'
  for(const el of document.querySelectorAll(controls)){
    const r=el.getBoundingClientRect(), name=(el.getAttribute('aria-label')||el.textContent||el.type).trim().slice(0,30)
    if(!r.width||!r.height||el.closest('[hidden]'))continue
    if(r.top<-1||r.left<-1||r.bottom>innerHeight+1||r.right>innerWidth+1)out.push('off screen: '+name)
    else{
      const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
      if(!el.contains(top))out.push('covered: '+name)
    }
    if(el.tagName==='BUTTON'&&(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1))out.push('clipped text: '+name)
  }
  const labels=[...document.querySelectorAll('.dg-label')].map(el=>el.getBoundingClientRect())
  labels.forEach((a,i)=>labels.slice(i+1).forEach(b=>{
    if(a.left<b.right-2&&b.left<a.right-2&&a.top<b.bottom-2&&b.top<a.bottom-2)out.push('graph labels overlap')
  }))
  for(const el of document.querySelectorAll('.discovery :is(p,b,small,span,button,h2,output,summary), .dg-tick, .dg-label'))
    if(el.getClientRects().length&&parseFloat(getComputedStyle(el).fontSize)<10)out.push('tiny text: '+el.textContent.slice(0,20))
  const graph=document.querySelector('.dg')
  if(graph&&graph.getBoundingClientRect().height<45)out.push('the graph is only '+Math.round(graph.getBoundingClientRect().height)+'px')
  return out
}

;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-gpu',
    '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']})
  const errors=[], outside=[], problems=[]
  async function open(width,height,options={}){
    const context=await browser.newContext({viewport:{width,height},permissions:['microphone'],
      ...(width<500?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{})})
    const p=await context.newPage()
    p.setDefaultTimeout(8000)
    p.on('pageerror',e=>errors.push(e.message))
    p.on('request',r=>{const u=new URL(r.url());if(u.protocol.startsWith('http')&&!['127.0.0.1','localhost'].includes(u.hostname))outside.push(u.host)})
    await p.addInitScript(spy,options)
    return p
  }
  const tools=p=>{
    const btn=(label,exact=true)=>p.getByRole('button',{name:label,exact})
    const settle=()=>p.waitForTimeout(120)
    const fits=async where=>{
      await settle()
      const found=await p.evaluate(faults)
      const size=p.viewportSize()
      for(const fault of found)problems.push(size.width+'x'+size.height+' '+where+': '+fault)
      if(process.env.SHOTS&&found.length)await p.screenshot({path:process.env.SHOTS+'/fault-'+size.width+'-'+problems.length+'.png'})
    }
    const shot=async label=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+p.viewportSize().width+'-'+label+'.png'})}
    return {btn,fits,shot,
      next:()=>p.locator('.dl-next').click(),
      slide:value=>p.locator('.dl-slider input').fill(String(value)),
      stepName:()=>p.locator('.dl-head h2').innerText(),
      load:async n=>{await p.goto(lessonUrl(n));await p.locator('.dl-start').waitFor()}}
  }
  const passed=text=>console.log('ok ·',text)

  try{
    // 1. Every step of every lesson, at every size, before and after help and answers.
    for(const [width,height] of SIZES){
      const p=await open(width,height)
      const {btn,fits,shot,next,slide,load}=tools(p)
      for(const n of [1,2,3]){
        await load(n)
        const lesson=lessons[n-1]
        for(const step of lesson.steps){
          const where='lesson '+n+' '+step.id
          await p.waitForFunction(title=>document.querySelector('.dl-head h2')?.textContent===title,step.title)
          await fits(where)
          if(step.slider)for(const value of [step.slider.min,step.slider.max,step.slider.start+step.slider.step*3]){
            await slide(value);await fits(where+' slider '+value)
          }
          if(step.kind==='watch'){
            await btn('Play demo').click()
            await p.waitForFunction(()=>document.querySelector('.dl-demo progress').value>3200)
            await fits(where+' playing')
            await btn('Pause demo').click()
          }
          if(step.hints){
            await btn('Hint').click();await p.locator('.dl-hint').waitFor();await fits(where+' hint')
            if(step.hints>1){await btn('Hint 2').click();await fits(where+' second hint')}
          }
          if(step.kind==='predict'){
            await p.locator('.dl-choices button').first().click();await p.locator('.dl-right').waitFor()
          }else if(step.kind==='choice'){
            await p.locator('.dl-choices button').nth((step.answer+1)%step.choices.length).click()
            await p.locator('.dl-retry').waitFor();await fits(where+' wrong')
            await p.locator('.dl-choices button').nth(step.answer).click();await p.locator('.dl-right').waitFor()
          }else if(step.kind!=='watch'){
            if(step.kind==='zeros'&&step.slider){
              for(const x of step.answer){await slide(x);await btn(/^Mark x/,false).click()}
              await fits(where+' marked')
              await btn('Check my marks').click()
            }else if(step.slider){
              await slide(step.answer[0]);await btn(/^Check/,false).click()
            }else{
              await p.getByLabel('Your zeros').fill(step.answer.join(', '));await btn('Check').click()
            }
            await p.locator('.dl-right').waitFor()
          }
          if(step.kind!=='watch'){await fits(where+' answered');await shot(n+'-'+step.id)}
          await next()
        }
        await p.locator('.dl-summary').waitFor();await fits('lesson '+n+' summary')
      }
      // A live reply shares the board with the step, its picture and the controls.
      await load(2)
      await p.getByRole('button',{name:/Lesson 2/}).click()
      await btn('Start lesson').click()
      await next();await slide(-2)
      await p.locator('.dl-rule').click()
      await p.getByLabel('Ask a question').fill('Why is this the rule?')
      await btn('Ask').click()
      await p.getByText(/Simulated reply/).filter({visible:true}).first().waitFor()
      await p.waitForTimeout(700)
      await fits('live reply');await shot('reply')
      // The reply's own header must not sit on top of its words.
      assert(await p.evaluate(()=>{
        const button=document.querySelector('.sheet-close').getBoundingClientRect()
        const words=document.querySelector('.sheet-head .live-caption')
        if(!words||!words.getClientRects().length)return true
        const text=words.getBoundingClientRect()
        return text.right<=button.left+1||text.bottom<=button.top+1
      }))
      const sheet=await p.locator('.live-sheet').boundingBox(), board=await p.locator('.live-paper').boundingBox()
      assert(sheet.height>=90&&sheet.y+sheet.height<=board.y+board.height+1,'reply must sit inside the board')
      await btn('Hide reply').click()
      await p.locator('.live-sheet').waitFor({state:'hidden'})
      await p.waitForFunction(()=>document.querySelector('.talk').dataset.phase==='listen')
      assert(await p.locator('.live-sheet').isHidden(),'a hidden reply stays hidden when the audio ends')
      // Chapter and Science share the frame.
      for(const [name,query] of [['chapter','&pilot=M10-POL-01&chapter=polynomials'],['science','&pilot=S10-OPT-01']]){
        await p.goto(base+'?topic=playground&class=10&lang=en'+query)
        await p.locator('.live-lesson .guided10').first().waitFor()
        await fits(name);await shot(name)
      }
      await p.goto(base+'?topic=playground&class=10')
      await p.locator('.live-sheet h2').waitFor();await fits('free board')
      await p.getByLabel('Ask a question').fill('How does a cloud form?')
      await btn('Ask').click()
      await p.getByText(/Simulated reply/).filter({visible:true}).first().waitFor()
      await fits('free board reply');await shot('free-reply')
      assert.equal(await p.evaluate(()=>seen.mic),0,'typing must not open the microphone')
      await p.context().close()
      console.log('.. checked',width+'x'+height,'faults so far',problems.length)
    }
    assert.deepEqual(problems,[])
    passed('every lesson step, slider, hint, answer and live reply fits 1366x768, 1280x720, 390x844 and 360x740')

    // 2. Start lesson teaches by itself, waits to let the learner think, and pauses exactly.
    {
      const p=await open(1280,720)
      await p.clock.install()
      const {btn,load,stepName}=tools(p)
      await load(1)
      // Start on an untouched first step must still count down.
      await btn('Start lesson').click()
      for(let t=0;t<6;t++){await p.clock.runFor(500);await p.waitForTimeout(15)}
      assert(Number((await p.locator('.dl-state').innerText()).match(/(\d+)s/)?.[1])<=7,'the thinking time counts down')
      await btn('Pause').click()
      await p.locator('.dl-choices button').first().click()
      await p.locator('.dl-next').click()
      await btn('Restart').click()
      const lesson=lessons[0]
      assert.equal(await stepName(),lesson.steps[0].title,'Restart begins again at the first step')
      assert.equal(await p.locator('.dl-right').count(),0)
      const seconds=async()=>Number((await p.locator('.dl-state').innerText()).match(/(\d+)s/)?.[1])
      const advance=async ms=>{for(let t=0;t<ms;t+=500){await p.clock.runFor(500);await p.waitForTimeout(15)}}
      await advance(3000)
      const before=await seconds()
      assert(before>0&&before<10)
      await btn('Pause').click()
      await advance(20000)
      assert.equal(await stepName(),lesson.steps[0].title,'a paused lesson does not move')
      await btn('Resume lesson').click()
      assert(Math.abs(await seconds()-before)<=1,'resume keeps the thinking time that was left')
      const visited=[]
      let demoHeld
      for(let turn=0;turn<600;turn++){
        const name=await stepName()
        if(visited[visited.length-1]!==name)visited.push(name)
        if(name===lesson.steps[1].title&&demoHeld===undefined){
          await advance(3000)
          await btn('Pause').click()
          const bar=p.getByLabel('Demonstration progress')
          demoHeld=await bar.evaluate(el=>el.value)
          assert(demoHeld>500)
          await advance(5000)
          assert.equal(await bar.evaluate(el=>el.value),demoHeld,'pause holds the demonstration')
          await btn('Resume lesson').click()
          await advance(1000)
          assert(await bar.evaluate(el=>el.value)>demoHeld,'resume continues the demonstration')
        }
        if((await p.locator('.dl-state').innerText()).startsWith('Take your time'))break
        await advance(500)
      }
      assert.deepEqual(visited,lesson.steps.map(s=>s.title),'every step is taught in order without input')
      await advance(60000)
      assert.equal(await stepName(),lesson.steps.at(-1).title,'the fresh challenge waits for the learner')
      assert.equal(await p.locator('.dl-right').count(),0,'and its answer is not given away')
      assert.deepEqual(await p.evaluate(()=>[seen.mic,seen.spoken,seen.json.length]),[0,0,0])
      assert.equal(await p.getByRole('button',{name:/read/i}).count(),0)
      passed('guided lesson runs itself, pauses in place, never asks for the mic and never speaks')
      await p.context().close()
    }

    // 3. Holding Space during a lesson with the tutor off.
    const running=async(options,width=1280,height=720)=>{
      const p=await open(width,height,options)
      const t=tools(p)
      await t.load(2)
      await t.btn('Start lesson').click()
      await p.getByText(/Lesson running/).waitFor()
      return {p,...t}
    }
    const sent=p=>p.evaluate(()=>({mic:seen.mic,audio:seen.audio,starts:seen.json.filter(m=>m.type==='playground.start')}))
    const label=p=>p.locator('.start-call')
    {
      const {p,btn,stepName,fits}=await running({})
      await p.locator('.dl-next').click()
      await p.locator('.dl-slider input').fill('2')
      await p.locator('.dl-slider input').focus()
      const where=await stepName()
      await p.keyboard.down('Space')
      for(let i=0;i<5;i++)await p.keyboard.down('Space')
      await btn('Resume lesson').waitFor()
      await label(p).filter({hasText:'Release to send'}).waitFor()
      for(let i=0;i<5;i++)await p.keyboard.down('Space')
      await p.waitForFunction(()=>seen.audio>3)
      await fits('holding')
      await p.keyboard.up('Space')
      await p.getByText(/Simulated reply/).filter({visible:true}).first().waitFor()
      const first=await sent(p)
      assert.equal(first.mic,1,'one microphone request despite key repeat')
      assert.equal(first.starts.length,1)
      assert.equal(first.starts[0].lesson.step,1)
      assert.equal(first.starts[0].lesson.value,2)
      assert.equal(await stepName(),where)
      // Interrupt the reply with a second hold, then go back to the same question.
      await p.waitForFunction(()=>document.querySelector('.talk').dataset.phase==='speaking')
      await p.keyboard.down('Space')
      await label(p).filter({hasText:'Release to send'}).waitFor()
      assert(await p.evaluate(()=>seen.json.some(m=>m.type==='cancel'||m.type==='playback.heard')))
      await p.waitForTimeout(500)
      await p.keyboard.up('Space')
      await p.waitForFunction(()=>document.querySelector('.talk').dataset.phase==='listen')
      await btn('Resume lesson').click()
      assert.equal(await stepName(),where)
      assert.equal(await p.locator('.dl-slider input').inputValue(),'2')
      await p.locator('.live-sheet').waitFor({state:'hidden'})
      assert.equal(await p.locator('.dl-start').innerText(),'Pause')
      passed('hold from cold pauses, connects, captures only while held, interrupts and resumes the same question')
      await p.context().close()
    }
    {
      const {p,btn}=await running({slow:900})
      await p.keyboard.down('Space')
      await p.waitForTimeout(150)
      await p.keyboard.up('Space')
      await p.getByText(/Released before the mic was ready/).waitFor()
      await label(p).filter({hasText:'Hold to talk'}).waitFor()
      await p.waitForTimeout(500)
      assert.deepEqual(await sent(p),{mic:1,audio:0,starts:[]})
      assert.equal(await btn('Resume lesson').count(),1,'the release must not press Resume')
      passed('an early release records and sends nothing')
      await p.context().close()
    }
    {
      const {p}=await running({prompt:true})
      await p.keyboard.down('Space')
      await p.getByText(/Release, then hold again/).waitFor()
      await p.waitForTimeout(500)
      assert.deepEqual(await sent(p),{mic:1,audio:0,starts:[]})
      await p.keyboard.up('Space')
      await p.keyboard.down('Space')
      await p.waitForFunction(()=>seen.audio>3)
      await p.keyboard.up('Space')
      await p.getByText(/Simulated reply/).filter({visible:true}).first().waitFor()
      passed('the first permission grant never starts recording on its own')
      await p.context().close()
    }
    {
      const {p,btn}=await running({slow:900})
      await btn('Pause').click()
      await p.keyboard.down('Space')
      await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
      await label(p).filter({hasText:'Hold to talk'}).waitFor()
      await p.waitForTimeout(400)
      assert.deepEqual(await sent(p),{mic:1,audio:0,starts:[]})
      await p.keyboard.up('Space')
      // Losing focus while recording stops the recording.
      await p.keyboard.down('Space')
      await p.waitForFunction(()=>seen.audio>3)
      await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
      await p.waitForTimeout(200)
      const stopped=(await sent(p)).audio
      await p.waitForTimeout(500)
      assert.equal((await sent(p)).audio,stopped)
      await p.keyboard.up('Space')
      passed('losing focus cancels a pending hold and ends a live one')
      await p.context().close()
    }
    {
      const {p}=await running({})
      await p.getByLabel('Ask a question').click()
      await p.keyboard.type('why is it so')
      await p.keyboard.down('Space');await p.keyboard.up('Space')
      assert.equal(await p.getByLabel('Ask a question').inputValue(),'why is it so ')
      assert.equal((await sent(p)).mic,0)
      passed('Space in a text field only types')
      await p.context().close()
    }
    for(const [options,message,name] of [
      [{deny:true},/Microphone permission denied/,'a denied microphone'],
      [{drop:true},/Voice disconnected|Voice connection unavailable/,'a dropped connection']
    ]){
      const p=await open(1280,720,options)
      // The connection check succeeds. Only the voice session itself is refused.
      if(options.drop)await p.routeWebSocket(/\/ws\?.*topic=open/,ws=>ws.close())
      const {btn,load,stepName,fits}=tools(p)
      await load(3)
      await btn('Start lesson').click()
      const where=await stepName()
      await p.keyboard.down('Space')
      await p.getByText(message).filter({visible:true}).first().waitFor()
      await p.keyboard.up('Space')
      await fits(name)
      await btn('Resume lesson').click()
      assert.equal(await stepName(),where)
      assert.equal((await sent(p)).audio,0)
      passed(name+' leaves the lesson paused where it was, ready to resume')
      await p.context().close()
    }

    // 4. The same hold on a phone, with real touch events.
    for(const [width,height] of [[390,844],[360,740]]){
      const {p,fits,shot}=await running({},width,height)
      const touch=await p.context().newCDPSession(p)
      const at=async()=>{const r=await label(p).boundingBox();return [{x:r.x+r.width/2,y:r.y+r.height/2}]}
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:await at()})
      await label(p).filter({hasText:'Release to send'}).waitFor()
      await p.waitForFunction(()=>seen.audio>3)
      await fits('touch hold');await shot('touch-hold')
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      await p.getByText(/Simulated reply/).filter({visible:true}).first().waitFor()
      await p.waitForTimeout(600)
      await fits('touch reply');await shot('touch-reply')
      const after=await sent(p)
      assert.equal(after.mic,1);assert.equal(after.starts.length,1)
      await p.context().close()
    }
    assert.deepEqual(problems,[])
    passed('press and hold works by touch on both phone sizes')
    assert.deepEqual(errors,[])
    assert.deepEqual(outside,[],'the page must stay on this machine')
    console.log('No page errors and no outside requests')
  }finally{
    if(problems.length)console.log([...new Set(problems)].slice(0,60).join('\n')+'\n'+problems.length+' layout faults')
    await browser.close()
  }
})().catch(e=>{console.error(e.message||e);process.exit(1)})
