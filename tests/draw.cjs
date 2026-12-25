const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.DRAW_URL||'http://127.0.0.1:8765/?lesson=draw'
async function test(){
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
  try{
    for(const width of [390,768,1440]){
      const page=await browser.newPage({viewport:{width,height:844},hasTouch:width===390})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(5000)
      const btn=name=>page.getByRole('button',{name,exact:true})
      const point=(i,m)=>page.getByRole('radiogroup').nth(i).getByRole('radio',{name:m+' metres',exact:true})
      await page.goto(url)
      await btn('Check graph').waitFor()
      assert.ok(await btn('Check graph').isDisabled())
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await point(0,0).focus()
      await page.keyboard.press('ArrowRight')
      assert.ok(await point(0,20).isChecked())
      assert.ok(await btn('Check graph').isDisabled())
      await btn('Clear points').click()
      if(width===390){
        await point(0,40).tap()
        await point(1,0).tap()
      }else{
        await point(0,40).click()
        await point(1,0).click()
      }
      await btn('Check graph').click()
      await page.getByText(/back to 0 m/).waitFor()
      if(process.env.DRAW_SCREEN) await page.screenshot({path:process.env.DRAW_SCREEN+width+'.png',fullPage:true})
      if(process.env.DRAW_AUDIO){
        await btn('Hear feedback').click()
        await page.getByText('Mohit is speaking').waitFor()
      }
      await point(1,40).click()
      await page.getByText('Hinglish · Mic off').waitFor()
      await btn('Check graph').click()
      await page.getByText(/First check · 40 m → 0 m/).waitFor()
      await btn('New attempt').click()
      if(width===1440){
        for(const a of [0,20,40,60,80]) for(const b of [0,20,40,60,80]){
          await point(0,a).click()
          await point(1,b).click()
          await btn('Check graph').click()
          const expected=a===60?/earlier ride/:a!==40?/Read the first/:b===0?/back to 0 m/:b===20?/slopes down/:b===40?/speed changed/:/keeps rising/
          await page.getByText(expected).waitFor()
          assert.ok(await btn('Check graph').isDisabled())
          await btn(a===40&&b===40?'New attempt':'Clear points').click()
        }
      }
      await page.route('**/intro.wav',route=>route.abort())
      await btn('Hear the task').click()
      await page.getByText(/Audio unavailable/).waitFor()
      assert.deepEqual(errors,[])
      console.log(width,'passed')
      await page.close()
    }
  }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
