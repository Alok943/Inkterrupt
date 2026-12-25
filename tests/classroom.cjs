// Run with a separate Playwright installation against the Step 02 dev server.
const {chromium}=require('playwright')
async function run(){
  const browser=await chromium.launch({channel:'chrome'})
  try{
    for(const [width,height] of [[1440,900],[390,844]]){
      const page=await browser.newPage({viewport:{width,height}})
      page.setDefaultTimeout(3000)
      const failures=[]
      const check=(ok,label)=>{if(!ok) failures.push(label)}
      const btn=name=>page.getByRole('button',{name,exact:true})
      const cdp=await page.context().newCDPSession(page)
      await cdp.send('Network.enable')
      cdp.on('Network.responseReceived',({response})=>{
        if(response.status>=400){
          if(response.url.endsWith('/favicon.ico')) console.warn('Missing favicon')
          else failures.push(response.url+' '+response.status)
        }
      })
      page.on('pageerror',e=>failures.push(e.message))
      await page.goto((process.env.PREVIEW_ORIGIN||'http://127.0.0.1:5175')+'/classroom-preview.html')
      const keyboard=btn('Show keyboard input')
      const end=btn('End session')
      const input=page.getByLabel('Type a question')
      const restart=btn('Restart preview')
      const confirm=btn('End preview')
      const cancel=btn('Cancel')
      const focused=locator=>locator.evaluate(el=>el===document.activeElement)
      async function fit(){
        const actual=await page.evaluate(()=>document.documentElement.scrollWidth)
        check(actual===width,'document width '+actual)
        for(const control of [end,page.getByRole('button',{name:/keyboard input/})]){
          const box=await control.boundingBox()
          check(box && box.x>=0 && box.x+box.width<=width,'control clipped')
        }
      }
      await keyboard.waitFor()
      await fit()
      const ab=page.getByRole('button',{name:/^Segment AB/})
      // A horizontal SVG line has zero bounding height, but its stroke is clickable.
      const line=page.locator('.dtg-hit-target').nth(1)
      const [x,y]=await line.evaluate(el=>{
        el.scrollIntoView({block:'center'})
        const box=el.getBoundingClientRect()
        return [box.x+box.width/2,box.y+box.height/2]
      })
      await page.mouse.click(x,y)
      check(await ab.getAttribute('aria-pressed')==='true','AB pointer')
      await btn('Interrupt simulated teacher').click()
      check(await ab.getAttribute('aria-pressed')==='true','interrupt lost AB')
      await btn('Mute simulated microphone').click()
      await btn('Unmute simulated microphone').click()
      const bc=page.getByRole('button',{name:/^Segment BC/})
      await bc.press('Enter')
      check(await bc.getAttribute('aria-pressed')==='true','BC keyboard')
      if(await btn('Open lesson plan').isVisible()) await btn('Open lesson plan').click()
      await page.locator('.ic-step-btn').filter({hasText:'Practice'}).click()
      await page.getByText('Rev 2',{exact:true}).waitFor()
      check(await bc.getAttribute('aria-pressed')==='false','Practice retained BC')
      await keyboard.click()
      await input.fill('submitted')
      await input.press('Enter')
      await input.fill('draft')
      await fit()
      await end.click()
      await cancel.waitFor()
      await page.keyboard.press('Shift+Tab')
      check(await focused(confirm),'reverse tab')
      await page.keyboard.press('Tab')
      check(await focused(cancel),'forward tab')
      await page.keyboard.press('Escape')
      await cancel.waitFor({state:'hidden'})
      check(await focused(end) && await input.inputValue()==='draft','cancel restoration')
      await end.click()
      await confirm.click()
      await restart.waitFor()
      check(await focused(restart),'focus after end')
      if(await btn('Open lesson plan').isVisible()) await btn('Open lesson plan').click()
      const distance=page.locator('.ic-step-btn').filter({hasText:'Distance'})
      check(await distance.isDisabled(),'ended navigation')
      await page.keyboard.press('Escape')
      await restart.click()
      await keyboard.click()
      check(await input.inputValue()==='','draft leaked')
      check(await page.getByText('submitted',{exact:true}).count()===0,'history leaked')
      await fit()
      console.log(width,[...new Set(failures)])
      if(failures.length) process.exitCode=1
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
