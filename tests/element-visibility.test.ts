import test from 'node:test'
import assert from 'node:assert/strict'
import { original, normalizeSite, documentFor, assets } from '../src/builderData'
import { canHideElement, setElementHidden, hiddenOnPage, safeDeleteTarget, deleteOwnedElement } from '../src/elementVisibility'
const site=normalizeSite(original)
test('hide is page-scoped and renderer-owned; it preserves data and reverses exactly',()=>{
 const next=setElementHidden(site,'home','hero-subtitle',true)!
 assert(next);assert.equal(next.subtitle,site.subtitle);assert.deepEqual(next.styles,site.styles)
 assert.deepEqual(hiddenOnPage(next,'home'),['hero-subtitle']);assert.deepEqual(hiddenOnPage(next,'story'),[])
 const html=documentFor(next,assets,{exportMultiPage:true})
 assert(html.includes('main [data-export-page="home"] [data-el="hero-subtitle"]{display:none!important}'))
 assert(html.includes(site.subtitle))
 assert.equal(setElementHidden(site,'home','hero-title',true),null);assert.equal(setElementHidden(site,'home','header',true),null)
 assert.equal(setElementHidden(site,'home','fake"]{color:red}',true),null)
 assert.deepEqual(hiddenOnPage(setElementHidden(next,'home','hero-subtitle',false)!,'home'),[])
})
test('exact record deletion, scoped override cleanup, shared/linked/critical blocked',()=>{
 const id='card-'+site.journeys[0].id
 const configured={...site, styles:{...site.styles,[id]:{padding:'12px'},[id+'-img']:{opacity:'0.8'},[id+'-other-unique']:{padding:'5px'}}}
 const page=site.pages!.find(p=>p.sections.includes('journeys'))!
 const result=deleteOwnedElement(configured,page.id,id)!
 assert(result);assert.equal(result.journeys.length,site.journeys.length-1)
 assert(!Object.hasOwn(result.styles,id));assert(!Object.hasOwn(result.styles,id+'-img'));assert(Object.hasOwn(result.styles,id+'-other-unique'))
 assert.equal(safeDeleteTarget(site,page.id,id+'-img'),null)
 assert.equal(safeDeleteTarget({...site,pages:[...site.pages!,{...page,id:'another'}]},page.id,id),null)
 assert.equal(safeDeleteTarget({...site,linkOverrides:{foreign:'#'+id}},page.id,id),null)
 assert.equal(safeDeleteTarget(site,page.id,'section-journeys'),null)
 assert.equal(safeDeleteTarget(site,page.id,'hero-title'),null)
 assert.equal(canHideElement({...site,pages:[{...page,moduleId:'module-id'}]},page.id,id),false)
})
