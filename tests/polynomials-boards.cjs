// Isolated visual browser test for the complete Polynomials chapter teaching board components.
// Tests all 8 reusable components + chapter dispatcher at 360px (mobile) and 1280px (desktop).
const {chromium} = require('playwright')
const {spawn} = require('node:child_process')
const assert = require('node:assert/strict')
const path = require('node:path')
const net = require('node:net')

const webDir = path.resolve(__dirname, '../apps/web')

function getFreePort() {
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

async function waitForUrl(url, timeoutMs = 20000) {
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

async function setBoard(page, next) {
  await page.evaluate(cfg => window.__setBoard(cfg), next)
}

async function resetLog(page) {
  await page.evaluate(() => window.__resetPointLog())
}

async function collectTextAndAria(locator) {
  return locator.evaluate(el => {
    const texts = Array.from(el.querySelectorAll('text'))
      .map(n => (n.textContent || '').replace(/\s+/g, ' ').trim())
      .filter(Boolean)
    const arias = Array.from(el.querySelectorAll('[aria-label]'))
      .map(n => n.getAttribute('aria-label') || '')
      .filter(Boolean)
    return {text: texts.join(' | '), aria: arias.join(' | ')}
  })
}

async function run() {
  const port = await getFreePort()
  const viteBin = path.join(webDir, 'node_modules', 'vite', 'bin', 'vite.js')
  const server = spawn(process.execPath, [viteBin, '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    cwd: webDir,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let serverLog = ''
  server.stdout.on('data', d => { serverLog += d.toString() })
  server.stderr.on('data', d => { serverLog += d.toString() })

  const url = `http://127.0.0.1:${port}/src/studio/curated/scenes/polynomials/preview.html`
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

      // Active board visible above the fold and zero horizontal overflow
      const layout = await page.evaluate(() => {
        const svg = document.querySelector('.cs-svg')
        const rect = svg.getBoundingClientRect()
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          top: rect.top,
          bottom: rect.bottom,
          height: rect.height,
          innerHeight: window.innerHeight,
        }
      })
      assert.ok(layout.scrollWidth <= layout.innerWidth, `${vp.width}px: overflow ${layout.scrollWidth} > ${layout.innerWidth}`)
      assert.ok(layout.top >= 0 && layout.bottom <= layout.innerHeight, `${vp.width}px: active board must be visible above fold`)

      // 1. LikeTermsBoard: progressive cancellation strokes, retained working, no leak before reveal
      await setBoard(page, {
        board: 'like-terms',
        stage: 0,
        progress: 0.6,
        reveal: false,
        target: null,
        selected: false,
        paused: false,
        cancelToZero: false,
      })
      assert.equal(await live.locator('[data-target="cancelStroke"]').count(), 0, 'Stage 0 must not show cancellation strokes yet')
      assert.equal(await live.locator('[data-target="simplifiedExpr"]').count(), 0, 'Stage 0 must not reveal simplified result yet')

      await setBoard(page, {stage: 1, progress: 0.35})
      const cancelLines = live.locator('[data-cancel-stroke="true"]')
      assert.equal(await cancelLines.count(), 1, 'Stage 1 at p=0.35 draws first cancellation stroke progressively')
      const cancelOffset1 = Number(await cancelLines.first().getAttribute('stroke-dashoffset'))
      assert.ok(cancelOffset1 > 0 && cancelOffset1 < 1, `Expected partial cancellation stroke, got dashoffset=${cancelOffset1}`)

      // Freeze determinism check (pause holds exact progress)
      await setBoard(page, {paused: true})
      await page.waitForTimeout(250)
      const cancelOffset2 = Number(await cancelLines.first().getAttribute('stroke-dashoffset'))
      assert.equal(cancelOffset1, cancelOffset2, 'Paused board must remain frozen with zero drift')

      // Stage 2 retains stage 1 cancellation strokes and masks simplified answer before reveal
      await setBoard(page, {stage: 2, progress: 0.9, reveal: false, paused: false})
      assert.equal(await live.locator('[data-retained-stage="1"]').count(), 1, 'Stage 2 must retain stage 1 working')
      const ltBefore = await collectTextAndAria(live.locator('.cs-root'))
      assert.doesNotMatch(ltBefore.text, /2x² \+ 2x \+ 5/, 'Must not leak simplified result before reveal')
      await setBoard(page, {reveal: true})
      const ltAfter = await collectTextAndAria(live.locator('.cs-root'))
      assert.match(ltAfter.text, /2x² \+ 2x \+ 5/, 'Simplified result should appear on reveal')

      // 2. DegreeCoefficientsBoard: progressive degree & coefficients, no leak before reveal
      await setBoard(page, {board: 'degree-coefficients', stage: 1, progress: 0.9, reveal: false})
      const degBefore = await collectTextAndAria(live.locator('.cs-root'))
      assert.doesNotMatch(degBefore.text, /Degree = 2/)
      assert.doesNotMatch(degBefore.aria, /degree is 2/i)
      await setBoard(page, {stage: 2, progress: 1, reveal: true})
      const degAfter = await collectTextAndAria(live.locator('.cs-root'))
      assert.match(degAfter.text, /Degree = 2/)
      assert.match(degAfter.text, /a = 2/)
      assert.match(degAfter.text, /c = 5/)

      // 3. SubstitutionBoard: highlighted variables, progressive substitution, verdict hidden before reveal
      await setBoard(page, {board: 'substitution', stage: 0, progress: 0.8, reveal: false})
      assert.equal(await live.locator('[data-target="subLine"]').count(), 0, 'Stage 0 must not show substitution line yet')
      await setBoard(page, {stage: 2, progress: 1, reveal: false})
      assert.equal(await live.locator('[data-retained-stage="1"]').count(), 1)
      const subBefore = await collectTextAndAria(live.locator('.cs-root'))
      assert.doesNotMatch(subBefore.text, /Zero ✓/)
      await setBoard(page, {reveal: true})
      const subAfter = await collectTextAndAria(live.locator('.cs-root'))
      assert.match(subAfter.text, /Zero ✓/)

      // 4. LinearGraphBoard: never reveals full line immediately, traces progressively, hides zero before reveal
      await setBoard(page, {board: 'linear-graph', stage: 0, progress: 0.7, reveal: false})
      assert.equal(await live.locator('[data-target="line"]').count(), 0, 'Stage 0 must not reveal the line immediately')
      await setBoard(page, {stage: 1, progress: 0.5})
      const lineProg = Number(await live.locator('[data-line-progress]').getAttribute('data-line-progress'))
      assert.ok(lineProg > 0.2 && lineProg < 0.8, `Expected partial line trace at p=0.5, got ${lineProg}`)
      await setBoard(page, {stage: 2, progress: 1, reveal: false})
      const linBefore = await collectTextAndAria(live.locator('.cs-root'))
      assert.doesNotMatch(linBefore.text, /\(3, 0\)/)
      await setBoard(page, {reveal: true})
      const linAfter = await collectTextAndAria(live.locator('.cs-root'))
      assert.match(linAfter.text, /\(3, 0\)/)

      // 5. QuadraticZerosBoard: compare mode (progressive 2 -> 1 -> 0) + single modes (two, one, none)
      await setBoard(page, {board: 'quadratic-zeros', mode: 'compare', stage: 0, progress: 0.9, reveal: false})
      assert.equal(await live.locator('[data-target="caseTwo"]').count(), 1)
      assert.equal(await live.locator('[data-target="caseOne"]').count(), 0, 'Must not reveal case 2 during stage 0')
      assert.equal(await live.locator('[data-target="caseNone"]').count(), 0, 'Must not reveal case 3 during stage 0')
      await setBoard(page, {stage: 2, progress: 1, reveal: true})
      assert.equal(await live.locator('[data-target="caseTwo"]').count(), 1)
      assert.equal(await live.locator('[data-target="caseOne"]').count(), 1)
      assert.equal(await live.locator('[data-target="caseNone"]').count(), 1)

      await setBoard(page, {mode: 'one', stage: 2, progress: 1, reveal: true})
      assert.equal(await live.locator('[data-target="touchRoot"]').count(), 1, 'One-zero quadratic must expose touchRoot')
      await setBoard(page, {mode: 'none', stage: 2, progress: 1, reveal: true})
      assert.equal(await live.locator('[data-target="vertex"]').count(), 1, 'No-zero quadratic must expose vertex gap marker')
      assert.match((await collectTextAndAria(live.locator('.cs-root'))).text, /0 real zeros/)

      // 6. FactorisationBoard: retains working across all 4 stages, hides factors/roots before reveal
      await setBoard(page, {board: 'factorisation', stage: 3, progress: 1, reveal: false})
      assert.equal(await live.locator('[data-retained-stage="1"]').count(), 1)
      assert.equal(await live.locator('[data-retained-stage="2"]').count(), 1)
      const facBefore = await collectTextAndAria(live.locator('.cs-root'))
      assert.doesNotMatch(facBefore.text, /x = 2, 3/)
      await setBoard(page, {reveal: true})
      const facAfter = await collectTextAndAria(live.locator('.cs-root'))
      assert.match(facAfter.text, /x = 2, 3/)

      // 7. SumProductBoard: quadratic & cubic alternating signs
      await setBoard(page, {board: 'sum-product', cubic: false, stage: 2, progress: 1, reveal: false})
      const spBefore = await collectTextAndAria(live.locator('.cs-root'))
      assert.doesNotMatch(spBefore.text, /= 5/)
      await setBoard(page, {reveal: true})
      const spAfter = await collectTextAndAria(live.locator('.cs-root'))
      assert.match(spAfter.text, /= 5/)
      assert.match(spAfter.text, /= 6/)

      await setBoard(page, {cubic: true, stage: 2, progress: 1, reveal: true})
      assert.equal(await live.locator('[data-target="cubicTriple"]').count(), 1)

      // 8. ConstructPolynomialBoard: given zeros -> S & P -> template -> built polynomial
      await setBoard(page, {board: 'construct-polynomial', stage: 3, progress: 1, reveal: false})
      const cpBefore = await collectTextAndAria(live.locator('.cs-root'))
      assert.doesNotMatch(cpBefore.text, /x² − 3x − 4/)
      await setBoard(page, {reveal: true})
      const cpAfter = await collectTextAndAria(live.locator('.cs-root'))
      assert.match(cpAfter.text, /x² − 3x − 4/)

      // Click & keyboard selection pauses board, fires stable ID, and snaps pointer to target
      await resetLog(page)
      const sumTarget = live.locator('[data-target="sumCalc"]')
      await sumTarget.focus()
      await page.keyboard.press('Enter')
      assert.equal(await live.locator('[data-last-point]').getAttribute('data-last-point'), 'sumCalc')
      assert.equal(await live.locator('.cs-root').getAttribute('data-paused'), 'true')
      assert.equal(await live.locator('.cs-pointer').getAttribute('data-pointer-target'), 'sumCalc')

      await live.locator('[data-target="builtPoly"]').click()
      assert.equal(await live.locator('[data-last-point]').getAttribute('data-last-point'), 'builtPoly')

      // Chapter dispatcher sanity check across all non-pilot topics (0, 1, 2, 4, 5, 6, 7, 8)
      for (const topicIndex of [0, 1, 2, 4, 5, 6, 7, 8]) {
        await setBoard(page, {
          board: 'chapter',
          topicIndex,
          stage: 1,
          progress: 0.7,
          reveal: false,
          target: null,
          selected: false,
          paused: false,
        })
        assert.equal(await live.locator('.cs-svg').count(), 1, `Chapter topic ${topicIndex} must render an SVG board`)
      }

      assert.deepEqual(badRequests, [], `${vp.width}px: unexpected remote requests`)
      assert.deepEqual(errors, [], `${vp.width}px: unexpected page/console errors`)
      console.log(`${vp.width}px Polynomials boards passed`)
      await ctx.close()
    }

    console.log('All Polynomials chapter teaching board checks passed at 360px and 1280px.')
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
