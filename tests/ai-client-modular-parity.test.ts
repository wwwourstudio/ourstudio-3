import assert from 'node:assert/strict'
import {test} from 'node:test'
import {original} from '../src/builderData'
import * as ai from '../src/aiClient'

test('modular AI facade keeps operation gates local-only and never sends private edit/media or graph payloads',async()=>{
 const real=globalThis.fetch,calls:{url:string;method:string|undefined;body:BodyInit|null|undefined}[]=[]
 globalThis.fetch=async(input,init)=>{calls.push({url:String(input),method:init?.method,body:init?.body});return new Response('{}',{status:503})}
 try{
  const site={...original,title:'Private synthetic site'}
  const signal=new AbortController().signal
  await assert.rejects(ai.requestAiEdit({site,activePageId:'home',selectedItems:[],prompt:'private Synthetic prompt',signal}),/unavailable/i)
  await assert.rejects(ai.requestAiImages({prompt:'private media prompt',aspectRatio:'1:1',batch:1}),/unavailable/i)
  await assert.rejects(ai.requestAiSingleImage({prompt:'private image prompt',aspectRatio:'4:3'}),/unavailable/i)
  await assert.rejects(ai.requestAiEditImage({prompt:'private image transform',imageData:'PRIVATE-IMAGE',mimeType:'image/png'}),/unavailable/i)
  await assert.rejects(ai.requestAiExpandGraph({originalPrompt:'PRIVATE GRAPH INPUT',signal}),/unavailable/i)
  await assert.rejects(ai.requestAiPlan({site,prompt:'PRIVATE PLAN',intent:'add-module',signal}),/unavailable/i)
  assert.equal(calls.length,6)
  assert(calls.every(x=>x.url==='/api/ai/status'&&x.method==='GET'&&x.body===undefined))
  const controller=new AbortController();controller.abort()
  await assert.rejects(ai.requestAiEdit({site,activePageId:'home',selectedItems:[],prompt:'Stop',signal:controller.signal}),{name:'AbortError'})
  assert.equal(calls.length,6)
 }finally{globalThis.fetch=real}
})

test('patch application keeps entered business values and no longer invents travel cadence, authors or prices',()=>{
 const patch={pricingPlans:[{name:'Owner-entered',price:'$90',cadence:'monthly'},{name:'Unknown'}],testimonials:[{quote:'Owner-provided quote',author:'Named reviewer'},{quote:'Unattributed'}]} as unknown as ai.AiSitePatch
 const next=ai.applyAiPatch(original,patch)
 assert(next.pricing&&next.testimonials)
 assert.equal(next.pricing[0].price,'$90');assert.equal(next.pricing[0].cadence,'monthly');assert.equal(next.pricing[1].price,'');assert.equal(next.pricing[1].cadence,'')
 assert.equal(next.testimonials[0].author,'Named reviewer');assert.equal(next.testimonials[1].author,'')
})
