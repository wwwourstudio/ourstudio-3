import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {CAPABILITY_RECIPES,recipeKey,validateCapabilityCatalog} from '../src/capabilityRegistry'
import {siteCapabilitySources} from '../src/site-modules/provenance'

test('site capability source metadata points to actual extracted definitions',()=>{
 const expected={
  'src/builder-data/document-renderer.ts':['export function documentFor','id="contact"'],
  'src/builder-data/document-context.ts':['const linkAttrs ='],
  'src/site-modules/types.ts':['export type StoreModuleData','export type BookingModuleData'],
  'src/site-modules/model.ts':['export function defaultCapabilitiesFor'],
  'src/site-modules/renderer.ts':['export function renderModulePageHtml'],
  'src/site-modules/render-commerce.ts':['export function renderCommerceModule',"mod.data.kind === 'store'"],
  'src/site-modules/render-interactive.ts':['export function renderInteractiveModule',"mod.data.kind === 'services'",'data-intake-feedback'],
  'src/site-modules/preview-script.ts':['export const MODULES_PREVIEW_SCRIPT','data-intake-feedback'],
  'src/site-modules/lifecycle.ts':['export function attachModuleToSite','export function cascadeDeleteModule'],
 } as const
 const paths=new Set<string>()
 for(const [id,source] of Object.entries(siteCapabilitySources)){
  const recipe=CAPABILITY_RECIPES.find(item=>item.id===id)
  assert(recipe);assert.deepEqual(recipe.source,source);assert(Object.isFrozen(recipe.source))
  assert.equal(recipeKey(recipe),id+'@1')
  for(const ref of source) paths.add(ref.split(':')[0])
 }
 assert.deepEqual([...paths].sort(),Object.keys(expected).sort())
 for(const [path,markers] of Object.entries(expected)){
  const source=readFileSync(new URL('../'+path,import.meta.url),'utf8')
  for(const marker of markers) assert(source.includes(marker),path+' missing '+marker)
 }
 assert(validateCapabilityCatalog(CAPABILITY_RECIPES).ok)
})
