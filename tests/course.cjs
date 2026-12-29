// The contents path and the eleven topic lessons, offline:
//   npm --prefix apps/web run build
//   node tests/course.cjs
// Starts its own simulated servers (no provider, no outside network). Narration plumbing is tested
// with generated tones in a temporary folder. Answers come from the private pack, so none are named here.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
const crypto=require('node:crypto')
const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const ROOT=path.join(__dirname,'..')
const PACK=path.join(ROOT,'content/class10/maths/POL-course.json')
if(!fs.existsSync(PACK)){console.log('Skipped: private lesson pack not present');process.exit(0)}
const LATER=path.join(path.dirname(PACK),'course-topics')
const topics=[...JSON.parse(fs.readFileSync(PACK,'utf8')).topics,
  ...fs.readdirSync(LATER).filter(f=>f.endsWith('.json')).sort().map(f=>JSON.parse(fs.readFileSync(path.join(LATER,f),'utf8')))]
const SIZES=[[1366,768],[1280,720],[390,844],[360,740]]
const SHOTS=process.env.SHOTS

function spoken(topic){
  return topic.steps.flatMap(s=>s.kind==='teach'?s.lines.map(l=>l.say):
    [s.say,...s.hints,...Object.values(s.wrong),...(s.fallback?[s.fallback]:[]),s.right])
}
// Just short of the silent reading time, so every reveal on a line has happened and it has not moved on.
const almost=text=>Math.min(12000,Math.max(3500,1800+text.split(/\s+/).length*380))-150
function tone(seconds){
  const rate=24000,samples=Math.round(rate*seconds),data=Buffer.alloc(samples*2)
  for(let i=0;i<samples;i++)data.writeInt16LE(Math.round(900*Math.sin(i/9)),i*2)
  const head=Buffer.alloc(44)
  head.write('RIFF',0);head.writeUInt32LE(36+data.length,4);head.write('WAVEfmt ',8);head.writeUInt32LE(16,16)
  head.writeUInt16LE(1,20);head.writeUInt16LE(1,22);head.writeUInt32LE(rate,24);head.writeUInt32LE(rate*2,28)
  head.writeUInt16LE(2,32);head.writeUInt16LE(16,34);head.write('data',36);head.writeUInt32LE(data.length,40)
  return Buffer.concat([head,data])
}
// Topic 2's opening clip is deliberately unreadable, to prove the caption carries on without it.
function narration(folder){
  const clips=[]
  const broken=topics[1].steps[0].lines[0].say
  // Tones stand in for topics 1 and 2 only, so the later lessons stay silent as they are today.
  for(const topic of topics.slice(0,2))for(const text of new Set(spoken(topic))){
    const file=crypto.createHash('sha256').update(text).digest('hex').slice(0,24)+'.wav'
    fs.writeFileSync(path.join(folder,file),text===broken?Buffer.from('not audio'):tone(3))
    clips.push({text,file})
  }
  fs.writeFileSync(path.join(folder,'manifest.json'),JSON.stringify({clips}))
}
function serve(port,folder){
  const python=path.join(ROOT,'.venv',process.platform==='win32'?'Scripts/python.exe':'bin/python')
  const child=spawn(python,[path.join(ROOT,'docs/private/review_server.py'),String(port)],
    {cwd:ROOT,env:{...process.env,INKTERRUPT_COURSE_AUDIO:folder},stdio:'ignore'})
  return child
}
async function ready(url){
  for(let i=0;i<80;i++){
    try{if((await fetch(url+'api/class10/course')).ok)return}catch{/* Starting. */}
    await new Promise(ok=>setTimeout(ok,250))
  }
  throw Error('Server did not start: '+url)
}

// Records what the page asks of the microphone, the voice socket, the device voice and the audio player.
function spy(){
  window.seen={mic:0,json:[],audio:0,spoken:0,players:[]}
  const media=navigator.mediaDevices
  const real=media.getUserMedia.bind(media)
  media.getUserMedia=c=>{seen.mic++;return real(c)}
  const send=WebSocket.prototype.send
  WebSocket.prototype.send=function(data){
    if(typeof data!=='string')seen.audio++
    else seen.json.push(data.startsWith('{')?JSON.parse(data):{type:data})
    return send.call(this,data)
  }
  const play=HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play=function(){if(!seen.players.includes(this))seen.players.push(this);return play.call(this)}
  if(window.speechSynthesis)speechSynthesis.speak=()=>{seen.spoken++}
}

// Everything that must be true of a lesson that fits on one screen.
function faults(){
  const out=[],doc=document.documentElement
  if(doc.scrollHeight>innerHeight||doc.scrollWidth>innerWidth)out.push('the page scrolls '+doc.scrollWidth+'x'+doc.scrollHeight)
  if(scrollY)out.push('the page has jumped to '+scrollY)
  const now=document.querySelector('.cl-now')
  if(now&&now.scrollHeight>now.clientHeight+1)out.push('the question needs scrolling by '+(now.scrollHeight-now.clientHeight))
  const stage=document.querySelector('.cl-scroll')
  if(stage&&stage.clientHeight<110)out.push('the visual has only '+stage.clientHeight+'px')
  if(stage&&stage.scrollWidth>stage.clientWidth+1)out.push('the visual overflows sideways')
  // Pictures that read left to right must stay in one row, with the ground under the ball.
  for(const [row,parts] of [['span.bd-heights','span.bd-heights>span'],['span.bd-machine','span.bd-machine>span']]){
    if(!document.querySelector(row))continue
    const middles=[...document.querySelectorAll(parts)].map(el=>el.getBoundingClientRect()).map(r=>r.y+r.height/2)
    if(Math.max(...middles)-Math.min(...middles)>8)out.push('picture stacked: '+row)
  }
  if(stage){
    const added=stage.querySelectorAll('[data-new]'),last=added[added.length-1]
    if(last){
      const a=last.getBoundingClientRect(),s=stage.getBoundingClientRect()
      if(a.height<=s.height&&(a.top<s.top-2||a.bottom>s.bottom+2))out.push('the newest reveal is out of view')
    }
  }
  const buttons=[...document.querySelectorAll('.cl-now button,.cl-now input,.cl-foot button,.cp-bar button,.cp-bar a,.cp-reply button')]
    .filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden')
  for(const el of buttons){
    const r=el.getBoundingClientRect(),name=(el.getAttribute('aria-label')||el.textContent||el.type).trim().slice(0,30)
    if(r.top<-1||r.left<-1||r.bottom>innerHeight+1||r.right>innerWidth+1)out.push('off screen: '+name)
    else if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))out.push('covered: '+name)
    if(el.tagName==='BUTTON'&&(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1))out.push('clipped text: '+name)
  }
  for(const el of document.querySelectorAll('.cl :is(p,b,small,span,button,i)'))
    if(el.getClientRects().length&&el.textContent.trim()&&parseFloat(getComputedStyle(el).fontSize)<10)out.push('tiny text: '+el.textContent.slice(0,20))
  return out
}

const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ink-course-'))
const quiet=path.join(temp,'quiet'),loud=path.join(temp,'loud')
fs.mkdirSync(quiet);fs.mkdirSync(loud);narration(loud)
const ports=[8793,8794]
const servers=[serve(ports[0],quiet),serve(ports[1],loud)]
const [silent,narrated]=ports.map(p=>'http://127.0.0.1:'+p+'/')
const lessonUrl=(base,n)=>base+'?topic=playground&class=10&course='+n

;(async()=>{
  await Promise.all([ready(silent),ready(narrated)])
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-gpu',
    '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']})
  const errors=[],outside=[],problems=[]
  try{
    async function open(width,height){
      const context=await browser.newContext({viewport:{width,height},permissions:['microphone'],
        ...(width<500?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{})})
      const p=await context.newPage()
      p.setDefaultTimeout(8000)
      p.on('pageerror',e=>errors.push(e.message))
      context.on('request',r=>{if(!/^(http:\/\/127\.0\.0\.1:|data:|blob:)/.test(r.url()))outside.push(r.url())})
      await p.addInitScript(spy)
      return p
    }
    const button=(p,name)=>p.getByRole('button',{name,exact:true})
    const stepNumber=p=>p.locator('.cl-progress [aria-label^="Step"]').textContent().then(t=>Number(t.split('/')[0]))
    async function fits(p,where){
      await p.waitForTimeout(60)
      for(const fault of await p.evaluate(faults))problems.push(where+': '+fault)
    }
    const shot=async(p,name)=>{if(SHOTS)await p.screenshot({path:path.join(SHOTS,name+'.png')})}
    // Jump the clock rather than render every frame of every sentence, then allow the board to follow.
    const reveal=async(p,text)=>{await p.clock.fastForward(almost(text));await p.clock.runFor(60)}

    // 1. Contents, chapter, topic. Every link offered opens something.
    {
      const p=await open(390,844)
      await p.goto(silent+'?page=subjects&class=10')
      await p.getByRole('link',{name:/Mathematics/}).click()
      await p.getByRole('heading',{name:'Class 10 Maths'}).waitFor()
      await shot(p,'contents')
      assert.equal(await p.getByRole('link',{name:/Real Numbers|Quadratic/}).count(),0,'unready chapters are not links')
      await p.getByRole('link',{name:/Chapter 2/}).click()
      await p.getByRole('heading',{name:'Polynomials'}).waitFor()
      await shot(p,'topics')
      assert.equal(await p.locator('.cc-card').count(),1,'one obvious place to start')
      assert.equal(await p.locator('.cc-list a').count(),11,'every topic is listed as a lesson')
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'the list fits sideways')
      await p.locator('.cc-later summary').first().click()
      const links=await p.locator('main a').evaluateAll(all=>all.map(a=>a.getAttribute('href')))
      assert(links.filter(h=>h.includes('&t=')).length===9,'nine board walkthroughs')
      await p.getByRole('link',{name:'Factorising a quadratic'}).or(p.locator('a[href$="&t=7"]')).first().click()
      await p.locator('.chapter-board-stage').waitFor()
      await p.getByRole('link',{name:'← Chapter 2 topics'}).click()
      await p.getByRole('link',{name:/Degree and coefficients/}).first().click()
      await button(p,'Start lesson').waitFor()
      for(const n of [1,2,3]){
        await p.goto(silent+'?topic=playground&class=10&pilot=M10-POL-01&chapter=polynomials&lesson='+n)
        await p.getByRole('link',{name:'← Chapter 2 topics'}).click()
        await p.getByRole('heading',{name:'Polynomials'}).waitFor()
      }
      await p.context().close()
      console.log('ok · contents → chapter → topic, older lessons lead back, unready chapters are not links')
    }

    // 2. Every lesson, every step, line, wrong answer, hint and solution, at four sizes side by side.
    await Promise.all(SIZES.map(async([width,height])=>{
      const size=width+'x'+height
      for(const topic of topics){
        const p=await open(width,height)
        await p.clock.install()
        await p.goto(lessonUrl(silent,topic.n))
        const start=button(p,'Start lesson')
        await start.waitFor()
        assert.equal(await p.locator('.cl-foot button:visible').count(),1,'one obvious action before the start')
        assert.equal(await p.locator('.start-call:visible,.cl-question').count(),0,'no talk button or question before the start')
        await fits(p,size+' topic '+topic.n+' start')
        await shot(p,size+'-t'+topic.n+'-start')
        await p.clock.pauseAt(Date.now()+60000)
        await start.click()
        for(const [index,step] of topic.steps.entries()){
          const where=size+' topic '+topic.n+' '+step.id
          await p.locator('.cl-progress [aria-label="Step '+(index+1)+' of '+topic.steps.length+'"]').waitFor()
          if(step.kind==='teach'){
            for(const [line,entry] of step.lines.entries()){
              await p.getByText(entry.say).waitFor()
              await reveal(p,entry.say)
              await fits(p,where+' line '+(line+1))
              if(line===step.lines.length-1)await shot(p,size+'-t'+topic.n+'-'+step.id)
              await button(p,'Next').click()
            }
            continue
          }
          await reveal(p,step.say)
          await fits(p,where+' question')
          const check=async()=>button(p,'Check').click()
          const right=async()=>{
            if(step.type==='choice')await button(p,step.options[step.answer]).click()
            else if(step.type==='pick'){
              for(const i of step.answer)await button(p,step.options[i]).click()
              await check()
            }else{
              await p.getByLabel('Your answer').fill(step.answer===2.5?'5/2':String(step.answer))
              await check()
            }
          }
          // A mistake first, with its own explanation.
          const [key,message]=Object.entries(step.wrong)[0]
          if(step.type==='choice')await button(p,step.options[Number(key)]).click()
          else if(step.type==='pick'){
            for(const i of key.split(','))await button(p,step.options[Number(i)]).click()
            await check()
            for(const i of key.split(','))await button(p,step.options[Number(i)]).click()
          }else{
            await p.getByLabel('Your answer').fill(key)
            await check()
          }
          await p.getByText(message).waitFor()
          await fits(p,where+' wrong answer')
          await button(p,'Hint').click()
          await p.getByText(step.hints[0]).waitFor()
          await fits(p,where+' first hint')
          await button(p,'Another hint').click()
          await p.getByText(step.hints[1]).waitFor()
          await fits(p,where+' second hint')
          assert.equal(await button(p,'Another hint').count(),0)
          assert.equal(await p.getByText(step.right).count(),0,'the answer stays hidden until it is earned')
          await right()
          await p.getByText(step.right).waitFor()
          await reveal(p,step.right)
          await fits(p,where+' solved')
          await shot(p,size+'-t'+topic.n+'-'+step.id)
          await button(p,'Next').click()
        }
        await p.getByText('Topic '+topic.n+' complete').waitFor()
        assert.equal(await p.locator('.cl-results li').filter({hasText:'With help'}).count(),
          topic.steps.filter(s=>s.kind==='ask').length,'mistakes and hints count as help')
        await fits(p,size+' topic '+topic.n+' end')
        assert.equal(await p.getByRole('link',{name:/^Next: Topic/}).count(),topic.n<topics.length?1:0,'the last lesson ends')
        await shot(p,size+'-t'+topic.n+'-end')
        assert.deepEqual(await p.evaluate(()=>[seen.mic,seen.spoken,seen.players.length]),[0,0,0],
          'silent lesson: no mic, no device voice, no audio')
        await p.context().close()
        console.log('.. topic',topic.n,'walked at',size,'faults so far',problems.length)
      }
    }))
    assert.deepEqual([...new Set(problems)],[],'layout faults')
    console.log('ok · every line, question, hint and solution fits 1366x768, 1280x720, 390x844 and 360x740')

    // 3. Left alone, the lesson teaches, waits, helps, and never answers a fresh challenge.
    {
      const p=await open(1280,720)
      await p.clock.install()
      await p.goto(lessonUrl(silent,1))
      await button(p,'Start lesson').click()
      const until=async(number,limit=90)=>{
        for(let i=0;i<limit&&await stepNumber(p)<number;i++)await p.clock.runFor(1000)
        assert.equal(await stepNumber(p),number)
      }
      await until(3)
      const question=topics[0].steps[2]
      await p.getByText(question.say).waitFor()
      for(const [i,hint] of question.hints.entries()){
        for(let t=0;t<40&&!await p.getByText(hint).count();t++)await p.clock.runFor(1000)
        assert.equal(await p.getByText(hint).count(),1,'hint '+(i+1)+' arrives after thinking time')
      }
      await until(4)
      // Skip ahead to the first fresh challenge.
      const fresh=topics[0].steps.findIndex(s=>s.practice)
      while(await stepNumber(p)<fresh+1){
        const skip=button(p,'Skip question')
        if(await skip.count())await skip.click();else await button(p,'Next').click()
      }
      for(let i=0;i<180;i++)await p.clock.runFor(1000)
      assert.equal(await stepNumber(p),fresh+1,'a fresh challenge waits for the learner')
      assert.equal(await p.getByText(topics[0].steps[fresh].right).count(),0)
      assert.equal(await p.getByText(topics[0].steps[fresh].hints[0]).count(),1,'with one automatic hint')
      // Pause holds the clock. Nothing moves until Resume.
      await p.getByRole('button',{name:'Previous step'}).click()
      await p.getByRole('button',{name:'Previous step'}).click()
      const before=await stepNumber(p)
      await button(p,'Pause').click()
      for(let i=0;i<60;i++)await p.clock.runFor(1000)
      assert.equal(await stepNumber(p),before)
      await button(p,'Resume').click()
      // A reload offers to carry on.
      await p.reload()
      await button(p,'Resume lesson').waitFor()
      await button(p,'Start from the beginning').click()
      assert.equal(await stepNumber(p),1)
      await p.context().close()
      console.log('ok · unattended teaching, graduated hints, a fresh challenge that waits, pause and reload')
    }

    // 4. Narration drives the lesson, and pause, resume and the board follow the clip itself.
    {
      const p=await open(390,844)
      await p.goto(lessonUrl(narrated,1))
      await p.getByText('With Hinglish narration').waitFor()
      assert.equal(await p.evaluate(()=>seen.players.length),0,'nothing plays before Start')
      await button(p,'Start lesson').click()
      const player=()=>p.evaluate(()=>{const a=seen.players[0];return a&&{at:a.currentTime,paused:a.paused,src:a.src}})
      await p.waitForFunction(()=>seen.players[0]?.currentTime>.4)
      assert.match((await player()).src,/\/api\/class10\/course\/audio\/[0-9a-f]{24}\.wav$/)
      await button(p,'Pause').click()
      const held=await player()
      assert(held.paused)
      await p.waitForTimeout(900)
      assert.equal((await player()).at,held.at,'the clip does not move while paused')
      await button(p,'Resume').click()
      await p.waitForFunction(t=>!seen.players[0].paused&&seen.players[0].currentTime>t+.2,held.at)
      const resumed=await player()
      assert.equal(resumed.src,held.src)
      assert(resumed.at<held.at+1,'it carried on rather than starting again or jumping')
      // The crossed tile belongs to 40% of the way through line three.
      await p.waitForFunction(()=>seen.players[0].src.endsWith('.wav')&&document.querySelector('.cl-caption p').textContent.includes('minus x squared का'),null,{timeout:20000})
      const early=await p.evaluate(()=>seen.players[0].currentTime<1&&!document.querySelector('.bd-square[data-crossed]'))
      assert(early,'the reveal has not happened before its moment')
      await p.waitForFunction(()=>document.querySelector('.bd-square[data-crossed]'))
      const at=await p.evaluate(()=>seen.players[0].currentTime)
      assert(at>1&&at<1.8,'the reveal follows the audio position, got '+at)
      await p.waitForFunction(()=>Number(document.querySelector('.cl-progress [aria-label^="Step"]').textContent.split('/')[0])===2,null,{timeout:20000})
      // Narration off: the sound stops and captions carry the lesson.
      await button(p,'Help and options').click()
      await p.getByRole('button',{name:'Lesson narration: on'}).click()
      await p.getByRole('button',{name:'Close',exact:true}).click()
      await button(p,'Resume').click()
      await p.waitForTimeout(600)
      assert((await player()).paused,'muted narration stays silent')
      assert.equal(await p.getByRole('progressbar',{name:'Reading time'}).count(),1)
      await p.context().close()
      // A broken clip must not stall the lesson.
      const q=await open(1280,720)
      await q.clock.install()
      await q.goto(lessonUrl(narrated,2))
      await button(q,'Start lesson').click()
      await q.getByRole('progressbar',{name:'Reading time'}).waitFor()
      for(let i=0;i<20&&await q.getByText(topics[1].steps[0].lines[0].say).count();i++)await q.clock.runFor(1000)
      assert.equal(await q.getByText(topics[1].steps[0].lines[1].say).count(),1,'the next line follows')
      await q.context().close()
      console.log('ok · clip position drives reveals; pause and resume are exact; mute and a broken clip fall back to captions')
    }

    // 5. Hold to ask in the middle of narration, then carry on from the same sample.
    for(const [width,height,touch] of [[1280,720],[390,844,true],[360,740,true]]){
      const p=await open(width,height)
      await p.goto(lessonUrl(narrated,1))
      await button(p,'Start lesson').click()
      await p.waitForFunction(()=>seen.players[0]?.currentTime>.5)
      assert.equal(await p.evaluate(()=>seen.mic),0,'no microphone request before a hold')
      const clip=()=>p.evaluate(()=>({at:seen.players[0].currentTime,paused:seen.players[0].paused,src:seen.players[0].src}))
      let hold,release
      if(touch){
        const cdp=await p.context().newCDPSession(p)
        const box=await p.locator('.start-call').boundingBox()
        const points=[{x:box.x+box.width/2,y:box.y+box.height/2}]
        hold=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points})
        release=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }else{
        hold=()=>p.keyboard.down('Space')
        release=()=>p.keyboard.up('Space')
      }
      await hold()
      if(!touch)for(let i=0;i<4;i++)await p.keyboard.down('Space')
      const stopped=await clip()
      assert(stopped.paused,'the narration stops at once')
      await p.waitForFunction(()=>seen.audio>0,null,{timeout:10000})
      await fits(p,width+' holding')
      await release()
      await p.locator('.cp-reply').waitFor()
      await p.getByText(/Simulated reply/).first().waitFor()
      await p.waitForTimeout(1200)
      await fits(p,width+' reply')
      await shot(p,width+'-reply')
      const after=await clip()
      assert(after.paused&&after.at===stopped.at&&after.src===stopped.src,'the lesson waits at the same sample')
      const sent=await p.evaluate(()=>seen.json.filter(m=>m.type==='playground.start'))
      assert.equal(sent.length,1)
      assert.equal(sent[0].lesson.chapter,'course')
      assert.equal(sent[0].lesson.step,0)
      assert.match(await p.locator('.cp-answer').innerText(),/The problem/,'the tutor was told where the learner is')
      const audio=await p.evaluate(()=>seen.audio)
      await p.waitForTimeout(500)
      assert.equal(await p.evaluate(()=>seen.audio),audio,'nothing is sent after release')
      await button(p,'Hide reply').click()
      await button(p,'Resume').click()
      await p.waitForFunction(t=>seen.players[0].currentTime>t+.15,stopped.at)
      assert.equal((await clip()).src,stopped.src)
      assert.equal(await p.evaluate(()=>seen.spoken),0)
      await p.context().close()
    }
    console.log('ok · hold to ask by key and by touch pauses the clip, sends context, and resumes the same sample')

    // 6. Tapping a picture tells the tutor exactly what was tapped. Typing lives in the drawer.
    {
      const p=await open(1366,768)
      await p.goto(lessonUrl(silent,1))
      await button(p,'Start lesson').click()
      await p.locator('[data-target=bill]').click()
      assert.equal(await p.locator('[data-target=bill]').getAttribute('aria-pressed'),'true')
      await button(p,'Resume').waitFor()
      await button(p,'Help and options').click()
      await shot(p,'drawer')
      await p.getByLabel('Ask the tutor by typing').fill('Yeh kya hai?')
      await p.keyboard.press('Space')
      assert.equal(await p.evaluate(()=>seen.mic),0,'Space in the text box only types')
      await button(p,'Ask').click()
      await p.getByText(/Simulated reply/).first().waitFor()
      assert.match(await p.locator('.cp-answer').innerText(),/3x² \+ 2x − x² \+ 5/)
      assert.equal(await p.evaluate(()=>seen.mic),0,'a typed question never asks for the microphone')
      await p.waitForTimeout(600)
      await fits(p,'typed reply')
      await shot(p,'typed-reply')
      await p.context().close()
      // Asked before the lesson starts, the reply must still be visible.
      const q=await open(360,740)
      await q.goto(lessonUrl(silent,2))
      await button(q,'Start lesson').waitFor()
      await button(q,'Help and options').click()
      await q.getByLabel('Ask the tutor by typing').fill('Zero kya hota hai?')
      await button(q,'Ask').click()
      await q.getByText(/Simulated reply/).first().waitFor()
      assert(await button(q,'Start lesson').isVisible())
      await shot(q,'reply-before-start')
      await fits(q,'reply before start')
      await q.context().close()
      console.log('ok · the tapped item reaches the tutor; a typed question uses no microphone')
    }
    assert.deepEqual([...new Set(problems)],[],'layout faults')
    assert.deepEqual(errors,[],'page errors')
    assert.deepEqual(outside,[],'outside requests')
    console.log('No page errors and no outside requests')
  }finally{
    await browser.close()
    servers.forEach(s=>s.kill())
    fs.rmSync(temp,{recursive:true,force:true})
  }
})().catch(e=>{console.error(e.message);servers.forEach(s=>s.kill());process.exit(1)})
