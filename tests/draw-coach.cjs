// Without arguments this uses a local fake. Two synthetic PCM paths opt into live Sarvam calls.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {serveLesson,installFakes}=require('./offline-lesson.cjs')

async function run(){
  const live=!!process.argv[2]
  if(live&&!process.argv[3]) throw Error('Pass two synthetic 24 kHz mono signed 16-bit PCM files')
  const server=live?null:await serveLesson()
  const url=server?.url||'http://127.0.0.1:8765'
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
  try{
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    await page.addInitScript(installFakes,{live,voice:'reply'})
    page.setDefaultTimeout(live?45000:6500)
    await page.goto(url+'/?lesson=draw')
    const point=(i,m)=>page.getByRole('radiogroup').nth(i).getByRole('radio',{name:m+' metres',exact:true}).click()
    const button=name=>page.getByRole('button',{name,exact:true}).click()
    const ask=async()=>{
      await page.locator('.coach-ask').click()
      await page.locator('[data-phase=listen]').waitFor()
    }
    async function speak(index){
      if(live){
        await page.evaluate(b64=>{
          const pcm=new Int16Array(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)).buffer)
          window.speak(Float32Array.from(pcm,n=>n/32768),24000,pcm.length/24000)
        },fs.readFileSync(process.argv[index+2]).toString('base64'))
      }else{
        await page.evaluate(()=>{
          const ws=sockets.at(-1)
          ws.turn++
          ws.emit('question','Explain my line')
          ws.emit('drawFocus','second')
          ws.emit('text','Your second interval')
          ws.emit('audio',btoa('ab'.repeat(48000)))
          ws.emit('complete',true)
        })
      }
      await page.locator('[data-phase=speaking]').waitFor()
      await page.locator('.coach-focus').getByText(/Waiting interval/).waitFor()
      assert.equal(await page.locator('[data-mark=focus]').getAttribute('x1'),'50')
      assert.equal(await page.locator('[data-mark=focus]').getAttribute('y2'),index===0?'80':'40')
      assert.equal(await page.locator('[data-mark=matched]').count(),1)
      console.log(await page.locator('.coach-transcript').innerText())
      if(!live) assert.equal(await page.evaluate(()=>sockets.at(-1).played),undefined)
      if(live||index===1){
        await page.locator('[data-phase=listen]').waitFor()
        assert.equal(await page.locator('.coach-segment').count(),0)
        if(!live) assert.equal(await page.evaluate(()=>sockets.at(-1).played),1)
      }
    }
    await point(0,40)
    await point(1,0)
    assert.equal(await page.locator('.coach-ask').count(),0)
    await button('Check graph')
    await button('Hear feedback')
    await ask()
    assert.ok(await page.evaluate(()=>getTrack().paused))
    await speak(0)
    if(live&&process.argv[4]){
      // Optional follow-up about the same line in the first session.
      const pcm=fs.readFileSync(process.argv[4]).toString('base64')
      await page.evaluate(b64=>{
        const data=new Int16Array(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)).buffer)
        window.speak(Float32Array.from(data,n=>n/32768),24000,data.length/24000)
      },pcm)
      await page.locator('[data-phase=speaking]').waitFor()
      await page.locator('[data-phase=listen]').waitFor()
      console.log('Follow-up',await page.locator('.coach-transcript').innerText())
    }
    await point(1,40)
    assert.equal(await page.evaluate(()=>mic.readyState),'ended')
    assert.equal(await page.locator('.coach-segment').count(),0)
    await button('Check graph')
    await ask()
    if(!live){
      const params=new URL(await page.evaluate(()=>sockets.at(-1).url),url).searchParams
      assert.equal(params.get('plot'),'40,40')
      assert.equal(params.get('original'),'40,0')
    }
    await speak(1)
    await button('End Q&A')
    assert.equal(await page.evaluate(()=>mic.readyState),'ended')
    if(!live){
      await page.evaluate(()=>{window.holdPermission=true})
      await page.locator('.coach-ask').click()
      await page.waitForFunction(()=>window.allowMic)
      await button('New attempt')
      await page.evaluate(()=>allowMic())
      await page.waitForTimeout(250)
      assert.equal(await page.evaluate(()=>mic.readyState),'ended')
      assert.equal(await page.evaluate(()=>sockets.length),2)
    }
    assert.deepEqual(errors,[])
    console.log('Drawing voice checks passed')
  }finally{await browser.close();server?.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
