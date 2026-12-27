const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {installFakes}=require('./offline-lesson.cjs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
  const p=await b.newPage({viewport:{width:360,height:820}})
  await p.addInitScript(installFakes,{voice:'reply'})
  await p.route('**/api/health',r=>r.fulfill({json:{keyPresent:true}}))
  await p.route('**/api/voices',r=>r.fulfill({json:['mohit']}))
  p.setDefaultTimeout(12000)
  const button=name=>p.getByRole('button',{name,exact:true})
  await p.goto((process.env.PILOT_URL||'http://127.0.0.1:8767/')+'?topic=playground&class=10&lang=en&pilot=M10-POL-01&chapter=polynomials')
  const menu=p.getByLabel('Chapter topic')
  await menu.waitFor()
  const values=[1,-2,-2,null,1,4,-7,6,-3]
  for(const [index,value] of values.entries()){
    await p.waitForFunction(n=>document.querySelector('select[aria-label="Chapter topic"]')?.value===String(n),index)
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    if(index===3){
      await button('Play lesson').waitFor()
      for(let i=0;i<3;i++)await button('Next step').click()
      await button('Try the question').click()
      await button('-2, 2').click()
      await p.getByText('New example',{exact:true}).waitFor()
      await p.getByLabel('Lesson answer').fill('3, -3')
      await button('Check').click()
    }else{
      await p.locator('.chapter-work li').first().waitFor()
      if(index===1){
        await p.reload()
        await menu.waitFor()
        assert.equal(await menu.inputValue(),'1')
        await button('हिन्दी').click()
        await button('अगला चरण').click()
        await button('English').click()
        assert.equal(await p.locator('.chapter-work li').count(),2)
      }
      while(await button('Next step').count())await button('Next step').click()
      if(index===0){
        await button('3').click()
        await p.getByText(/Try again ·/).waitFor()
        assert.equal(await button('Next topic').count(),0)
      }
      await button(String(value)).click()
      await p.getByText('Correct',{exact:true}).waitFor()
    }
    if(index===3&&await button('Try unequal roots').count()){
      await button('Try unequal roots').click()
      await p.getByText(/Watch the curve/).waitFor()
    }
    console.log('topic',index+1,'passed')
    if(index!==values.length-1)await button('Next topic').click()
  }
  await p.getByText('Chapter review complete ✓').waitFor()
  await p.getByText('9 / 9 checked').waitFor()
  console.log('Chapter passed with all nine topics, hint, language change, reload, graph and transfer.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
