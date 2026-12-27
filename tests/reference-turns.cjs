// Browser checks for Step 07B AnswerReferences (turn isolation, runtime validation, responsive layout).
// Starts an ephemeral Vite dev server inside apps/web on a free loopback port. No live API calls.
// Set TURN_SHOTS=<dir> to save screenshots outside Git.
const {chromium}=require('playwright')
const {spawn}=require('node:child_process')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const net=require('node:net')

const webDir=path.resolve(__dirname,'../apps/web')

function getFreePort(){
  return new Promise((resolve,reject)=>{
    const srv=net.createServer()
    srv.unref()
    srv.on('error',reject)
    srv.listen(0,'127.0.0.1',()=>{
      const {port}=srv.address()
      srv.close(()=>resolve(port))
    })
  })
}

async function waitForUrl(url,timeoutMs=20000){
  const start=Date.now()
  while(Date.now()-start<timeoutMs){
    try{
      const res=await fetch(url)
      if(res.ok) return
    }catch{}
    await new Promise(r=>setTimeout(r,200))
  }
  throw new Error('Vite preview server did not become ready: '+url)
}

async function checkNoOverflow(page,label){
  const {scrollWidth,innerWidth}=await page.evaluate(()=>({
    scrollWidth:document.documentElement.scrollWidth,
    innerWidth:window.innerWidth,
  }))
  assert.ok(scrollWidth<=innerWidth,`${label}: horizontal overflow ${scrollWidth} > ${innerWidth}`)
}

async function run(){
  const shotDir=process.env.TURN_SHOTS||''
  if(shotDir) fs.mkdirSync(shotDir,{recursive:true})

  const port=await getFreePort()
  const viteBin=path.join(webDir,'node_modules','vite','bin','vite.js')
  const server=spawn(process.execPath,[viteBin,'--host','127.0.0.1','--port',String(port),'--strictPort'],{
    cwd:webDir,
    stdio:['ignore','pipe','pipe'],
  })
  let serverLog=''
  server.stdout.on('data',d=>{serverLog+=d.toString()})
  server.stderr.on('data',d=>{serverLog+=d.toString()})

  const url=`http://127.0.0.1:${port}/src/references/preview.html`
  let browser
  try{
    await waitForUrl(url)
    browser=await chromium.launch({channel:'chrome'})

    const viewports=[
      {name:'360',width:360,height:844,dpr:1,shoot:true},
      {name:'390',width:390,height:844,dpr:1,shoot:true},
      {name:'1440',width:1440,height:900,dpr:1,shoot:true},
      {name:'200pct-1440',width:720,height:450,dpr:2,shoot:false},
      {name:'200pct-1280',width:640,height:360,dpr:2,shoot:false},
    ]

    for(const vp of viewports){
      const ctx=await browser.newContext({viewport:{width:vp.width,height:vp.height},deviceScaleFactor:vp.dpr})
      const page=await ctx.newPage()
      const errors=[]
      const badRequests=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('request',r=>{
        const ru=r.url()
        if(!ru.startsWith(`http://127.0.0.1:${port}/`)&&!ru.startsWith('data:')) badRequests.push(ru)
      })
      page.setDefaultTimeout(8000)

      await page.goto(url)
      const sim=page.locator('[data-simulator="turns"]')
      const simBtn=name=>sim.getByRole('button',{name,exact:true})
      await sim.waitFor()

      // 1. Initial normal answer renders motion table card collapsed with Synthetic sample badge.
      assert.equal(await sim.locator('.src-ref-item').count(),1)
      const normalSum=await sim.locator('summary').innerText()
      assert.match(normalSum,/Bus stop readings/)
      assert.match(normalSum,/Motion/)
      assert.match(normalSum,/p\. 4/)
      assert.match(normalSum,/Synthetic sample/)
      assert.equal(await sim.locator('details').getAttribute('open'),null)
      await checkNoOverflow(page,`${vp.name} normal collapsed`)

      // Expand motion table and verify line breaks & units are preserved verbatim.
      await sim.locator('summary').focus()
      await page.keyboard.press('Enter')
      await sim.locator('details[open]').waitFor()
      const tableText=await sim.locator('.src-ref-passage').innerText()
      assert.match(tableText,/0 s\s*·\s*0 m/)
      assert.match(tableText,/40 s\s*·\s*40 m \(waiting\)/)
      assert.ok(tableText.includes('\n'),'Expected preserved line breaks in motion table')
      const panelText=await sim.locator('.src-ref-panel').innerText()
      assert.match(panelText,/Synthetic motion pack/)
      if(vp.shoot&&shotDir){
        await page.screenshot({path:path.join(shotDir,`ref07b-${vp.name}-normal.png`),fullPage:false})
      }

      // 2. Interrupt while expanded immediately removes references.
      await simBtn('Interrupt').click()
      assert.equal(await sim.locator('.src-ref').count(),0)
      assert.match(await sim.locator('[data-sim-answer]').innerText(),/Speed becomes 0 m\/s/)
      if(vp.shoot&&shotDir&&vp.name==='390'){
        await page.screenshot({path:path.join(shotDir,`ref07b-${vp.name}-interrupted.png`),fullPage:false})
      }

      // 3. Streaming hides references even though evidence matches the active key.
      await simBtn('Streaming').click()
      assert.equal(await sim.locator('.src-ref').count(),0)

      // 4. Two rapid turns with SAME sourceId ("demo-walk-1"): Turn B resets collapsed & does not steal focus.
      await simBtn('Turn A').click()
      assert.equal(await sim.locator('.src-ref-item').count(),1)
      await sim.locator('summary').click()
      await sim.locator('details[open]').waitFor()
      assert.match(await sim.locator('.src-ref-summary').innerText(),/A walk to the gate/)

      await simBtn('Turn B (same ID)').focus()
      await page.keyboard.press('Enter')
      assert.equal(await sim.locator('.src-ref-item').count(),1)
      assert.equal(await sim.locator('details').getAttribute('open'),null,'Turn B must reset expanded disclosure even with same sourceId')
      assert.match(await sim.locator('.src-ref-summary').innerText(),/Second turn — same sourceId/)
      const focusAfterB=await page.evaluate(()=>document.activeElement?.textContent?.trim())
      assert.equal(focusAfterB,'Turn B (same ID)','New references must not steal focus')

      // 5. Late A evidence delivered after B is strictly ignored.
      await simBtn('Late A evidence').click()
      assert.equal(await sim.locator('.src-ref').count(),0,'Stale Turn A evidence must not render under Turn B')
      assert.match(await sim.locator('[data-sim-answer]').innerText(),/Turn B answer/)
      if(vp.shoot&&shotDir&&vp.name==='1440'){
        await page.screenshot({path:path.join(shotDir,`ref07b-${vp.name}-late-a-ignored.png`),fullPage:false})
      }

      // 6. Retry, End session, New question remove references.
      for(const label of ['Retry','End session','New question']){
        await simBtn('Turn A').click()
        assert.equal(await sim.locator('.src-ref-item').count(),1)
        await simBtn(label).click()
        assert.equal(await sim.locator('.src-ref').count(),0,`${label} must clear references`)
      }

      // 7. Malformed non-array sources -> ordinary answer still renders, zero cards, zero throws.
      await simBtn('Malformed array').click()
      assert.equal(await sim.locator('.src-ref').count(),0)
      assert.match(await sim.locator('[data-sim-answer]').innerText(),/tutor answer still renders cleanly/)

      // 8. Mixed invalid + solution + 1 valid -> only the 1 valid card renders.
      await simBtn('Mixed invalid + valid').click()
      assert.equal(await sim.locator('.src-ref-item').count(),1)
      assert.match(await sim.locator('.src-ref-summary').innerText(),/A walk to the gate/)

      // 9. No evidence -> reply text mentioning "Fake Book, p. 99" cannot produce a card.
      await simBtn('No evidence').click()
      assert.equal(await sim.locator('.src-ref').count(),0)
      assert.match(await sim.locator('[data-sim-answer]').innerText(),/Fake Book, p\. 99/)

      // 10. Expand long Hindi, long token, PDF-only, and text-safety cards -> verify zero overflow.
      await page.locator('[data-case="long-multilingual"] summary').nth(0).click()
      await page.locator('[data-case="long-multilingual"] summary').nth(1).click()
      await page.locator('[data-case="long-token"] summary').click()
      await page.locator('[data-case="pdf-only"] summary').click()
      await page.locator('[data-case="text-only"] summary').click()
      assert.match(await page.locator('[data-case="pdf-only"] summary').innerText(),/PDF p\. 7/)
      assert.equal(await page.locator('[data-case="long-multilingual"] .src-ref-passage').nth(0).getAttribute('lang'),'hi')
      assert.equal(await page.locator('[data-case="text-only"] .src-ref b, [data-case="text-only"] .src-ref img, [data-case="text-only"] .src-ref script').count(),0)
      await checkNoOverflow(page,`${vp.name} all expanded`)

      assert.deepEqual(badRequests,[])
      assert.deepEqual(errors,[])
      console.log(`${vp.name} passed`)
      await ctx.close()
    }

    console.log('AnswerReferences turn-isolation checks passed')
  }catch(err){
    if(serverLog) console.error('Vite log:\n'+serverLog)
    throw err
  }finally{
    await browser?.close()
    server.kill('SIGTERM')
  }
}

run().catch(e=>{console.error(e);process.exitCode=1})
