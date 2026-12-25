// Offline handoff test for Step 05. Build apps/web first, then run: node tests/draw-handoff.cjs
// Set HANDOFF_SHOTS=<dir> to save mobile/desktop screenshots of the transition and drawing states.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const {serveLesson,installFakes}=require('./offline-lesson.cjs')

async function run(){
  const shotDir=process.env.HANDOFF_SHOTS||''
  if(shotDir) fs.mkdirSync(shotDir,{recursive:true})
  const lesson=await serveLesson(1.2)
  let browser
  try{
    browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})

    // 1. Silent mode: Draw her ride link appears immediately after any answer (0, 3, 12 m/s).
    for(const choice of ['0 m/s','3 m/s','12 m/s']){
      const page=await (await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'})).newPage()
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.goto(lesson.url+'/?lesson=motion')
      const btn=name=>page.getByRole('button',{name,exact:true})
      for(let i=0;i<4;i++) await btn('+5 seconds').click()
      await btn('Stays flat').click()
      for(let i=0;i<4;i++) await btn('+5 seconds').click()
      await btn(choice).click()
      const link=page.getByRole('link',{name:'Draw her ride →',exact:true})
      await link.waitFor()
      assert.equal(await link.getAttribute('href'),'/?lesson=draw')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      if(choice==='3 m/s'){
        await link.click()
        await page.getByRole('heading',{name:'Draw her ride'}).waitFor()
        assert.equal(new URL(page.url()).search,'?lesson=draw')
        assert.ok(await btn('Check graph').isDisabled())
        await page.getByText('Hinglish · Mic off').waitFor()
      }
      assert.deepEqual(errors,[])
      await page.context().close()
    }
    console.log('silent handoff (0, 3, 12 m/s) passed')

    // 2. Guided mode: blocked while Mohit speaks or live Q&A runs; allowed after completion or audio error.
    for(const choice of ['0 m/s','3 m/s','12 m/s']){
      const page=await (await browser.newContext({viewport:{width:390,height:844}})).newPage()
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(12000)
      await page.addInitScript(installFakes,{voice:'reply'})
      await page.goto(lesson.url+'/?lesson=guided')
      const btn=name=>page.getByRole('button',{name,exact:true})
      await btn('Start lesson').click()
      await btn('Falls').click()
      await btn(choice).click()

      // Immediately unavailable while feedback clip plays; focus stays on Try again.
      const blocked=page.locator('.draw-handoff-link.is-disabled')
      await blocked.waitFor()
      assert.equal(await blocked.getAttribute('aria-disabled'),'true')
      assert.equal(await page.getByRole('link',{name:'Draw her ride →',exact:true}).count(),0)
      await page.getByText('Available when Mohit finishes speaking.').waitFor()
      assert.equal(await page.evaluate(()=>document.activeElement?.textContent?.trim()),'Try again')

      if(choice==='3 m/s'){
        // Enter live Q&A during feedback -> stays blocked until Q&A and audio finish.
        await btn('Ask Mohit · Use mic').click()
        await page.locator('[data-phase=listen]').waitFor()
        await page.getByText('Finish live Q&A to continue to drawing.').waitFor()
        assert.equal(await page.getByRole('link',{name:'Draw her ride →',exact:true}).count(),0)
        await btn('End Q&A and resume').click()
      }

      const link=page.getByRole('link',{name:'Draw her ride →',exact:true})
      await link.waitFor()
      assert.equal(await link.getAttribute('href'),'/?lesson=draw')
      if(choice==='3 m/s'&&shotDir){
        await page.screenshot({path:path.join(shotDir,'step05-390-transition.png'),fullPage:true})
      }
      assert.deepEqual(errors,[])
      await page.context().close()
    }
    console.log('guided handoff (0, 3, 12 m/s + live Q&A) passed')

    // 3. Guided audio failure during feedback still allows progression.
    {
      const page=await (await browser.newContext({viewport:{width:390,height:844}})).newPage()
      await page.addInitScript(installFakes,{voice:'reply'})
      await page.route('**/zero.wav',route=>route.abort())
      await page.goto(lesson.url+'/?lesson=guided')
      const btn=name=>page.getByRole('button',{name,exact:true})
      await btn('Start lesson').click()
      await btn('Falls').click()
      await btn('0 m/s').click()
      await page.getByText(/Audio unavailable/).waitFor()
      const link=page.getByRole('link',{name:'Draw her ride →',exact:true})
      await link.waitFor()
      assert.equal(await link.getAttribute('href'),'/?lesson=draw')
      await page.context().close()
    }
    console.log('guided audio-error progression passed')

    // 4. Desktop transition + wrong/corrected drawing screenshots + 768 & 200% zoom checks.
    for(const vp of [
      {name:'390',width:390,height:844,dpr:1,shootDraw:true},
      {name:'768',width:768,height:1024,dpr:1,shootDraw:false},
      {name:'1440',width:1440,height:900,dpr:1,shootDraw:true},
      {name:'200pct-1440',width:720,height:450,dpr:2,shootDraw:false},
      {name:'200pct-1280',width:640,height:360,dpr:2,shootDraw:false},
    ]){
      const page=await (await browser.newContext({viewport:{width:vp.width,height:vp.height},deviceScaleFactor:vp.dpr})).newPage()
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(12000)
      await page.addInitScript(installFakes,{voice:'reply'})

      if(vp.name==='1440'&&shotDir){
        await page.goto(lesson.url+'/?lesson=guided')
        await page.getByRole('button',{name:'Start lesson',exact:true}).click()
        await page.getByRole('button',{name:'Falls',exact:true}).click()
        await page.getByRole('button',{name:'3 m/s',exact:true}).click()
        await page.getByRole('link',{name:'Draw her ride →',exact:true}).waitFor()
        await page.screenshot({path:path.join(shotDir,'step05-1440-transition.png'),fullPage:false})
      }

      await page.goto(lesson.url+'/?lesson=draw')
      const btn=name=>page.getByRole('button',{name,exact:true})
      const point=(i,m)=>page.getByRole('radiogroup').nth(i).getByRole('radio',{name:m+' metres',exact:true})
      await btn('Check graph').waitFor()
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${vp.name} draw overflow`)

      // Verify every target is >= 44x44 CSS px and no two targets overlap.
      const geometry=await page.evaluate(()=>{
        const inputs=[...document.querySelectorAll('.draw-column input')]
        const rects=inputs.map(el=>el.getBoundingClientRect())
        const minW=Math.min(...rects.map(r=>r.width))
        const minH=Math.min(...rects.map(r=>r.height))
        let overlap=false
        for(let i=0;i<rects.length;i++) for(let j=i+1;j<rects.length;j++){
          const a=rects[i],b=rects[j]
          if(a.left<b.right-0.5&&a.right>b.left+0.5&&a.top<b.bottom-0.5&&a.bottom>b.top+0.5) overlap=true
        }
        return {minW,minH,overlap,count:rects.length}
      })
      assert.equal(geometry.count,10)
      assert.ok(geometry.minW>=44&&geometry.minH>=44,`${vp.name} target too small: ${JSON.stringify(geometry)}`)
      assert.equal(geometry.overlap,false,`${vp.name} targets overlap`)

      // Check SVG polyline vertex alignment against checked radio centers.
      await point(0,40).click()
      await point(1,0).click()
      await btn('Check graph').click()
      await page.getByText(/back to 0 m/).waitFor()
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${vp.name} wrong overflow`)
      const align=await page.evaluate(()=>{
        const svg=document.querySelector('.draw-plot svg')
        const poly=svg.querySelector('polyline')
        const pts=poly.getAttribute('points').trim().split(' ').map(s=>s.split(',').map(Number))
        const sr=svg.getBoundingClientRect()
        const toScreen=([x,y])=>[sr.left+x/100*sr.width,sr.top+y/80*sr.height]
        const [p1x,p1y]=toScreen(pts[1]),[p2x,p2y]=toScreen(pts[2])
        const c1=document.querySelectorAll('.draw-column')[0].querySelector('input:checked').getBoundingClientRect()
        const c2=document.querySelectorAll('.draw-column')[1].querySelector('input:checked').getBoundingClientRect()
        return {
          d1:Math.hypot(p1x-(c1.left+c1.width/2),p1y-(c1.top+c1.height/2)),
          d2:Math.hypot(p2x-(c2.left+c2.width/2),p2y-(c2.top+c2.height/2)),
        }
      })
      assert.ok(align.d1<1.5&&align.d2<1.5,`${vp.name} dot/line misalignment: ${JSON.stringify(align)}`)
      if(vp.shootDraw&&shotDir){
        await page.screenshot({path:path.join(shotDir,`step05-${vp.name}-wrong.png`),fullPage:vp.name==='390'})
      }

      await point(1,40).click()
      await btn('Check graph').click()
      await page.getByText(/First check · 40 m → 0 m/).waitFor()
      if(vp.shootDraw&&shotDir){
        await page.screenshot({path:path.join(shotDir,`step05-${vp.name}-corrected.png`),fullPage:vp.name==='390'})
      }
      assert.deepEqual(errors,[])
      console.log(vp.name,'geometry/alignment/overflow passed',align)
      await page.context().close()
    }
    console.log('Draw handoff passed')
  }finally{await browser?.close();lesson.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
