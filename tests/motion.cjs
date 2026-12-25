// Requires a built lab on loopback. Uses no microphone or cloud inference.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:width===390?844:900},reducedMotion:width===390?'reduce':'no-preference'})
   const requests=[],errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:8765/')||r.url().includes('/api/')) requests.push(r.url())})
   page.on('websocket',ws=>requests.push(ws.url()))
   await page.goto('http://127.0.0.1:8765/?lesson=motion')
   const btn=name=>page.getByRole('button',{name,exact:true})
   const read=()=>page.locator('.motion-readings b').allTextContents()
   async function step(n){for(let i=0;i<n;i++)await btn('+5 seconds').press('Enter')}
   const fit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
   await btn('Reset').waitFor()
   await fit()
   if(width===1440){
    await btn('Start ride').click()
    await btn('Pause').click()
    const paused=await read()
    await page.waitForTimeout(250)
    assert.deepEqual(await read(),paused)
    await btn('Resume').click()
    await btn('Falls').waitFor({timeout:10000})
   }else{
    assert.equal(await btn('Start ride').count(),0)
    await step(4)
   }
   assert.deepEqual(await read(),['20.0 s','60.0 m'])
   assert(await btn('+5 seconds').isDisabled())
   assert.equal(await page.locator('.trace').getByText('B',{exact:true}).count(),0)
   await fit()
   if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'/'+width+'.png',fullPage:true})
   await btn('Rises').click()
   await step(2)
   assert.deepEqual(await read(),['30.0 s','60.0 m'])
   await step(2)
   assert.deepEqual(await read(),['40.0 s','60.0 m'])
   await btn('12 m/s').click()
   await page.getByText(/Use the extra distance/).waitFor()
   await fit()
   await btn('Try again').click()
   assert.deepEqual(await read(),['0.0 s','0.0 m'])
   await step(2)
   assert.deepEqual(await read(),['10.0 s','30.0 m'])
   await step(2)
   await btn('Stays flat').click()
   await step(4)
   await btn('3 m/s').click()
   await page.getByText(/Correct on the new case/).waitFor()
   assert.deepEqual(requests,[])
   assert.deepEqual(errors,[])
   console.log(width,'passed')
   await page.close()
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
