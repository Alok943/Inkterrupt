// Isolated browser test for Class 10 curated interactive diagrams (mirror & polynomial).
// Starts an ephemeral Vite dev server inside apps/web on a free loopback port.
// Set SCENE_SHOTS=<dir> to save two compact preview PNGs.
const {chromium} = require('playwright')
const {spawn} = require('node:child_process')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')
const net = require('node:net')

const webDir = path.resolve(__dirname, '../apps/web')

function getFreePort(){
  return new Promise((resolve, reject) => {
    const srv = net.createServer()
    srv.unref()
    srv.on('error', reject)
    srv.listen(0, '127.0.0.1', () => {
      const {port} = srv.address()
      srv.close(() => resolve(port))
    })
  })
}

async function waitForUrl(url, timeoutMs = 20000){
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {}
    await new Promise(r => setTimeout(r, 200))
  }
  throw new Error('Vite preview server did not become ready: ' + url)
}

async function setScene(page, next){
  await page.evaluate(cfg => window.__setScene(cfg), next)
}

async function resetLog(page){
  await page.evaluate(() => window.__resetPointLog())
}

async function collectAllTextAndAria(locator){
  return locator.evaluate(el => {
    const texts = []
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    let node = walker.nextNode()
    while (node) {
      const t = (node.textContent || '').trim()
      if (t) texts.push(t)
      node = walker.nextNode()
    }
    const arias = Array.from(el.querySelectorAll('[aria-label], title, desc'))
      .map(n => n.getAttribute('aria-label') || n.textContent || '')
      .filter(Boolean)
    return {text: texts.join(' | '), aria: arias.join(' | ')}
  })
}

async function run(){
  const shotDir = process.env.SCENE_SHOTS || ''
  if (shotDir) fs.mkdirSync(shotDir, {recursive: true})

  const port = await getFreePort()
  const viteBin = path.join(webDir, 'node_modules', 'vite', 'bin', 'vite.js')
  const server = spawn(process.execPath, [viteBin, '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    cwd: webDir,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let serverLog = ''
  server.stdout.on('data', d => { serverLog += d.toString() })
  server.stderr.on('data', d => { serverLog += d.toString() })

  const url = `http://127.0.0.1:${port}/src/studio/curated/scenes/preview.html`
  let browser
  try {
    await waitForUrl(url)
    browser = await chromium.launch({channel: 'chrome', args: ['--disable-gpu']})

    const viewports = [
      {width: 360, height: 740},
      {width: 1280, height: 900},
    ]

    for (const vp of viewports) {
      const ctx = await browser.newContext({viewport: vp})
      const page = await ctx.newPage()
      const errors = []
      const badRequests = []

      page.on('pageerror', e => errors.push(e.message))
      page.on('console', msg => {
        if (msg.type() === 'error') errors.push('console.error: ' + msg.text())
      })
      page.on('request', req => {
        const ru = req.url()
        if (!ru.startsWith(`http://127.0.0.1:${port}/`) && !ru.startsWith('data:')) {
          badRequests.push(ru)
        }
      })
      page.setDefaultTimeout(8000)

      await page.goto(url)
      const live = page.locator('[data-harness="live"]')
      await live.locator('.cs-svg').waitFor()

      // No horizontal overflow
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }))
      assert.ok(
        overflow.scrollWidth <= overflow.innerWidth,
        `${vp.width}px: horizontal overflow ${overflow.scrollWidth} > ${overflow.innerWidth}`
      )

      // 1. Mirror primary (surfaceDeg = 30): no 60° leak before reveal, all 5 targets exist
      await setScene(page, {
        kind: 'mirror',
        params: {surfaceDeg: 30},
        target: 'angle',
        progress: 1,
        reveal: false,
      })
      const mirrorBefore = await collectAllTextAndAria(live.locator('.cs-root'))
      assert.match(mirrorBefore.text, /30°/, `${vp.width}px mirror: given 30° should appear`)
      assert.doesNotMatch(mirrorBefore.text, /60°?/, `${vp.width}px mirror: must not leak 60 before reveal`)
      assert.doesNotMatch(mirrorBefore.aria, /60/, `${vp.width}px mirror: must not leak 60 in aria before reveal`)

      const mirrorTargets = ['surface', 'normal', 'incident', 'reflected', 'angle']
      for (const id of mirrorTargets) {
        const el = live.locator(`[data-target="${id}"]`)
        assert.equal(await el.count(), 1, `${vp.width}px mirror: missing target ${id}`)
        const box = await el.boundingBox()
        assert.ok(box && box.width >= 20 && box.height >= 20, `${vp.width}px mirror: touch area too small for ${id}`)
      }

      // Pointer position matches actual geometry and moves on parameter change (30° -> 55°)
      const ptr30 = await live.locator('.cs-pointer').evaluate(el => ({
        target: el.getAttribute('data-pointer-target'),
        x: Number(el.getAttribute('data-pointer-x')),
        y: Number(el.getAttribute('data-pointer-y')),
      }))
      assert.equal(ptr30.target, 'angle')
      assert.ok(ptr30.x > 240 && ptr30.y < 246, `${vp.width}px mirror: angle pointer in upper-right quadrant`)

      // Reveal shows 60°
      await setScene(page, {reveal: true})
      const mirrorAfter = await collectAllTextAndAria(live.locator('.cs-root'))
      assert.match(mirrorAfter.text, /60°/, `${vp.width}px mirror: 60° should appear on reveal`)
      assert.match(mirrorAfter.aria, /60°/, `${vp.width}px mirror: 60° should appear in aria on reveal`)

      // Transfer example (surfaceDeg = 55): no 35° leak before reveal, pointer moves
      await setScene(page, {params: {surfaceDeg: 55}, target: 'angle', reveal: false})
      const mirror55Before = await collectAllTextAndAria(live.locator('.cs-root'))
      assert.match(mirror55Before.text, /55°/, `${vp.width}px mirror transfer: given 55° should appear`)
      assert.doesNotMatch(mirror55Before.text, /35°?/, `${vp.width}px mirror transfer: must not leak 35 before reveal`)
      assert.doesNotMatch(mirror55Before.aria, /35/, `${vp.width}px mirror transfer: must not leak 35 in aria before reveal`)

      const ptr55 = await live.locator('.cs-pointer').evaluate(el => ({
        x: Number(el.getAttribute('data-pointer-x')),
        y: Number(el.getAttribute('data-pointer-y')),
      }))
      assert.ok(
        Math.hypot(ptr55.x - ptr30.x, ptr55.y - ptr30.y) > 5,
        `${vp.width}px mirror: pointer must move when surfaceDeg changes`
      )

      await setScene(page, {reveal: true})
      const mirror55After = await collectAllTextAndAria(live.locator('.cs-root'))
      assert.match(mirror55After.text, /35°/, `${vp.width}px mirror transfer: 35° should appear on reveal`)

      // Rewind & freeze determinism check (no independent animation loop)
      await setScene(page, {target: 'incident', progress: 0, reveal: false})
      const offsetAt0 = await live.locator('[data-target="incident"] .cs-ray-stroke').getAttribute('stroke-dashoffset')
      assert.equal(Number(offsetAt0), 1, `${vp.width}px rewind: stroke-dashoffset should be 1 at progress=0`)

      await setScene(page, {progress: 0.45})
      const offsetFreeze1 = await live.locator('[data-target="incident"] .cs-ray-stroke').getAttribute('stroke-dashoffset')
      await page.waitForTimeout(250)
      const offsetFreeze2 = await live.locator('[data-target="incident"] .cs-ray-stroke').getAttribute('stroke-dashoffset')
      assert.equal(offsetFreeze1, offsetFreeze2, `${vp.width}px freeze: progress must stay frozen with no animation loop`)
      assert.ok(Math.abs(Number(offsetFreeze2) - 0.55) < 1e-6, `${vp.width}px freeze: expected dashoffset 0.55`)

      // Keyboard focus, visible focus indicator, Enter & Space pointer IDs
      await resetLog(page)
      const normalEl = live.locator('[data-target="normal"]')
      await normalEl.focus()
      const outlineW = await normalEl.evaluate(el => parseFloat(getComputedStyle(el).outlineWidth))
      assert.ok(outlineW >= 2, `${vp.width}px: expected visible focus outline >= 2px, got ${outlineW}`)
      await page.keyboard.press('Enter')
      assert.equal(await live.locator('[data-last-point]').getAttribute('data-last-point'), 'normal')

      const reflectedEl = live.locator('[data-target="reflected"]')
      await reflectedEl.focus()
      await page.keyboard.press('Space')
      assert.equal(await live.locator('[data-last-point]').getAttribute('data-last-point'), 'reflected')

      // Unsupported mirror angle hides rays/angle & pointer cleanly
      await setScene(page, {params: {surfaceDeg: 0}, target: 'angle', reveal: false})
      assert.equal(await live.locator('.cs-root').getAttribute('data-supported'), 'false')
      assert.equal(await live.locator('[data-target="incident"]').count(), 0)
      assert.equal(await live.locator('[data-target="angle"]').count(), 0)
      assert.equal(await live.locator('.cs-pointer').count(), 0)

      // 2. Polynomial primary (x² - 4 on [-3, 3]): no coordinates leaked before reveal
      await setScene(page, {
        kind: 'polynomial',
        params: {a: 1, b: 0, c: -4, xMin: -3, xMax: 3},
        target: 'leftRoot',
        progress: 1,
        reveal: false,
      })
      const polyBefore = await collectAllTextAndAria(live.locator('.cs-root'))
      assert.doesNotMatch(polyBefore.text, /\(−?2,\s*0\)/, `${vp.width}px poly: must not leak root coords before reveal`)
      assert.doesNotMatch(polyBefore.text, /\(0,\s*−?4\)/, `${vp.width}px poly: must not leak intercept coord before reveal`)
      assert.doesNotMatch(polyBefore.aria, /[0-9]/, `${vp.width}px poly: must not leak numeric coords in aria before reveal`)

      const polyTargets = ['curve', 'xAxis', 'yAxis', 'leftRoot', 'rightRoot', 'intercept']
      for (const id of polyTargets) {
        assert.equal(await live.locator(`[data-target="${id}"]`).count(), 1, `${vp.width}px poly: missing target ${id}`)
      }

      // Pointer sits at actual leftRoot circle geometry
      const leftRootCoords = await live.locator('[data-target="leftRoot"] .cs-root-dot').evaluate(el => ({
        cx: Number(el.getAttribute('cx')),
        cy: Number(el.getAttribute('cy')),
      }))
      const ptrLeftRoot = await live.locator('.cs-pointer').evaluate(el => ({
        x: Number(el.getAttribute('data-pointer-x')),
        y: Number(el.getAttribute('data-pointer-y')),
      }))
      assert.ok(
        Math.abs(leftRootCoords.cx - ptrLeftRoot.x) < 0.2 && Math.abs(leftRootCoords.cy - ptrLeftRoot.y) < 0.2,
        `${vp.width}px poly: pointer must sit at exact leftRoot geometry`
      )

      // Reveal exposes (−2, 0), (2, 0), (0, −4)
      await setScene(page, {reveal: true})
      const polyAfter = await collectAllTextAndAria(live.locator('.cs-root'))
      assert.match(polyAfter.text, /\(−2, 0\)/)
      assert.match(polyAfter.text, /\(2, 0\)/)
      assert.match(polyAfter.text, /\(0, −4\)/)

      // Transfer polynomial (x² - 9 on [-4, 4])
      await setScene(page, {
        params: {a: 1, b: 0, c: -9, xMin: -4, xMax: 4},
        target: 'intercept',
        progress: 0.6,
        reveal: false,
      })
      const polyTBefore = await collectAllTextAndAria(live.locator('.cs-root'))
      assert.doesNotMatch(polyTBefore.text, /\(−?3,\s*0\)/)
      assert.doesNotMatch(polyTBefore.text, /\(0,\s*−?9\)/)
      assert.doesNotMatch(polyTBefore.aria, /[0-9]/)

      await setScene(page, {reveal: true})
      const polyTAfter = await collectAllTextAndAria(live.locator('.cs-root'))
      assert.match(polyTAfter.text, /\(−3, 0\)/)
      assert.match(polyTAfter.text, /\(3, 0\)/)
      assert.match(polyTAfter.text, /\(0, −9\)/)

      // Click on polynomial target fires exact ID
      await resetLog(page)
      await live.locator('[data-target="rightRoot"]').click()
      assert.equal(await live.locator('[data-last-point]').getAttribute('data-last-point'), 'rightRoot')

      // Unsupported polynomial geometry (no real roots: x² + 2) hides roots & pointer cleanly
      await setScene(page, {
        params: {a: 1, b: 0, c: 2, xMin: -3, xMax: 3},
        target: 'leftRoot',
        reveal: true,
      })
      assert.equal(await live.locator('[data-target="leftRoot"]').count(), 0)
      assert.equal(await live.locator('[data-target="rightRoot"]').count(), 0)
      assert.equal(await live.locator('[data-target="intercept"]').count(), 1)
      assert.equal(await live.locator('.cs-pointer').count(), 0)

      // Save two compact previews once (at 1280px, crisp compact element screenshots)
      if (shotDir && vp.width === 1280) {
        await page.locator('[data-preview="mirror-compact"]').screenshot({
          path: path.join(shotDir, 'preview-mirror.png'),
        })
        await page.locator('[data-preview="polynomial-compact"]').screenshot({
          path: path.join(shotDir, 'preview-polynomial.png'),
        })
      }

      assert.deepEqual(badRequests, [], `${vp.width}px: unexpected remote requests`)
      assert.deepEqual(errors, [], `${vp.width}px: unexpected page/console errors`)
      console.log(`${vp.width}px curated scenes passed`)
      await ctx.close()
    }

    console.log('All curated scene checks passed at 360px and 1280px.')
  } catch (err) {
    if (serverLog) console.error('Vite log:\n' + serverLog)
    throw err
  } finally {
    await browser?.close()
    server.kill('SIGTERM')
  }
}

run().catch(err => {
  console.error(err)
  process.exitCode = 1
})
