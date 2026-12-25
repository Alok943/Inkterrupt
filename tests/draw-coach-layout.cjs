// Layout & styling regression check for Step 06 (.draw-coach, .coach-segment, .coach-focus).
// Uses offline serveLesson() / installFakes from tests/offline-lesson.cjs (no external calls).
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const {serveLesson,installFakes}=require('./offline-lesson.cjs')

const VIEWPORTS=[
  {name:'390',width:390,height:844,dpr:1,shoot:true},
  {name:'768',width:768,height:1024,dpr:1,shoot:true},
  {name:'1440',width:1440,height:900,dpr:1,shoot:true},
  {name:'720x450',width:720,height:450,dpr:2,shoot:true},
]

const LONG_Q='Yahaan 20 se 40 second ke beech distance 40 se 0 kyun ja raha hai, jabki cyclist toh sirf wait kar rahi thi?'
const LONG_A='Bahut achha sawaal! Speed zero hone ka matlab hai ki wheels ghoomna band ho gaye, par pehle se tay ki gayi cumulative distance 40 m hi rehti hai — woh wapas zero nahi hoti.'

async function checkTargets(page,label){
  const res=await page.evaluate(()=>{
    const inputs=[...document.querySelectorAll('.draw-column input')]
    const rects=inputs.map(el=>el.getBoundingClientRect())
    let overlap=false
    for(let i=0;i<rects.length;i++) for(let j=i+1;j<rects.length;j++){
      const a=rects[i],b=rects[j]
      if(a.left<b.right-0.5&&a.right>b.left+0.5&&a.top<b.bottom-0.5&&a.bottom>b.top+0.5) overlap=true
    }
    return {
      count:rects.length,
      minW:Math.min(...rects.map(r=>r.width)),
      minH:Math.min(...rects.map(r=>r.height)),
      overlap,
      centers:rects.map(r=>[Math.round((r.left+r.width/2)*10)/10,Math.round((r.top+r.height/2)*10)/10]),
    }
  })
  assert.equal(res.count,10,`${label}: expected 10 targets`)
  assert.ok(res.minW>=44&&res.minH>=44,`${label}: target smaller than 44x44 (${res.minW}x${res.minH})`)
  assert.equal(res.overlap,false,`${label}: overlapping targets`)
  return res.centers
}

async function checkNoOverflow(page,label){
  const {scrollWidth,innerWidth}=await page.evaluate(()=>({
    scrollWidth:document.documentElement.scrollWidth,
    innerWidth:window.innerWidth,
  }))
  assert.ok(scrollWidth<=innerWidth,`${label}: overflow ${scrollWidth} > ${innerWidth}`)
}

async function checkFocusLabelClear(page,label){
  const clear=await page.evaluate(()=>{
    const lbl=document.querySelector('.coach-focus')
    if(!lbl) return false
    const lr=lbl.getBoundingClientRect()
    const targets=[...document.querySelectorAll('.draw-column input')].map(el=>el.getBoundingClientRect())
    return targets.every(tr=>lr.top>=tr.bottom-0.5||lr.bottom<=tr.top+0.5||lr.left>=tr.right-0.5||lr.right<=tr.left+0.5)
  })
  assert.equal(clear,true,`${label}: .coach-focus overlaps a radio target`)
}

async function run(){
  const shotDir=process.env.COACH_SHOTS||''
  if(shotDir) fs.mkdirSync(shotDir,{recursive:true})
  const server=await serveLesson(1.5)
  let browser
  try{
    browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})

    for(const vp of VIEWPORTS){
      const ctx=await browser.newContext({viewport:{width:vp.width,height:vp.height},deviceScaleFactor:vp.dpr})
      const page=await ctx.newPage()
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(12000)
      await page.addInitScript(installFakes,{voice:'reply'})
      await page.goto(server.url+'/?lesson=draw')

      const point=(i,m)=>page.getByRole('radiogroup').nth(i).getByRole('radio',{name:m+' metres',exact:true})
      const btn=name=>page.getByRole('button',{name,exact:true})

      // Before Check graph: coach UI is absent.
      assert.equal(await page.locator('.draw-coach').count(),0)
      const baseCenters=await checkTargets(page,`${vp.name} initial`)

      // Choose 40 then 0 -> Check graph -> idle coach UI appears.
      await point(0,40).click()
      await point(1,0).click()
      await btn('Check graph').click()
      const coach=page.locator('.draw-coach')
      await coach.waitFor()
      assert.equal(await coach.getAttribute('data-live'),'false')
      await checkNoOverflow(page,`${vp.name} idle`)
      const idleCenters=await checkTargets(page,`${vp.name} idle`)
      const focusBoxIdle=await page.locator('.coach-focus').boundingBox()
      assert.ok(focusBoxIdle.height>=28,`${vp.name}: .coach-focus should reserve height to avoid shift`)

      // Keyboard focus ring visible on .coach-ask
      await page.locator('.coach-ask').focus()
      const askOutline=await page.locator('.coach-ask').evaluate(el=>parseFloat(getComputedStyle(el).outlineWidth))
      assert.ok(askOutline>=2,`${vp.name}: missing focus ring on .coach-ask`)

      if(vp.shoot&&shotDir){
        await page.screenshot({path:path.join(shotDir,`step06-${vp.name}-idle.png`),fullPage:vp.name!=='720x450'})
      }

      // Ask -> speaking with drawFocus="second" and long Hindi/English transcript.
      await page.locator('.coach-ask').click()
      await page.locator('[data-phase=listen]').waitFor()
      assert.equal(await coach.getAttribute('data-live'),'true')
      await page.evaluate(({q,a})=>{
        const ws=sockets.at(-1)
        ws.turn++
        ws.emit('question',q)
        ws.emit('drawFocus','second')
        ws.emit('text',a)
        ws.emit('audio',btoa('ab'.repeat(48000)))
        ws.emit('complete',true)
      },{q:LONG_Q,a:LONG_A})

      await page.locator('[data-phase=speaking]').waitFor()
      await page.locator('.coach-focus').getByText(/Waiting interval/).waitFor()
      assert.equal(await page.locator('[data-mark=focus]').count(),1)
      assert.equal(await page.locator('[data-mark=matched]').count(),1)
      await checkNoOverflow(page,`${vp.name} speaking`)
      await checkFocusLabelClear(page,`${vp.name} speaking`)

      // Confirm targets did not shift horizontally (allow vertical scroll delta on narrow pages).
      const liveCenters=await checkTargets(page,`${vp.name} speaking`)
      const dxMax=Math.max(...liveCenters.map((c,i)=>Math.abs(c[0]-idleCenters[i][0])))
      assert.ok(dxMax<1,`${vp.name}: radio target x shifted by ${dxMax}px`)

      // Confirm End Q&A sits above the transcript.
      const endBox=await page.locator('.coach-end').boundingBox()
      const txBox=await page.locator('.coach-transcript').boundingBox()
      assert.ok(endBox.y+endBox.height<=txBox.y+2,`${vp.name}: End Q&A should sit above transcript`)

      // Check focus ring on .coach-end
      await page.locator('.coach-end').focus()
      const endOutline=await page.locator('.coach-end').evaluate(el=>parseFloat(getComputedStyle(el).outlineWidth))
      assert.ok(endOutline>=2,`${vp.name}: missing focus ring on .coach-end`)

      // Check TurnPanel icon sizing is not stretched.
      const iconBox=await page.locator('.draw-coach .turn-icon svg').boundingBox()
      assert.ok(iconBox.width<=24&&iconBox.height<=24,`${vp.name}: turn icon SVG oversized (${iconBox.width}x${iconBox.height})`)

      if(vp.shoot&&shotDir){
        await page.screenshot({path:path.join(shotDir,`step06-${vp.name}-speaking.png`),fullPage:vp.name!=='720x450'})
      }

      // Edit point -> closes Q&A, removes highlights, keeps graph usable.
      await point(1,40).click()
      assert.equal(await page.locator('.coach-segment').count(),0)
      assert.equal(await page.locator('.draw-coach').count(),0)
      await checkNoOverflow(page,`${vp.name} edit`)

      // Re-check -> retry / End Q&A path.
      await btn('Check graph').click()
      await page.locator('.coach-ask').waitFor()
      await page.locator('.coach-ask').click()
      await page.locator('[data-phase=listen]').waitFor()
      await page.locator('.coach-end').click()
      assert.equal(await coach.getAttribute('data-live'),'false')
      await checkNoOverflow(page,`${vp.name} ended`)

      assert.deepEqual(baseCenters.length,10)
      assert.deepEqual(errors,[])
      console.log(`${vp.name} passed`)
      await ctx.close()
    }

    // Denial state check at 390x844
    {
      const ctx=await browser.newContext({viewport:{width:390,height:844}})
      const page=await ctx.newPage()
      await page.addInitScript(installFakes,{voice:'reply',denied:true})
      await page.goto(server.url+'/?lesson=draw')
      await page.getByRole('radiogroup').nth(0).getByRole('radio',{name:'40 metres',exact:true}).click()
      await page.getByRole('radiogroup').nth(1).getByRole('radio',{name:'0 metres',exact:true}).click()
      await page.getByRole('button',{name:'Check graph',exact:true}).click()
      await page.locator('.coach-ask').click()
      const alert=page.locator('.coach-note[role="alert"]')
      await alert.waitFor()
      assert.match(await alert.innerText(),/Microphone/i)
      await checkNoOverflow(page,'390 denied')
      if(shotDir){
        await page.screenshot({path:path.join(shotDir,'step06-390-denied.png'),fullPage:true})
      }
      console.log('390 denied state passed')
      await ctx.close()
    }

    console.log('Step 06 coach layout checks passed')
  }finally{await browser?.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
