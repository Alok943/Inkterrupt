// Prints one JSON row per attempted first question, then a summary with sample counts.
//
// Offline checks (default, no provider or microphone). Build apps/web first:
//   node tests/guided-benchmark.cjs
// Opt-in live run against the local server. Sends the synthetic question to Sarvam and uses credits:
//   node tests/guided-benchmark.cjs --live question.pcm --speech-end-ms 1940 [--sessions 10] [--at-stop]
// question.pcm: synthetic mono signed 16-bit little-endian PCM at 24 kHz.
//
// askToReadyMs: Ask click to "Speak now". The fake mic skips the permission prompt and hardware startup.
// speechEndToScheduledMs: known end of speech in the clip to the first scheduled sample above 1%.
// appEstimateMs: the same delay as the lesson shows it, from its own loudness gate.
// Playback is scheduled time. Device output is not measured.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {parseArgs}=require('node:util')
const {serveLesson,installFakes}=require('./offline-lesson.cjs')
const metrics=['askToReadyMs','speechEndToScheduledMs','appEstimateMs']
const launch=()=>chromium.launch({channel:'chrome',args:['--mute-audio']})

async function attempt(browser,url,{session,fakes,samples,rate,speechEnd,timeout}){
  const row={session,turn:1,outcome:'failed',askToReadyMs:'unmeasured',speechEndToScheduledMs:'unmeasured',appEstimateMs:'unmeasured'}
  const context=await browser.newContext()
  try{
    const page=await context.newPage()
    page.setDefaultTimeout(timeout)
    await page.addInitScript(installFakes,fakes)
    await page.goto(url+'/?lesson=guided')
    await page.getByRole('button',{name:'Start lesson'}).click()
    await page.waitForFunction(()=>getTrack()?.currentTime>0.3)
    if(fakes.atStop){
      // Put questions about the flat interval on the right board before starting either clock.
      await page.evaluate(()=>{getTrack().currentTime=getTrack().duration-0.1})
      await page.getByRole('button',{name:'Falls',exact:true}).click()
      await page.waitForFunction(()=>getTrack()?.src.endsWith('/test.wav')&&getTrack().duration>0)
      await page.evaluate(()=>{getTrack().currentTime=getTrack().duration*0.275})
      await page.waitForFunction(()=>parseFloat(document.querySelector('.motion-readings b').textContent)>=25.5)
    }
    await page.getByRole('button',{name:'Ask Mohit · Use mic'}).click()
    row.rideSeconds=parseFloat(await page.locator('.motion-readings b').first().innerText())
    if(fakes.atStop) assert.ok(row.rideSeconds>=25.5&&row.rideSeconds<40)
    // A closed session returns to the lesson status line and keeps its reason there.
    const settled=phases=>page.waitForFunction(phases=>{
      const phase=document.querySelector('[data-phase]')?.dataset.phase
      if(!phase) return {ended:document.querySelector('.guide p[role=status]')?.innerText||'Session closed'}
      if(phase==='retry') return {ended:document.querySelector('.turn-main span:last-child').innerText}
      return phases.includes(phase)&&{phase}
    },phases).then(handle=>handle.jsonValue()).catch(error=>{
      if(error.name!=='TimeoutError') throw error
      return {ended:'Timed out waiting for '+phases.join(' or ')}
    })
    let state=await settled(['listen'])
    if(!state.ended){
      await page.evaluate(([b64,rate,end])=>{
        const pcm=new Int16Array(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)).buffer)
        speak(Float32Array.from(pcm,v=>v/32768),rate,end)
      },[Buffer.from(samples.buffer,samples.byteOffset,samples.byteLength).toString('base64'),rate,speechEnd])
      state=await settled(['speaking'])
      if(!state.ended){
        state=await settled(['listen'])
        if(!state.ended) row.outcome='answered'
      }
    }
    if(state.ended) row.reason=state.ended
    const {marks,estimate}=await page.evaluate(()=>({marks,estimate:document.querySelector('.guide > small')?.innerText}))
    const span=(from,to)=>Number.isFinite(to-from)?Math.round(to-from):'unmeasured'
    row.askToReadyMs=span(marks.ask,marks.ready)
    row.speechEndToScheduledMs=span(marks.speechEnd,marks.scheduled)
    const shown=estimate?.match(/(\d+) ms/)
    if(shown) row.appEstimateMs=Number(shown[1])
  }catch(error){row.outcome='failed';row.reason=error.message.split('\n')[0]}
  finally{await context.close()}
  return row
}

function summarise(rows){
  const summary={attempted:rows.length,answered:rows.filter(row=>row.outcome==='answered').length}
  for(const key of metrics){
    const values=rows.map(row=>row[key]).filter(Number.isFinite).sort((a,b)=>a-b)
    const mid=values.length>>1
    summary[key]=values.length?{n:values.length,min:values[0],max:values.at(-1),
      median:values.length%2?values[mid]:Math.round((values[mid-1]+values[mid])/2)}:{n:0}
  }
  return summary
}

async function live(file,{end,sessions,url,atStop}){
  const raw=fs.readFileSync(file)
  const seconds=raw.length/48000
  if(!raw.length||raw.length%2) throw Error('Expected 16-bit PCM')
  if(!(end>0&&end/1000<=seconds)) throw Error('--speech-end-ms must fall inside the '+Math.round(seconds*1000)+' ms clip')
  if(!Number.isInteger(sessions)||sessions<1||sessions>10) throw Error('Expected 1–10 sessions')
  console.error('Live run: sending '+sessions+' synthetic question(s) to Sarvam through '+url)
  const samples=new Int16Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length))
  const browser=await launch(), rows=[]
  try{
    for(let session=1;session<=sessions;session++){
      rows.push(await attempt(browser,url,{session,fakes:{live:true,atStop},samples,rate:24000,speechEnd:end/1000,timeout:45000}))
      console.log(JSON.stringify(rows.at(-1)))
    }
  }finally{await browser.close()}
  console.log(JSON.stringify(summarise(rows)))
}

async function offline(){
  const lesson=await serveLesson()
  let browser
  try{
    browser=await launch()
    const tone=level=>Int16Array.from({length:24000},(_,i)=>i<16800?level*32767*Math.sin(i/8):0)
    const cases=[
      ['normal',{voice:'reply'},0.3],['quiet',{voice:'reply'},0.04],['no transcript',{voice:'deaf'},0.04],
      ['mic denied',{denied:true},0.3],['connection refused',{voice:'refuse'},0.3],
      ['reply error',{voice:'error'},0.3],['silent reply',{voice:'silent'},0.3]
    ]
    const run=async([name,fakes,level],i)=>({case:name,
      ...await attempt(browser,lesson.url,{session:i+1,fakes,samples:tone(level),rate:24000,speechEnd:0.7,timeout:6000})})
    // Parallel pages distort timing, so measure answered turns alone. Failures can overlap.
    const rows=[await run(cases[0],0),await run(cases[1],1)]
    rows.push(...await Promise.all(cases.slice(2).map((item,i)=>run(item,i+2))))
    rows.forEach(row=>console.log(JSON.stringify(row)))
    const [normal,quiet,deaf,denied,refused,failed,silent]=rows
    for(const row of [normal,quiet]){
      assert.equal(row.outcome,'answered')
      assert.ok(row.askToReadyMs>=50)
      // Nine silent frames, a 200 ms reply delay and 100 ms of leading silence precede the tone.
      assert.ok(row.speechEndToScheduledMs>=600&&row.speechEndToScheduledMs<1800,JSON.stringify(row))
    }
    assert.ok(Math.abs(normal.appEstimateMs-normal.speechEndToScheduledMs)<150)
    assert.equal(quiet.appEstimateMs,'unmeasured')
    for(const row of [deaf,denied,refused,failed,silent]){
      assert.equal(row.outcome,'failed')
      assert.ok(row.reason)
      assert.equal(row.speechEndToScheduledMs,'unmeasured')
      assert.equal(row.appEstimateMs,'unmeasured')
    }
    for(const row of [denied,refused]) assert.equal(row.askToReadyMs,'unmeasured')
    for(const row of [deaf,failed,silent]) assert.ok(Number.isFinite(row.askToReadyMs))
    assert.match(denied.reason,/Microphone unavailable/)
    assert.match(refused.reason,/Voice disconnected/)
    assert.match(deaf.reason,/Timed out/)
    const summary=summarise(rows)
    console.log(JSON.stringify(summary))
    assert.deepEqual([summary.attempted,summary.answered,...metrics.map(key=>summary[key].n)],[7,2,5,2,1])
    console.log('Guided benchmark offline checks passed')
  }finally{await browser?.close();lesson.close()}
}

async function main(){
  const {values}=parseArgs({options:{
    live:{type:'string'},'at-stop':{type:'boolean'},'speech-end-ms':{type:'string'},sessions:{type:'string',default:'10'},
    url:{type:'string',default:'http://127.0.0.1:8765'}
  }})
  if(values.live===undefined) return offline()
  const url=new URL(values.url)
  if(!['127.0.0.1','localhost'].includes(url.hostname)) throw Error('Use a loopback server')
  await live(values.live,{end:Number(values['speech-end-ms']),sessions:Number(values.sessions),atStop:values['at-stop'],url:url.origin})
}
main().catch(error=>{console.error(error);process.exitCode=1})
