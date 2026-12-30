const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const packaged = process.env.CHROMIUM_MODULE ? (await import(process.env.CHROMIUM_MODULE)).default : null
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { dojoStatus, unavailableOperation } from '../src/dojoCapabilities.ts'

// Same built shell and navigation coverage as the legacy planner fixtures, without pretending the
// replacement runtime can generate a plan. Never contact an external service.
const server = createServer(async (req, res) => {
  const p = new URL(req.url, 'http://localhost').pathname
  const file = p === '/' || p === '/builder' ? 'dist/index.html' : 'dist' + p
  try {
    const b = await readFile(resolve(file))
    res.setHeader('Content-Type', ({
      '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
      '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp'
    })[extname(file)] || 'application/octet-stream')
    res.end(b)
  } catch {
    res.statusCode = 404
    res.end('Not found')
  }
})
await new Promise(r => server.listen(0, '127.0.0.1', r))
const base = 'http://127.0.0.1:' + server.address().port
let browser
try {
  browser = await chromium.launch({ headless: true, ...(packaged
    ? { executablePath: await packaged.executablePath(), args: packaged.args }
    : process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}) })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const page = await context.newPage()
  const calls = [], errors = [], outbound = []
  let withheld = false
  page.on('pageerror', e => errors.push(e.message))
  await context.route('**/*', async route => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin !== base) { outbound.push(url.hostname); return route.abort() }
    if (url.pathname.startsWith('/assets/App-') && url.pathname.endsWith('.js') && !withheld) {
      withheld = true
      await new Promise(r => setTimeout(r, 1200))
      return route.continue()
    }
    if (url.pathname.startsWith('/api/')) {
      calls.push({ path: url.pathname, search: url.search, method: request.method(), body: request.postData() })
      if (url.pathname === '/api/ai/status') { await new Promise(r=>setTimeout(r,1200)); return route.fulfill({
        status: 200, contentType: 'application/json', body: JSON.stringify(dojoStatus()),
      }) }
      return route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"Mock unavailable"}' })
    }
    return route.continue()
  })

  await page.goto(base + '/', { waitUntil: 'domcontentloaded' })
  const loader = page.getByRole('status', { name: 'Loading OurStudio' })
  await loader.waitFor({ timeout: 5000 })
  assert.equal(await loader.locator('svg').count(), 1)
  assert.equal(await loader.locator('canvas').count(), 0)
  const input = page.getByRole('textbox', { name: 'What would you like to build?' })
  await input.waitFor()
  await loader.waitFor({state:"detached"});assert.equal(await loader.count(), 0)
  assert.equal(await page.locator('header').count(), 0)
  assert.equal(await page.locator('aside').count(), 0)
  assert.equal(await page.locator('canvas').count(), 1)
  assert(await page.getByRole('button', { name: 'Send prompt' }).isVisible());assert(await page.getByRole('button', { name: 'Send prompt' }).isDisabled())
  await input.focus();await input.fill('   ')
  assert.equal(await page.getByRole('button', { name: 'Send prompt' }).isDisabled(), true)
  await input.fill('A neighborhood bakery website')
  await input.press('Enter')
  const homeChat = page.getByRole('complementary', { name: 'Studio chat' })
  const motion = homeChat.locator('[data-dependency-state=working]')
  await motion.waitFor()
  assert.equal(await motion.locator('svg').count(), 1)
  assert.equal(new URL(page.url()).pathname, '/builder')
  assert.equal(await page.locator('header').count(), 1)
  await homeChat.locator('[data-dependency-state=blocked]').waitFor()
  assert.equal(await page.locator('iframe').count(), 0)
  assert.equal(await homeChat.getByRole('button', { name: 'Open editor', exact:true }).count(), 0)
  assert.equal(await homeChat.getByRole('button', { name: 'Open manual editor' }).count(), 0)
  assert.equal(calls.length, 1)
  const homeRecord = await page.evaluate(() => JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id===localStorage.getItem('ourstudio.guest.activeProject.v2')))
  assert.equal(homeRecord.homePlanning, false)
  assert.equal(homeRecord.initialPrompt, 'A neighborhood bakery website')
  assert.equal(homeRecord.messages.length, 1)
  await page.reload({waitUntil:'domcontentloaded'})
  await homeChat.locator('[data-dependency-state=blocked]').waitFor()
  assert.equal(calls.length,1)
  const failure = page.getByText('Planning failed: ' + unavailableOperation('/plan').error, { exact: true }).first()
  await failure.waitFor({ timeout: 15000 })
  assert.deepEqual(calls, [{ path: '/api/ai/status', search: '', method: 'GET', body: null }])
  assert.equal(await page.locator('iframe').count(), 0)
  assert.equal(await page.getByRole('button', { name: 'Approve & Build' }).count(), 0)
  assert.equal(await page.getByRole('region',{name:'Planning dependency map'}).isVisible(), true)
  const builderUrl = page.url()
  assert(!builderUrl.includes('bakery'))
  const project = await page.evaluate(() => {
    const projects = JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))
    const id = new URLSearchParams(location.search).get('project')
    return projects.find(p => p.id === id)
  })
  assert.equal(project.versions.length, 1)
  const site = project.versions[0].site
  assert.equal(site.buildPhase, 'awaiting-clarification')
  assert.equal(site.title, '')
  assert.equal(site.journeys.length, 0)
  assert.equal(site.pricing.length, 0)
  assert(!JSON.stringify(site).toLowerCase().includes('northline'))
  await loader.waitFor({state:"detached"});assert.equal(await loader.count(), 0)
  // The unavailable planner is an explicit unavailable editor-service dependency.
  // Inspect the red node; checking it never pretends to fix content or submits AI data.
  await page.getByRole('button', { name: /^\d+ errors$/ }).click()
  const logs = page.getByRole('log', { name: 'Diagnostics messages' })
  await logs.getByText('Dojo runtime', { exact: true }).waitFor()
  await logs.getByRole('button', { name: 'Inspect', exact: true }).click()
  await page.getByText('DOJO_RUNTIME_UNAVAILABLE', { exact: true }).first().waitFor()
  assert.equal(await page.getByRole('button', { name: 'AI Fix Leaf', exact: true }).count(), 0)
  await page.getByText('Advanced', { exact: true }).click()
  await page.getByRole('button', { name: 'Check & Fix', exact: true }).click()
  assert.equal(calls.length, 1)
  assert.equal(await page.getByText('A qualified private Dojo runtime is not connected. No repair or external execution was performed.', { exact: true }).isVisible(), true)
  const persisted = await page.evaluate(() => JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p => p.id === new URLSearchParams(location.search).get('project')))
  assert.deepEqual(persisted.versions, project.versions)
  await page.getByRole('button', { name: 'Back to site', exact: true }).click()
  await page.getByRole('region',{name:'Planning dependency map'}).waitFor()

  await page.goBack()
  await input.waitFor()
  assert.equal(await page.locator('header').count(), 0)
  await page.goForward()
  await loader.waitFor({ timeout: 5000 })
  await failure.waitFor()
  assert.equal(page.url(), builderUrl)
  assert.equal(calls.length, 1)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await loader.waitFor({ timeout: 5000 })
  await failure.waitFor()
  assert.equal(calls.length, 1)
  assert.equal(await page.locator('iframe').count(), 0)
  assert.equal(await page.getByText('A neighborhood bakery website', { exact: true }).isVisible(), true)
  await page.getByRole('button', { name: 'OurStudio home' }).click()
  await input.waitFor()
  await page.getByRole('textbox',{name:'What would you like to build?'}).focus();await page.getByRole('button',{name:'Choose site'}).click();await page.getByRole('button', { name: /^Open .* in editor$/ }).click()
  await loader.waitFor({ timeout: 5000 })
  await failure.waitFor()
  assert.equal(calls.length, 1)
  await page.setViewportSize({ width: 390, height: 844 })
  const beforeCreate = await page.evaluate(() => JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).map(p=>p.id))
  await page.getByRole('button', { name: /site switcher/ }).click()
  assert.equal(await page.getByRole('textbox', { name: 'New site name' }).count(),0)
  await page.getByRole('button', { name: 'Create new', exact: true }).click()
  await input.waitFor()
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).map(p=>p.id)),beforeCreate)
  assert.equal(calls.length, 1)
  await input.fill('A new catalog website')
  await input.press('Enter')
  await homeChat.locator('[data-dependency-state=blocked]').waitFor()
  assert.equal(new URL(page.url()).pathname,'/builder')
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).length),beforeCreate.length+1)
  assert.equal(calls.length, 2)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),390)
  await page.getByRole('button',{name:'OurStudio home'}).click()
  await input.waitFor()
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
  assert.equal(await input.isVisible(), true)
  assert.equal(errors.length, 0, JSON.stringify(errors))
  console.log('PASS real homepage prompt transitions into builder with a blocked timeline; mobile Create New returns to initial input without duplicate projects; actual SVG/particle loader on hard and cached route loads, isolated Dojo runtime diagnostic blocks false fixes, clean homepage, status GET only (no prompt/body), honest unavailable response, blank planning graph, no approval or iframe, back/forward/refresh/resume, mobile, zero page exceptions. External requests blocked:', new Set(outbound).size)
} finally {
  if (browser) await browser.close()
  server.close()
}
