const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {serveLesson}=require('./offline-lesson.cjs')

async function run(){
  const server=await serveLesson()
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
  try{
    for(const width of [1280,360]){
      const page=await browser.newPage({viewport:{width,height:800}})
      page.setDefaultTimeout(3500)
      await page.goto(server.url+'/?lesson=draw')
      const select=page.locator('.practice-language')
      const point=(i,m)=>page.getByRole('radiogroup').nth(i).getByRole('radio').nth(m/20).click()
      const check=()=>page.locator('.draw-actions button').first().click()
      const shot=async name=>{
        if(width===1280&&process.env.PRACTICE_FRAMES){
          await page.waitForTimeout(350)
          await page.screenshot({path:process.env.PRACTICE_FRAMES+'/'+name+'.png'})
        }
      }
      await select.waitFor()
      await shot('intro')
      await point(0,40)
      await shot('first')
      await point(1,0)
      await shot('wrong')
      await check()
      await shot('reset')
      const codes=['hi','bn','mr','gu','pa','ta','te','kn','ml','or']
      const messages=new Set()
      for(const code of codes){
        await select.selectOption(code)
        assert.equal(await page.locator('main').getAttribute('lang'),code)
        const hint=page.locator('.draw-help p').first()
        messages.add(await hint.innerText())
        if(code==='hi') await shot('hindi')
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),code+' '+width)
        await point(1,40)
        await check()
        await page.locator('.draw-help.is-correct .draw-comparison').waitFor()
        assert.match(await hint.innerText(),/40/)
        if(code==='hi') await shot('fixed')
        if(code==='ta') await shot('tamil')
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),code+' '+width)
        await point(1,0)
        await check()
      }
      assert.equal(messages.size,10)
      await select.selectOption('en')
      await point(1,40)
      await shot('move')
      await check()
      await shot('correct')
      await page.close()
      console.log(width,'passed')
    }
  }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exit(1)})
