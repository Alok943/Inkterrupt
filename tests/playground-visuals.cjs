// Isolated browser test for Playground visual components (flow, compare, math).
// Starts an ephemeral Vite dev server inside apps/web on a free loopback port.
// Set VISUAL_SHOTS=<dir> to save screenshots at 320, 390, 768 and 1280 px.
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

async function assertNoOverflow(page, label){
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  assert.ok(
    metrics.scrollWidth <= metrics.innerWidth,
    `${label}: horizontal overflow ${metrics.scrollWidth} > ${metrics.innerWidth}`
  )
}

async function assertNoNodeOverlap(locator, label){
  const boxes = await locator.evaluateAll(els =>
    els.map(el => {
      const r = el.getBoundingClientRect()
      return {x: r.x, y: r.y, right: r.right, bottom: r.bottom, w: r.width, h: r.height}
    })
  )
  assert.ok(boxes.length >= 2, `${label}: expected >= 2 nodes`)
  for (let i = 0; i < boxes.length; i++) {
    assert.ok(boxes[i].w > 40 && boxes[i].h >= 40, `${label}: node ${i} too small (${boxes[i].w}x${boxes[i].h})`)
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]
      const b = boxes[j]
      const overlapX = Math.min(a.right, b.right) - Math.max(a.x, b.x)
      const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y)
      assert.ok(
        !(overlapX > 1 && overlapY > 1),
        `${label}: nodes ${i} and ${j} overlap by ${overlapX.toFixed(1)}x${overlapY.toFixed(1)}px`
      )
    }
  }
}

async function run(){
  const shotDir = process.env.VISUAL_SHOTS || ''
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

  const url = `http://127.0.0.1:${port}/src/studio/visuals/preview.html`
  let browser
  try {
    await waitForUrl(url)
    browser = await chromium.launch({channel: 'chrome', args: ['--disable-gpu']})

    const viewports = [
      {width: 320, height: 740},
      {width: 390, height: 844},
      {width: 768, height: 1024},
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
      page.on('dialog', d => {
        errors.push('unexpected dialog: ' + d.message())
        void d.dismiss()
      })
      page.on('request', req => {
        const ru = req.url()
        if (!ru.startsWith(`http://127.0.0.1:${port}/`) && !ru.startsWith('data:')) {
          badRequests.push(ru)
        }
      })
      page.setDefaultTimeout(8000)

      await page.goto(url)
      await page.locator('[data-fixture="flow-3"] .bv-flow-node').first().waitFor()
      await page.evaluate(() => document.fonts.ready)

      // 1. Flow checks: 2, 3, 4, 5 nodes + Hindi long labels, connectors & zero overlap.
      for (const [fixture, expected] of [
        ['flow-2', 2],
        ['flow-3', 3],
        ['flow-4', 4],
        ['flow-5', 5],
        ['flow-hindi', 3],
      ]) {
        const box = page.locator(`[data-fixture="${fixture}"]`)
        const nodes = box.locator('.bv-flow-node')
        assert.equal(await nodes.count(), expected, `${vp.width}px ${fixture}: node count`)
        await assertNoNodeOverlap(nodes, `${vp.width}px ${fixture}`)

        // Exactly N - 1 visible SVG connectors.
        const visibleConnectors = await box.locator('.bv-flow-conn').evaluateAll(els =>
          els.filter(el => getComputedStyle(el).display !== 'none').length
        )
        assert.equal(visibleConnectors, expected - 1, `${vp.width}px ${fixture}: visible connectors`)
      }

      // Check Hindi text preserved verbatim in flow.
      const hindiFlowText = await page.locator('[data-fixture="flow-hindi"]').innerText()
      assert.match(hindiFlowText, /नमी वाली गर्म हवा तेजी से ऊपर उठती है/)
      assert.match(hindiFlowText, /जलवाष्प संघनित होकर बादल की बूँदें बनाती है/)

      // 2. Compare checks: visual distinction between side A and side B, vs divider, signs/units/Hindi.
      const compareSpeed = page.locator('[data-fixture="compare-speed"]')
      const sideA = compareSpeed.locator('[data-compare-side="a"]')
      const sideB = compareSpeed.locator('[data-compare-side="b"]')
      const bgA = await sideA.evaluate(el => getComputedStyle(el).backgroundColor)
      const bgB = await sideB.evaluate(el => getComputedStyle(el).backgroundColor)
      assert.notEqual(bgA, bgB, `${vp.width}px compare sides must have distinct backgrounds`)
      assert.equal(await compareSpeed.locator('.bv-compare-vs').innerText(), 'VS')
      await assertNoNodeOverlap(compareSpeed.locator('.bv-compare-card'), `${vp.width}px compare-speed`)

      const compareSignsText = await page.locator('[data-fixture="compare-signs"]').innerText()
      assert.match(compareSignsText, /−890 kJ\/mol/)
      assert.match(compareSignsText, /\+180 kJ\/mol/)

      const compareHindiText = await page.locator('[data-fixture="compare-hindi"]').innerText()
      assert.match(compareHindiText, /गर्म हवा/)
      assert.match(compareHindiText, /ठंडी हवा/)

      // 3. Math checks: fractions, signs, units, subscripts, superscripts, roots, Hindi, literal fallback & XSS safety.
      const mathFrac = page.locator('[data-fixture="math-fraction"] .bv-math-card')
      assert.equal(await mathFrac.getAttribute('data-math-mode'), 'formatted')
      assert.equal(await mathFrac.getAttribute('aria-label'), 'θ ≈ diameter / distance')
      assert.equal(await mathFrac.locator('.bv-frac-num').innerText(), 'diameter')
      assert.equal(await mathFrac.locator('.bv-frac-den').innerText(), 'distance')

      const mathSteps = page.locator('[data-fixture="math-steps"] .bv-math-card')
      assert.equal(await mathSteps.count(), 3)
      assert.deepEqual(
        await mathSteps.evaluateAll(els => els.map(el => el.getAttribute('data-cue-id'))),
        ['4:1:0', '4:1:1', '4:1:2']
      )

      const physCards = page.locator('[data-fixture="math-physics-chem"] .bv-math-card')
      // F = G·m_1·m_2 / r^2
      assert.equal(await physCards.nth(0).getAttribute('data-math-mode'), 'formatted')
      assert.equal(await physCards.nth(0).locator('.bv-frac').count(), 1)
      assert.deepEqual(await physCards.nth(0).locator('sub').allInnerTexts(), ['1', '2'])
      assert.deepEqual(await physCards.nth(0).locator('sup').allInnerTexts(), ['2'])
      // v_f^2 − v_i^2 = 2a·Δx
      assert.deepEqual(await physCards.nth(1).locator('sub').allInnerTexts(), ['f', 'i'])
      assert.deepEqual(await physCards.nth(1).locator('sup').allInnerTexts(), ['2', '2'])
      assert.match(await physCards.nth(1).innerText(), /−/)
      // g = -9.8 m/s^2 -> unit slash stays inline (0 stacked fractions), negative sign preserved, superscript sits visibly higher
      assert.equal(await physCards.nth(2).getAttribute('data-math-mode'), 'formatted')
      assert.equal(await physCards.nth(2).locator('.bv-frac').count(), 0)
      assert.match(await physCards.nth(2).innerText(), /-9\.8/)
      assert.match(await physCards.nth(2).innerText(), /m\/s/)
      assert.deepEqual(await physCards.nth(2).locator('sup').allInnerTexts(), ['2'])
      const supLift = await physCards.nth(2).evaluate(card => {
        const sup = card.querySelector('sup')
        const base = sup?.previousElementSibling
        if (!base || !sup) return 0
        const br = base.getBoundingClientRect()
        const sr = sup.getBoundingClientRect()
        return (br.top + br.height / 2) - (sr.top + sr.height / 2)
      })
      assert.ok(supLift > 3, `${vp.width}px: expected superscript center visibly raised, got ${supLift.toFixed(2)}px`)
      // H_2O + CO_2 → H_2CO_3 (subscripts sit visibly lower)
      assert.deepEqual(await physCards.nth(3).locator('sub').allInnerTexts(), ['2', '2', '2', '3'])
      assert.match(await physCards.nth(3).innerText(), /→/)
      const subDrop = await physCards.nth(3).evaluate(card => {
        const sub = card.querySelector('sub')
        const base = sub?.previousElementSibling
        if (!base || !sub) return 0
        const br = base.getBoundingClientRect()
        const sr = sub.getBoundingClientRect()
        return (sr.top + sr.height / 2) - (br.top + br.height / 2)
      })
      assert.ok(subDrop > 2, `${vp.width}px: expected subscript center visibly lowered, got ${subDrop.toFixed(2)}px`)
      // x = (−b ± √(b^2 − 4ac)) / (2a)
      assert.equal(await physCards.nth(4).locator('.bv-frac').count(), 1)
      assert.equal(await physCards.nth(4).locator('.bv-sqrt').count(), 1)
      assert.match(await physCards.nth(4).innerText(), /−b/)
      assert.match(await physCards.nth(4).innerText(), /±/)

      // Hindi math: fraction for `40 m / 20 s` and inline unit `2 m/s`
      const hindiMath = page.locator('[data-fixture="math-hindi"] .bv-math-card')
      assert.equal(await hindiMath.nth(0).locator('.bv-frac-num').innerText(), 'दूरी')
      assert.equal(await hindiMath.nth(0).locator('.bv-frac-den').innerText(), 'समय')
      assert.equal(await hindiMath.nth(1).locator('.bv-frac').count(), 1)
      assert.match(await hindiMath.nth(1).innerText(), /2 m\/s/)

      // Unsupported notation & markup injection -> literal fallback, zero injected DOM
      const literalBox = page.locator('[data-fixture="math-literal"]')
      const litCards = literalBox.locator('.bv-math-card')
      assert.equal(await litCards.count(), 3)
      for (let i = 0; i < 3; i++) {
        assert.equal(await litCards.nth(i).getAttribute('data-math-mode'), 'literal')
      }
      assert.equal(await litCards.nth(0).innerText(), '\\int_0^1 x^2 \\, dx = \\frac{1}{3}')
      assert.equal(await litCards.nth(1).innerText(), 'a / b / c = (x + 1')
      assert.equal(await litCards.nth(2).innerText(), '<img src=x onerror=alert(1)> <svg><script>alert(1)</script></svg>')
      assert.equal(await literalBox.locator('img, script, svg').count(), 0)

      // 4. Keyboard accessibility, visible focus ring, pressed states & exact server IDs.
      const flow3 = page.locator('[data-fixture="flow-3"]')
      const btnAirCools = flow3.getByRole('button', {name: 'Air cools', exact: true})
      const btnCondenses = flow3.getByRole('button', {name: 'Water vapour condenses', exact: true})
      await btnAirCools.focus()
      const outlineWidth = await btnAirCools.evaluate(el => parseFloat(getComputedStyle(el).outlineWidth))
      assert.ok(outlineWidth >= 2, `${vp.width}px: expected focus outline >= 2px, got ${outlineWidth}`)

      await page.keyboard.press('Enter')
      assert.equal(await btnAirCools.getAttribute('aria-pressed'), 'true')
      assert.equal(await page.locator('.pv-status').getAttribute('data-selected-id'), '1:1:1')
      const pressedBg = await btnAirCools.evaluate(el => getComputedStyle(el).backgroundColor)
      assert.equal(pressedBg, 'rgb(25, 47, 82)', `${vp.width}px: pressed button should flip to navy`)

      // Arrow key moves focus to next node; Space selects it and clears previous pressed state.
      await page.keyboard.press('ArrowRight')
      const focusedLabel = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))
      assert.equal(focusedLabel, 'Water vapour condenses')
      await page.keyboard.press('Space')
      assert.equal(await btnCondenses.getAttribute('aria-pressed'), 'true')
      assert.equal(await btnAirCools.getAttribute('aria-pressed'), 'false')
      assert.equal(await page.locator('.pv-status').getAttribute('data-selected-id'), '1:1:2')

      // Space again toggles off.
      await page.keyboard.press('Space')
      assert.equal(await btnCondenses.getAttribute('aria-pressed'), 'false')
      assert.equal(await page.locator('.pv-status').getAttribute('data-selected-id'), '')

      // Keep one node pressed for clean visual inspection in screenshots.
      await btnAirCools.click()
      await sideB.click()
      assert.equal(await sideB.getAttribute('aria-pressed'), 'true')
      assert.equal(await page.locator('.pv-status').getAttribute('data-selected-id'), '3:0:1')

      // 5. Disabled state blocks selection.
      const sim = page.locator('[data-case="simulator"]')
      await sim.getByRole('button', {name: 'Disable clicks', exact: true}).click()
      assert.equal(await btnAirCools.isDisabled(), true)
      await sim.getByRole('button', {name: 'Enable clicks', exact: true}).click()
      assert.equal(await btnAirCools.isDisabled(), false)

      // 6. Pause, interruption (dropping pending cues), redraw & empty board.
      await sim.getByRole('button', {name: 'Reset Turn 1', exact: true}).click()
      await sim.getByRole('button', {name: 'Pause', exact: true}).click()
      await page.waitForTimeout(500)
      assert.match(await sim.locator('.pv-foot').innerText(), /Pending: 2/)
      assert.equal(await sim.getByText('Late cue that must drop on interrupt or redraw').count(), 0)

      // Selecting a node while pending cues remain drops pending cues (interruption invariant).
      await sim.getByRole('button', {name: 'Air cools', exact: true}).click()
      assert.equal(await sim.locator('.pv-foot').getAttribute('data-sim-status'), '10:1:1')
      assert.match(await sim.locator('.pv-foot').innerText(), /Pending: 0/)
      await page.waitForTimeout(450)
      assert.equal(await sim.getByText('Late cue that must drop on interrupt or redraw').count(), 0)

      // Resume & complete full Turn 1 reveal, then Redraw to Turn 2.
      await sim.getByRole('button', {name: 'Reset Turn 1', exact: true}).click()
      await sim.getByText('Late cue that must drop on interrupt or redraw').waitFor()
      await sim.getByRole('button', {name: 'Redraw', exact: true}).click()
      await sim.getByRole('button', {name: 'Lightning vs Thunder', exact: true}).waitFor()
      assert.equal(await sim.locator('.pv-foot').getAttribute('data-sim-status'), '')
      assert.equal(await sim.getByText('Late cue that must drop on interrupt or redraw').count(), 0)
      // Wait for all Turn 2 cues (math + step) to finish revealing.
      await sim.getByRole('button', {name: 't = d / v = 1000 m / 343 m/s ≈ 2.9 s', exact: true}).waitFor()
      await sim.getByRole('button', {name: 'Count seconds between flash and thunder, then divide by 3', exact: true}).waitFor()

      // Capture screenshots at each width while Turn 2 is live and a compare card is selected.
      await assertNoOverflow(page, `${vp.width}px full`)
      if (shotDir) {
        await page.screenshot({path: path.join(shotDir, `visuals-${vp.width}-top.png`), fullPage: false})
        await page.screenshot({path: path.join(shotDir, `visuals-${vp.width}-full.png`), fullPage: true})
      }

      // Empty board test.
      await sim.getByRole('button', {name: 'Empty board', exact: true}).click()
      await sim.locator('[data-empty-board="true"]').waitFor()
      assert.equal(await sim.locator('.bv-root').count(), 0)

      // 7. Plot & Quiz checks: SVG curve, landmarks, discontinuity split, option selection & Check with tutor.
      const plotQuad = page.locator('[data-fixture="plot-quadratic"]')
      assert.equal(await plotQuad.locator('.bv-plot-curve').count(), 1)
      const quadD = await plotQuad.locator('.bv-plot-curve').getAttribute('d')
      assert.ok(quadD && quadD.startsWith('M ') && quadD.includes('L '), `${vp.width}px: expected SVG path for quadratic`)
      assert.equal(await plotQuad.locator('.bv-plot-dot').count(), 4)
      const vertexBtn = plotQuad.getByRole('button', {name: 'Vertex (2, −1)', exact: true})
      await vertexBtn.click()
      assert.equal(await vertexBtn.getAttribute('aria-pressed'), 'true')
      assert.equal(await page.locator('.pv-status').getAttribute('data-selected-id'), '5:0:2')

      const plotDisc = page.locator('[data-fixture="plot-discontinuous"]')
      const discD = await plotDisc.locator('.bv-plot-curve').getAttribute('d')
      assert.ok((discD.match(/M /g) || []).length >= 2, `${vp.width}px: 1/x must split across discontinuity`)

      const mathUpper = await page.evaluate(async () => {
        const mod = await import('/src/studio/visuals/plotMath.ts')
        const fn = mod.compilePlotExpression('Sin(PI * X / 2) + E^(-X)')
        return fn ? [fn(0), fn(1)] : null
      })
      assert.ok(mathUpper && Math.abs(mathUpper[0] - 1) < 1e-9 && Math.abs(mathUpper[1] - (1 + Math.exp(-1))) < 1e-9)

      const quizBox = page.locator('[data-fixture="quiz-proton"]')
      assert.equal(await quizBox.locator('.bv-quiz-opt').count(), 3)
      const boronBtn = quizBox.getByRole('button', {name: 'Boron (5 protons)', exact: true})
      await boronBtn.click()
      assert.equal(await boronBtn.getAttribute('aria-pressed'), 'true')
      assert.equal(await page.locator('.pv-status').getAttribute('data-selected-id'), '6:0:2')
      await quizBox.getByRole('button', {name: 'Check with tutor', exact: true}).click()
      assert.match(await page.locator('.pv-status').innerText(), /check:6:0:2/)

      // 8. Edge inputs: empty array, whitespace labels, missing server ID.
      assert.equal(await page.locator('[data-fixture="empty"] .bv-root').count(), 0)
      assert.equal(await page.locator('[data-fixture="whitespace"] .bv-root').count(), 0)
      const missingIdBox = page.locator('[data-fixture="missing-id"]')
      assert.equal(await missingIdBox.locator('button').count(), 1)
      assert.equal(await missingIdBox.locator('button').getAttribute('data-cue-id'), '9:2:0')
      assert.equal(await missingIdBox.locator('.bv-readonly').count(), 1)

      assert.deepEqual(badRequests, [], `${vp.width}px: unexpected remote requests`)
      assert.deepEqual(errors, [], `${vp.width}px: unexpected page/console errors`)
      console.log(`${vp.width}px passed`)
      await ctx.close()
    }

    console.log('All playground visual checks passed across 320, 390, 768 and 1280 px.')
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
