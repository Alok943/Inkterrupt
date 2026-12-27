// Isolated browser test for SourceReferences component preview.
// Starts an ephemeral Vite dev server inside apps/web on a free loopback port.
// Set REF_SHOTS=<dir> to save 390px and 1440px screenshots.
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

async function run(){
  const shotDir=process.env.REF_SHOTS||''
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

    for(const vp of [{width:390,height:844},{width:1440,height:900}]){
      const page=await browser.newPage({viewport:vp})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('dialog',d=>{errors.push('unexpected dialog: '+d.message());void d.dismiss()})
      page.setDefaultTimeout(8000)

      await page.goto(url)
      await page.locator('[data-case="single"] summary').waitFor()

      // 1. Empty & solution-only render nothing.
      assert.equal(await page.locator('[data-case="empty"] .src-ref').count(),0)
      assert.equal(await page.locator('[data-case="solution-only"] .src-ref').count(),0)

      // 2. Single source: summary shows title, chapter, page and synthetic badge; edition lives in panel.
      const single=page.locator('[data-case="single"]')
      assert.equal(await single.locator('.src-ref-item').count(),1)
      const singleSum=await single.locator('summary').innerText()
      assert.match(singleSum,/A walk to the gate/)
      assert.match(singleSum,/Motion/)
      assert.match(singleSum,/p\. 1/)
      assert.match(singleSum,/Synthetic sample/)
      assert.doesNotMatch(singleSum,/NCERT|verified/i)
      assert.equal(await single.locator('details').getAttribute('open'),null)
      assert.equal(await single.locator('a').count(),0)

      // Keyboard open/close + visible focus ring
      const sum=single.locator('summary')
      await sum.focus()
      const outline=await sum.evaluate(el=>parseFloat(getComputedStyle(el).outlineWidth))
      assert.ok(outline>=2,`expected visible focus outline at ${vp.width}px, got ${outline}`)
      await page.keyboard.press('Enter')
      await single.locator('details[open]').waitFor()
      const expandedText=await single.locator('.src-ref-panel').innerText()
      assert.match(expandedText,/Synthetic demo/)
      assert.match(expandedText,/Section:\s*Waiting/)
      assert.match(expandedText,/A student walks 25 metres and waits at the gate for ten seconds\./)
      assert.equal(await single.locator('.src-ref-passage').getAttribute('lang'),'en')
      assert.doesNotMatch(expandedText,/NCERT/)

      // Space closes it cleanly
      await page.keyboard.press('Space')
      await single.locator('details:not([open])').waitFor()

      // 3. Duplicate IDs & empty entry filtered down to 1.
      assert.equal(await page.locator('[data-case="duplicate"] .src-ref-item').count(),1)

      // 4. Two eligible sources both render.
      assert.equal(await page.locator('[data-case="two"] .src-ref-item').count(),2)

      // 5. Solution hidden; only explanation renders.
      const sol=page.locator('[data-case="solution"]')
      assert.equal(await sol.locator('.src-ref-item').count(),1)
      assert.doesNotMatch(await sol.innerText(),/Hidden solution text|Teacher answer key/)

      // 6. Unknown printed page explicitly labelled PDF p. 7 and omits blank section.
      const pdfOnly=page.locator('[data-case="pdf-only"]')
      assert.match(await pdfOnly.locator('summary').innerText(),/PDF p\. 7/)
      await pdfOnly.locator('summary').click()
      assert.equal(await pdfOnly.locator('.src-ref-section').count(),0)

      // 7. Long Hindi & English passages expand with lang="hi"/"en" and zero overflow.
      const multi=page.locator('[data-case="long-multilingual"]')
      assert.equal(await multi.locator('.src-ref-item').count(),2)
      await multi.locator('summary').nth(0).click()
      await multi.locator('summary').nth(1).click()
      assert.equal(await multi.locator('.src-ref-passage').nth(0).getAttribute('lang'),'hi')
      assert.equal(await multi.locator('.src-ref-passage').nth(1).getAttribute('lang'),'en')

      // 8. Plain-text safety (no injected <b> or <img> or <script>).
      const safe=page.locator('[data-case="text-only"]')
      await safe.locator('summary').click()
      assert.equal(await safe.locator('.src-ref img, .src-ref script, .src-ref b').count(),0)
      assert.match(await safe.locator('.src-ref-passage').innerText(),/<b>bold<\/b>/)

      // 9. Zero horizontal overflow across the whole page.
      const {scrollWidth,innerWidth}=await page.evaluate(()=>({
        scrollWidth:document.documentElement.scrollWidth,
        innerWidth:window.innerWidth,
      }))
      assert.ok(scrollWidth<=innerWidth,`${vp.width}px horizontal overflow: ${scrollWidth} > ${innerWidth}`)

      // 10. Expand single source for screenshot review alongside others.
      await single.locator('summary').click()
      await single.locator('details[open]').waitFor()
      if(shotDir){
        await page.screenshot({path:path.join(shotDir,`ref-${vp.width}-top.png`),fullPage:false})
        await page.screenshot({path:path.join(shotDir,`ref-${vp.width}-full.png`),fullPage:true})
      }

      assert.deepEqual(errors,[])
      console.log(`${vp.width}px passed`)
      await page.close()
    }

    console.log('SourceReferences checks passed')
  }catch(err){
    if(serverLog) console.error('Vite log:\n'+serverLog)
    throw err
  }finally{
    await browser?.close()
    server.kill('SIGTERM')
  }
}

run().catch(e=>{console.error(e);process.exitCode=1})
