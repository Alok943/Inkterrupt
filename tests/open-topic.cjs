// Local, synthetic microphone and voice socket. No provider or account required.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {serveLesson,installFakes}=require('./offline-lesson.cjs')

async function check(){
  const server=await serveLesson()
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
  try{
    const page=await browser.newPage({viewport:{width:390,height:844}})
    page.setDefaultTimeout(20000)
    await page.route('**/api/health',r=>r.fulfill({json:{keyPresent:true}}))
    await page.route('**/api/voices',r=>r.fulfill({json:['mohit','kalpit','ishita','ritu']}))
    await page.addInitScript(installFakes,{voice:'reply'})
    await page.goto(server.url)
    await page.getByRole('link',{name:'Ask any topic'}).click()
    await page.getByText('Server ready · Microphone off').waitFor()
    assert.equal(await page.evaluate(()=>window.mic),undefined)
    const level=page.getByLabel('Level')
    assert.equal(await level.inputValue(),'9')
    assert.deepEqual(await level.locator('option').evaluateAll(els=>els.map(el=>el.value)),
      ['6','7','8','9','10','11','12','college'])
    await level.selectOption('college')
    await page.getByText('Start microphone').click()
    await page.locator('[data-phase=listen]').waitFor()
    assert.ok(await level.isDisabled())
    const params=new URL(await page.evaluate(()=>sockets.at(-1).url),server.url).searchParams
    assert.equal(params.get('topic'),'open')
    assert.equal(params.get('level'),'college')
    assert.equal(await page.locator('.live-plot').count(),0)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await page.getByText('End session').click()
    assert.equal(await page.evaluate(()=>mic.readyState),'ended')
    await page.getByRole('link',{name:'Back to motion'}).click()
    await page.getByText('Server ready · Microphone off').waitFor()
    await page.getByText('Start microphone').click()
    await page.locator('.live-plot').waitFor()
    assert.equal(await page.evaluate(()=>sockets.at(-1).url),'/ws?voice=mohit&revision=1')
    await page.getByText('End session').click()
    console.log('Open topic entry, level, mic cleanup and legacy URL passed')
  }finally{await browser.close();server.close()}
}
check().catch(error=>{console.error(error);process.exitCode=1})
