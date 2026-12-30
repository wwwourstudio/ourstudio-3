import assert from 'node:assert/strict'
import { test } from 'node:test'
import express from 'express'
import { aiRouter } from '../src/server/aiRoutes.ts'
import { dojoStatus, readDojoStatus, AXIOM_SOURCE_PIN } from '../src/dojoCapabilities.ts'
import { requestDojoOperation, fetchDojoEvidence } from '../src/dojoClient.ts'

async function startTestServer(t) {
  const app = express()
  app.use('/api/ai', aiRouter)
  const server = app.listen(0, '127.0.0.1')
  await new Promise(r => server.once('listening', r))
  t.after(() => new Promise(r => server.close(r)))
  return 'http://127.0.0.1:' + server.address().port + '/api/ai'
}

test('live Axiom Dojo status and evidence endpoints expose verified pins and keep productionAuthorized false', async t => {
  delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
  const base = await startTestServer(t)

  const statusRes = await fetch(base + '/status')
  assert.equal(statusRes.status, 200)
  const status = await statusRes.json()
  assert.ok(readDojoStatus(status))
  assert.equal(status.runtime, 'unavailable')
  assert.equal(status.productionAuthorized, false)
  assert.equal(status.evidenceFrontier.pinsValid, true)
  assert.equal(status.evidenceFrontier.axiomSourcePin, AXIOM_SOURCE_PIN)
  assert.equal(status.localDojo.coordinator, 'axiom-dojo')
  assert.equal(status.localDojo.executor, 'local-neo')

  // Spoofed evidenceFrontier or localDojo must be rejected
  assert.equal(readDojoStatus({ ...status, evidenceFrontier: { ...status.evidenceFrontier, productionAuthorized: true } }), null)
  assert.equal(readDojoStatus({ ...status, evidenceFrontier: { ...status.evidenceFrontier, pinsValid: false } }), null)
  assert.equal(readDojoStatus({ ...status, localDojo: { ...status.localDojo, operations: ['/images'] } }), null)

  const evRes = await fetch(base + '/evidence')
  assert.equal(evRes.status, 200)
  const ev = await evRes.json()
  assert.equal(ev.status.pinsValid, true)
  assert.equal(ev.productionAuthorized, false)
  assert.equal(ev.frontier.productionAuthorized, false)
  assert.ok(ev.operations.localDeterministic.includes('/edit'))
  assert.ok(ev.operations.unavailableMedia.includes('/images'))
})

test('supported local Dojo routes work deterministically with receipts and escape SVG XML safely', async t => {
  delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
  const base = await startTestServer(t)
  const post = (p, body) =>
    fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

  const nextRes = await post('/next-steps', { site: { pages: [{ id: 'home', hero: { title: 'Hi' } }] }, activePageId: 'home' })
  assert.equal(nextRes.status, 200)
  const nextData = await nextRes.json()
  assert.ok(nextData.followUps.length >= 1 && nextData.followUps.length <= 4)
  assert.equal(nextData.dojoReceipt.coordinator, 'axiom-dojo')
  assert.equal(nextData.dojoReceipt.productionAuthorized, false)

  const expandRes = await post('/expand-graph', { originalPrompt: 'build a coffee store with blog', brandName: 'Roast' })
  assert.equal(expandRes.status, 200)
  const expandData = await expandRes.json()
  assert.ok(expandData.modules.some(m => m.type === 'store'))
  assert.ok(expandData.modules.some(m => m.type === 'blog'))
  assert.equal(expandData.dojoReceipt.operation, '/expand-graph')

  const editRes = await post('/edit', {
    prompt: 'Switch to dark editorial serif theme with headline "Crafted Quietly"',
    site: { pages: [{ id: 'home', hero: { title: 'Old' } }] },
    activePageId: 'home',
  })
  assert.equal(editRes.status, 200)
  const editData = await editRes.json()
  assert.equal(editData.variantA.patch.heroTitle, 'Crafted Quietly')
  assert.equal(editData.variantA.patch.style.bodyBg, '#0c0c0e')
  assert.equal(editData.dojoReceipt.executor, 'local-neo')

  const fixRes = await post('/fix-leaf', { node: { id: 'hero-title', label: 'Hero Title', pageId: 'home' }, issues: [{ message: 'Low contrast' }] })
  assert.equal(fixRes.status, 200)
  const fixData = await fixRes.json()
  assert.ok(fixData.patch && fixData.explanation.includes('Hero Title'))
  assert.equal(fixData.dojoReceipt.operation, '/fix-leaf')

  const svgRes = await post('/logo-svg', { brandName: '<script>alert(1)</script>', style: 'minimal' })
  assert.equal(svgRes.status, 200)
  const svgData = await svgRes.json()
  assert.equal(svgData.concepts.length, 2)
  assert.ok(!svgData.concepts[0].svg.includes('<script>'))
  assert.equal(svgData.dojoReceipt.operation, '/logo-svg')

  const chatRes = await post('/chat', { message: 'What is connected?', site: { pages: [{ id: 'home' }], modules: [] } })
  assert.equal(chatRes.status, 200)
  const chatData = await chatRes.json()
  assert.equal(chatData.execution, 'local-deterministic')
  assert.match(chatData.reply, /Axiom Dojo/)
  assert.equal(chatData.dojoReceipt.operation, '/chat')

  // Raster photo and video generation remain honestly unavailable (503)
  for (const op of ['/images', '/media/image', '/media/edit', '/video']) {
    const r = await post(op, { prompt: 'photo' })
    assert.equal(r.status, 503, op)
    const b = await r.json()
    assert.equal(b.execution, 'none')
    assert.equal(b.productionAuthorized, false)
  }

  // Kill switch disables all local routes cleanly
  process.env.OURSTUDIO_AXIOM_PLAN_ONLY = '0'
  assert.equal((await fetch(base + '/evidence')).status, 503)
  assert.equal((await post('/edit', { prompt: 'test' })).status, 503)
  delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
})

test('client routes supported local ops after status check and never posts to media ops', async t => {
  const base = await startTestServer(t)
  const origin = base.replace('/api/ai', '')
  const origFetch = globalThis.fetch
  const seen = []
  globalThis.fetch = async (url, init) => {
    seen.push({ url: String(url), method: init?.method || 'GET' })
    const target = typeof url === 'string' && url.startsWith('/api/ai') ? origin + url : url
    return origFetch(target, init)
  }
  t.after(() => { globalThis.fetch = origFetch })

  const ev = await fetchDojoEvidence()
  assert.ok(ev && ev.status.pinsValid)

  const editRes = await requestDojoOperation('/api/ai/edit', { prompt: 'make it dark' })
  assert.equal(editRes.status, 200)
  assert.ok((await editRes.json()).dojoReceipt)

  seen.length = 0
  const imgRes = await requestDojoOperation('/api/ai/images', { prompt: 'dog' })
  assert.equal(imgRes.status, 503)
  assert.equal(seen.length, 1)
  assert.equal(seen[0].url, '/api/ai/status')

  // Baseline dojoStatus() with no localDojo never triggers POST
  assert.equal(dojoStatus().localDojo, undefined)
})
