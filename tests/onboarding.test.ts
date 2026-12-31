import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createBlankProject, createDefaultProject, isEmptyPlanningProject, loadProjectsState, saveProjectsState } from '../src/projectStorage'
import { normalizeSite, original } from '../src/builderData'
import { readWorkspaceLocation, workspaceHref,systemWorkspaceView,systemWorkspaceHref } from '../src/workspaceRoute'

test('fresh prompt creates a blank, non-renderable planning seed with no travel demo content', () => {
  const p = createBlankProject('Untitled project', 'A bakery')
  const site = normalizeSite(p.versions[0].site)
  assert.equal(p.initialPrompt, 'A bakery')
  assert.equal(site.buildPhase, 'awaiting-clarification')
  assert.equal(site.title, '')
  assert.equal(site.subtitle, '')
  for (const field of ['sections', 'journeys', 'pricing', 'testimonials', 'faq', 'modules'] as const) assert.deepEqual(site[field], [])
  assert.deepEqual(site.textOverrides, {})
  assert.equal(site.pages?.length, 1)
  assert.deepEqual(site.pages?.[0].sections, [])
  assert(!JSON.stringify(site).toLowerCase().includes('northline'))
})

test('only unused unnamed placeholder can be discarded; existing named projects and prompts remain', () => {
  assert(isEmptyPlanningProject(createBlankProject()))
  assert(!isEmptyPlanningProject(createBlankProject('My draft')))
  assert(!isEmptyPlanningProject(createBlankProject('Untitled project', 'A bakery')))
  assert(!isEmptyPlanningProject(createDefaultProject()))
})

test('route stores only project identity, validates known route and supports encoded IDs', () => {
  const prompt = 'private client brief'
  const p = createBlankProject('Untitled project', prompt)
  const url = new URL(workspaceHref(p.id), 'https://example.test')
  assert.equal(url.pathname, '/builder')
  assert(!url.href.includes(prompt))
  assert.deepEqual(readWorkspaceLocation(url), { view: 'builder', projectId: p.id })
  assert.deepEqual(readWorkspaceLocation(new URL('https://example.test/')), { view: 'home', projectId: null })
  assert.deepEqual(readWorkspaceLocation(new URL('https://example.test/?preview=public-page')), { view: 'home', projectId: null })
})

test('local reload retains the exact original prompt and never creates a Northline project by default', () => {
  const stored = new Map<string, string>()
  const localStorage = { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) }
  Object.defineProperty(globalThis, 'window', { value: { localStorage }, configurable: true })
  try {
    const fresh = loadProjectsState()
    assert(isEmptyPlanningProject(fresh.projects[0]))
    const p = createBlankProject('Untitled project', 'Build something new')
    assert(saveProjectsState([p], p.id))
    const reopened = loadProjectsState()
    assert.equal(reopened.activeId, p.id)
    assert.equal(reopened.projects[0].initialPrompt, 'Build something new')
    assert.equal(reopened.projects[0].versions[0].site.buildPhase, 'awaiting-clarification')
  } finally {
    Reflect.deleteProperty(globalThis, 'window')
  }
})

test('existing sample still normalizes as it always did', () => {
  assert.equal(normalizeSite(original).title, original.title)
  assert.equal(normalizeSite(original).pages?.length, original.pages?.length)
  assert.equal(normalizeSite(original).journeys.length, original.journeys.length)
})

 test('all protected scope routes use same editor identity and reject customer project overlap',()=>{for(const view of ['preview','dependencies','todo','source'] as const){const u=new URL(systemWorkspaceHref(view),'https://example.test');assert.equal(systemWorkspaceView(u),view);assert.deepEqual(readWorkspaceLocation(u),{view:'home',projectId:null});u.searchParams.set('project','customer');assert.equal(systemWorkspaceView(u),null)}assert.equal(systemWorkspaceView(new URL('https://example.test/builder?system=ourstudio&view=unknown')),null)})
