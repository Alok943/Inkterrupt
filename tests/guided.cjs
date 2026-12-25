const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
async function test(){
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-fake-device-for-media-stream']})
  try{
    const page=await browser.newPage({viewport:{width:390,height:844}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(18000)
    await page.addInitScript(b64=>{
      window.getTrack=()=>track
      let track
      const Native=Audio
      window.Audio=class extends Native{
        constructor(src){super(src);track=this;this.playbackRate=3}
      }
      navigator.mediaDevices.getUserMedia=async()=>{
        if(!b64) throw Error('Permission denied')
        const ctx=new AudioContext({sampleRate:16000}), dest=ctx.createMediaStreamDestination()
        await ctx.resume()
        window.speak=()=>{
          const raw=new Int16Array(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)).buffer)
          const source=ctx.createBufferSource()
          source.buffer=ctx.createBuffer(1,raw.length,24000)
          source.buffer.getChannelData(0).set(Float32Array.from(raw,x=>x/32768))
          source.connect(dest)
          source.start()
        }
        window.mic=dest.stream.getAudioTracks()[0]
        return dest.stream
      }
    },process.argv[2]?fs.readFileSync(process.argv[2]).toString('base64'):null)
    const click=name=>page.getByRole('button',{name,exact:true}).click()
    const time=()=>page.locator('.motion-readings b').first().innerText()
    const url='http://127.0.0.1:8765/?lesson=guided'
    await page.goto(url)
    await click('Start lesson')
    await page.waitForFunction(()=>getTrack().currentTime>1)
    await click('Pause')
    const paused=await time()
    await page.waitForTimeout(200)
    assert.equal(await time(),paused)
    await click('Resume')
    await page.getByText('Your turn',{exact:true}).waitFor()
    assert.equal(await time(),'20.0 s')
    await click('Falls')
    await page.waitForFunction(()=>getTrack().src.endsWith('test.wav')&&getTrack().currentTime>2)
    await click('Ask Mohit · Use mic')
    const frozen=await time()
    const at=await page.evaluate(()=>getTrack().currentTime)
    assert.ok(parseFloat(frozen)>20&&parseFloat(frozen)<40)
    if(process.argv[2]){
      const listen=page.locator('[data-phase=listen]')
      await listen.waitFor()
      for(let i=0;i<Number(process.argv[3]||1);i++){
        await page.evaluate(()=>speak())
        await page.locator('[data-phase=speaking]').waitFor()
        await listen.waitFor({timeout:45000})
        console.log(frozen,await page.locator('.guide p,.guide small').allTextContents())
      }
      assert.equal(await time(),frozen)
      assert.equal(await page.evaluate(()=>getTrack().currentTime),at)
      await click('End Q&A and resume')
      assert.equal(await page.evaluate(()=>mic.readyState),'ended')
    }else await click('Resume')
    assert.ok(await page.evaluate(()=>getTrack().currentTime)>=at)
    await click('3 m/s')
    await page.getByText(/Lesson complete/).waitFor()
    assert.equal(await time(),'40.0 s')
    await click('Try again')
    assert.equal(await time(),'0.0 s')
    await page.route('**/ride.wav',route=>route.abort())
    await click('Start lesson')
    await page.getByText(/Audio unavailable/).waitFor()
    assert.deepEqual(errors,[])
    console.log('Guided lesson passed')
  }finally{await browser.close()}
}
test().catch(error=>{console.error(error);process.exitCode=1})
