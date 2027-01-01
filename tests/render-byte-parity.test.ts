import assert from 'node:assert/strict'
import test from 'node:test'
import {createHash} from 'node:crypto'
import {original,normalizeSite,type Site} from '../src/builderData'
import {createDefaultModule} from '../src/site-modules/defaults'
import {attachModuleToSite} from '../src/site-modules/lifecycle'
import type {ModuleType,SiteModule} from '../src/site-modules/types'
import {renderModulePageHtml} from '../src/site-modules/renderer'
import {documentFor} from '../src/builder-data/document-renderer'
import {renderStyleAttr} from '../src/builder-data/render-style'
import {composeInitialPreviewPair} from '../src/initialPreviewGraph'
import type {DocumentRenderOptions} from '../src/builder-data/document-context'
test('all actual site and module render families preserve the pre-refactor HTML/CSS bytes',()=>{
const base=normalizeSite(structuredClone(original))
const images=['https://example.test/a?x=1&y=2','/photo\".webp','/third.webp']
const families:ModuleType[]=['store','blog','booking','services','app-workspace','newsletter','pricing','faq']
const sites:[string,Site][]=[['sample',base],['all-sections',{...base,pages:[{id:'home',name:'Home',slug:'home',sections:['hero','journeys','about','contact','pricing','testimonials','faq']}],activePageId:'home',sections:['hero','journeys','about','contact','pricing','testimonials','faq']}]]
const aggregate=createHash('sha256');let docs=0,modules=0
function check(label:string,after:string){aggregate.update(JSON.stringify([label,after]))}
function add(name:string,site:Site){sites.push([name,site])}
for(const family of families){
 const mod=createDefaultModule(family,'Example <&\"\' '+family)
 const attached=attachModuleToSite(base,mod)
 add(family,attached)
 const prefix='mod-'+mod.id
 const custom:Site={...attached,textOverrides:{...attached.textOverrides,[prefix+'-heading']:'<script>&\"\' Ω'},styles:{...attached.styles,[prefix+'-heading']:{color:'#123456'},[prefix+'-grid']:{padding:'13px'}},mediaOverrides:{...attached.mediaOverrides,[prefix+'-prod-signature-piece-img']:{kind:'image',src:'/asset?x=1&y=2'}}}
 add(family+'-custom',custom)
 const empty=structuredClone(mod) as SiteModule
 for(const [k,v] of Object.entries(empty.data))if(Array.isArray(v))(empty.data as any)[k]=[]
 if(empty.data.kind==='store')empty.data.checkoutMode='inquiry'
 add(family+'-empty',attachModuleToSite(base,empty))
 for(const candidate of [mod,empty])for(const srcs of [images,[]]){
  check('module:'+family+':'+modules,renderModulePageHtml(candidate,custom,srcs,renderStyleAttr));modules++
 }
}
const store=createDefaultModule('store')
if(store.data.kind==='store'){store.data.checkoutMode='inquiry';store.data.products[0].inStock=false;add('store-inquiry',attachModuleToSite(base,store))}
add('journal',{...attachModuleToSite(base,createDefaultModule('blog')),sourceKind:'ourstudio.blog.v1'})
for(const prompt of ['Build a photography website called Atlas','Build a dark website for a doctor called Cedar','Build a website for a lawyer called Cedar','Build a store website called Cedar','Build a booking website called Cedar','Build a rental company website called Cedar','Build a portfolio website called Cedar','Build a web app for managing projects called Cedar','Build a single-page cinematic restaurant website called Cedar']){
 const pair=composeInitialPreviewPair(prompt)
 assert(pair,prompt)
 add(prompt+' A',pair.a.site);add(prompt+' B',pair.b.site)
}
const options:(DocumentRenderOptions|undefined)[]=[undefined,{editMode:true,selectedId:'hero-title',selectedIds:['hero-title','hero-img']},{exportMultiPage:true},{scriptlessGeometry:true},{exportMultiPage:true,scriptlessGeometry:true},{abSpotlightIds:['hero-title','bad id'],initialScrollY:17.5},{localMotionPreview:true,localPeelPreview:true}]
for(const [name,site] of sites){
 for(const option of options){
  const label=name+':'+JSON.stringify(option)
  check(label,documentFor(site,images,option));docs++
 }
}
assert.equal(sites.length,46);assert.equal(docs,322);assert.equal(modules,32)
// Golden aggregate captured through the independently executed original document/module renderers before extraction.
assert.equal(aggregate.digest('hex'),'dc778701531175b09867ceed7066d9c96e538b2aeb63c0fb94196decb52d4a4f')
})
