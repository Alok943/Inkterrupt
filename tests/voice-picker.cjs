// Run from the project root against a built lab. No provider or microphone access.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
const base='http://127.0.0.1:8765'
async function main(){
  if(await fetch(base+'/api/health').catch(()=>false)) throw Error('Port 8765 already in use')
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
  const server=spawn('.venv/Scripts/python.exe',['-m','uvicorn','apps.api.main:app',
    '--host','127.0.0.1','--port','8765','--log-level','error'])
  try{
    for(let i=0;i<60;i++){
      await new Promise(r=>setTimeout(r,200))
      if(server.exitCode!==null) throw Error('Server failed')
      if(await fetch(base+'/api/health').catch(()=>false)) break
    }
    for(const width of [1440,390]){
      const page=await browser.newPage({viewport:{width,height:844}})
      page.setDefaultTimeout(5000)
      await page.route('**/api/health',route=>route.fulfill({json:{keyPresent:true}}))
      await page.addInitScript(()=>{
        window.starts=0
        navigator.mediaDevices.getUserMedia=async()=>{
          starts++
          const ctx=new AudioContext()
          return ctx.createMediaStreamDestination().stream
        }
        class FakeSocket{
          static OPEN=1
          readyState=1
          constructor(url){
            window.socketURL=url
            setTimeout(()=>this.onmessage({data:JSON.stringify({type:'ready'})}),0)
          }
          send(value){
            if(typeof value==='string') window.sent=value
          }
          close(){this.readyState=3}
        }
        window.WebSocket=FakeSocket
      })
      await page.goto(base)
      await page.locator('audio').waitFor()
      for(const [index,id] of ['mohit','kalpit','ishita','ritu'].entries()){
        const option=page.locator('input[value="'+id+'"]')
        await option.check()
        await page.locator('audio').evaluate(el=>el.play())
        assert.equal(await page.evaluate(()=>starts),index)
        assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
        await page.getByText('Start microphone').click()
        const ab=page.getByRole('button',{name:/^Segment AB/})
        await ab.click()
        assert.equal(await page.evaluate(()=>socketURL),'/ws?voice='+id+'&revision=1')
        assert.deepEqual(JSON.parse(await page.evaluate(()=>sent)),
          {type:'board.select',selected_id:'graph.segment.1',board_revision:1})
        await page.getByText('Interrupt',{exact:true}).click()
        assert.equal(await ab.getAttribute('aria-pressed'),'true')
        assert.equal(await page.evaluate(()=>sent),'interrupt')
        assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
        await page.getByText('End session').click()
        assert(await option.isChecked())
      }
      await page.close()
      console.log(width,'four previews, voice choices, graph selection, interrupt and restart passed')
    }
  }finally{server.kill();await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
