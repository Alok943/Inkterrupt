const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=process.argv[2]||'http://127.0.0.1:8790/'
;(async()=>{const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
for (let t of ['field','orbit','play']){
const p=await b.newPage({viewport:{width:390,height:844}})
p.setDefaultTimeout(20000)
const go=async url=>{await p.goto(base+'?'+url);await p.waitForSelector('.studio.'+t+' > .mast .pick')}
const click=async s=>p.locator(s).first().click()
await go('lesson=mixtures&theme='+t)
await click('.filter-choices button')
for(let key of ['salt','paper','sand']){await click('[data-target="'+key+'"]');assert.equal(await p.locator('.paths button[aria-pressed=true]').count(),1)}
await click('.filter-result button')
await go('lesson=motion')
for(let j=0;j<4;j++)await p.getByRole('button',{name:/\+5 seconds/}).click()
await p.locator('.choice-group button').first().click()
await go('lesson=draw')
for(const el of await p.locator('input[aria-label="40 metres"]').all())await el.check()
await click('.draw-actions button')
await p.waitForSelector('.draw-help.is-correct')
await go('page=lessons')
for(let [i,q] of ['electricity=ohms-law','chem=3','part=1'].entries()){
await click('.entry a[href*="'+q+'"]')
await click('.rx-go')
await p.waitForFunction(()=>document.querySelector('.rx-page audio')?.currentTime>0)
await p.getByRole('button',{name:'Pause',exact:true}).click()
await click('.pick')
const other=t==='orbit'?'field':'orbit'
await click('.choices .sample.'+other)
await p.waitForSelector('.studio.'+other+' .rx-page')
await click('.pick')
await click('.choices .sample.'+t)
assert.ok(await p.getByRole('button',{name:'Resume'}).count())
await p.getByRole('button',{name:'Resume'}).click()
for(let j=0;j<27;j++){
if(i===2&&await p.locator('.rx-options button').count()){await click('.rx-options button');assert.ok(await p.locator('.rx-feedback').count());break}
if(i<2&&await p.locator('input[type=range]').count()){
let read=p.locator('.sx-readout'), prev=await read.innerText()
await p.locator('input[type=range]').first().press('ArrowRight')
assert.notEqual(await read.innerText(),prev);await click('text=Reset controls');assert.equal(await read.innerText(),prev);break}
assert.ok(j<26)
await click('.rx-foot .rx-solid')}
await go('page=lessons')
}
console.log('passed',t);await p.close()
}
}finally{await b.close()}})()
