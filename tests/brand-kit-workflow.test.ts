import test from 'node:test'
import assert from 'node:assert/strict'
import {original} from '../src/builderData'
import {deriveBrandKit} from '../src/brandKit'
import {buildDependencyMap} from '../src/dependencyMap'
import {bindBrandKit,exactBrandKitBinding,checkBrandKitCandidate,emptyBrandKitChoices,validExistingBrandKit,validBrandUpload,BRAND_KIT_LEAF,type BrandKitChoices} from '../src/brandKitWorkflow'
const missing=()=>({...structuredClone(original),branding:{wordmarkOnly:true},textOverrides:{brand:''}})
const choices=(palette:string):BrandKitChoices=>({palette,font:'playfair-dm',buttons:'soft',mark:{kind:'wordmark',text:'Exact owner brand'}})
test('brand review binds exact project, owner and immutable site revision; no claims from stale or cancelled input',async()=>{
 const site=missing(),binding=await bindBrandKit(site,'one',1,'guest')
 assert(await exactBrandKitBinding(site,'one',1,'guest',binding))
 assert(!await exactBrandKitBinding(site,'two',1,'guest',binding))
 assert(!await exactBrandKitBinding(site,'one',2,'guest',binding))
 assert(!await exactBrandKitBinding(site,'one',1,'private:other',binding))
 assert(!await exactBrandKitBinding({...site,title:'Changed'},'one',1,'guest',binding))
 assert(!await exactBrandKitBinding(site,'one',1,'guest',{...binding,status:'approved'}))
})
test('light and dark approved palettes use measured contrast and one exact mark without unrelated mutation',()=>{
 for(const palette of ['editorial-pine','obsidian-lime','monochrome']){
  const site=missing(),before=JSON.stringify(site),result=checkBrandKitCandidate(site,choices(palette))
  assert(result.ready,JSON.stringify(result.errors));assert.equal(result.candidate.textOverrides.brand,'Exact owner brand');assert.equal(result.candidate.textOverrides['footer-brand'],'Exact owner brand')
  assert.equal(result.candidate.branding?.wordmarkOnly,true);assert.equal(result.candidate.branding?.displayFont,'playfair-dm')
  assert.equal(buildDependencyMap(result.candidate).nodeMap[BRAND_KIT_LEAF].issues.length,0)
  assert(deriveBrandKit(result.candidate).contrast.filter(c=>c.ratio!==null).every(c=>c.ratio!>=4.5))
  assert.deepEqual(result.candidate.journeys,site.journeys);assert.deepEqual(result.candidate.pages,site.pages);assert.deepEqual(result.candidate.mediaOverrides,site.mediaOverrides)
  assert.equal(JSON.stringify(site),before);assert(validExistingBrandKit(result.candidate))
 }
})
test('missing choices, invalid wordmark, unsafe uploaded asset or low contrast do not satisfy the Brand Kit',()=>{
 const site=missing()
 assert(!validExistingBrandKit(site));assert(!checkBrandKitCandidate(site,emptyBrandKitChoices()).ready)
 for(const text of ['','unknown','You decide','skip'])assert(!checkBrandKitCandidate(site,{...choices('editorial-pine'),mark:{kind:'wordmark',text}}).ready)
 assert(!checkBrandKitCandidate(site,{...choices('editorial-pine'),mark:{kind:'keep'}}).ready)
 assert(!validBrandUpload({kind:'upload',src:'data:image/svg+xml;base64,PHN2Zz4=',fileName:'x.svg'}))
 assert(!validBrandUpload({kind:'upload',src:'data:image/png;base64,AAAA',fileName:'x.png'}))
 const low={...site,styles:{...site.styles,body:{backgroundColor:'#ffffff',color:'#eeeeee'}}}
 assert(!checkBrandKitCandidate(low,{...choices('keep'),font:'keep',buttons:'keep'}).ready)
})
