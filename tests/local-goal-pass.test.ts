import test from 'node:test'
import assert from 'node:assert/strict'
import {original,normalizeSite,type Site} from '../src/builderData.ts'
import {parseGoalPass,proposeGoalPass,verifyGoalPass,goalPassScope,verifyGoalUndo} from '../src/localGoalPass.ts'
import {compileGeneralDojo} from '../src/generalDojoGraph.ts'
const base=()=>normalizeSite(structuredClone(original))
const scope=(site:Site)=>goalPassScope(site,'proj-goal-fixture',0,'owner-a')
test('Dojo signed 22-capability graph shields names, catches prerequisite conflicts, never activates endpoints',async()=>{
 const site=base(),bad=parseGoalPass('Add a store without payments',site);assert(bad?.kind==='goal');assert(compileGeneralDojo(bad.goal).capabilities.includes('payments'));await assert.rejects(proposeGoalPass({scope:await scope(site),site,plan:bad}),/conflicting/)
 const p=parseGoalPass('Add FAQ named “Store and checkout”',site);assert(p?.kind==='goal');assert.deepEqual(p.goal.requested,['faq']);const graph=compileGeneralDojo(p.goal);assert(graph.nodes.some(n=>n.id==='owner-auth'));assert(graph.nodes.some(n=>n.id==='owner-data'));assert.equal(graph.releaseReady,false)
 assert.equal(parseGoalPass('Add “Store”',site),null);assert.equal(parseGoalPass('Add FAQ and delete existing pages',site),null)
 const uncertain=parseGoalPass('Add FAQ maybe a blog',site);assert(uncertain?.kind==='goal');await assert.rejects(proposeGoalPass({scope:await scope(site),site,plan:uncertain}),/uncertain/)
})
test('bounded signed goal appends only empty factual-safe module drafts with exact siblings and undo',async()=>{
 const site=base(),plan=parseGoalPass('Add newsletter and FAQ',site)!;const action={scope:await scope(site),site,plan};const result=await proposeGoalPass(action)
 assert(await verifyGoalPass(action,result));assert.equal(result.receipt.releaseReady,false);assert.equal(result.receipt.regressionCount,0);assert(result.receipt.unchangedSiblingDigests.length>0);assert.equal(Object.values(result.receipt.remainingBuckets).reduce((a,b)=>a+b,0),result.receipt.remaining)
 assert.deepEqual(result.receipt.attached,['newsletter']);assert(result.site.dojoIntent?.requested.includes('faq'));assert.deepEqual(result.site.pages?.slice(0,site.pages?.length),site.pages);assert.deepEqual(result.site.modules?.map(m=>m.type),['newsletter']);assert(result.site.modules?.every(m=>!JSON.stringify(m.data).includes('Bestseller')))
 assert.equal(result.site.activePageId,site.activePageId);assert(await verifyGoalUndo(site,result.site,result.receipt));assert(!await verifyGoalUndo({...site,title:'tampered'},result.site,result.receipt));assert(!await verifyGoalPass(action,{...result,site:{...result.site,title:'tampered'}}))
 const rerun=await proposeGoalPass({scope:await scope(result.site),site:result.site,plan:parseGoalPass('Add newsletter and FAQ',result.site)!});assert.equal(rerun.receipt.attached.length,0)
 const store=await proposeGoalPass({scope:await scope(site),site,plan:parseGoalPass('Add store and booking',site)!});assert.deepEqual(store.receipt.attached,[]);assert(store.site.dojoIntent?.requested.includes('store'));assert(store.site.dojoIntent?.requested.includes('booking'))
})
test('Neo batch fixes only exact explicit eligible leaves, refuses facts and verifies stale/foreign/tamper',async()=>{
 const site={...base(),textOverrides:{'hero-title':''},styles:{'hero-subtitle':{color:'#888888',backgroundColor:'#888888',padding:'14px'},brand:{fontSize:'200px'},'header-cta':{color:'not-a-color'},'section-hero':{padding:'22px'}}},plan=parseGoalPass('Fix all eligible leaves',site)!;const action={scope:await scope(site),site,plan};const result=await proposeGoalPass(action)
 assert(result.receipt.fixedNodeIds.length>=2);assert.equal(result.site.styles.brand.fontSize,'180px');assert.equal(result.site.textOverrides['hero-title'],'');assert.deepEqual(result.site.styles['header-cta'],site.styles['header-cta']);assert.equal(result.site.styles['hero-subtitle'].padding,'14px');assert.deepEqual(result.site.pages,site.pages);assert(await verifyGoalPass(action,result));assert(await verifyGoalUndo(site,result.site,result.receipt));assert(!await verifyGoalPass({...action,scope:{...action.scope,projectId:'proj-other-fixture'}},result));assert(!await verifyGoalPass({...action,scope:{...action.scope,baseVersion:1}},result));assert(!await verifyGoalPass({...action,scope:{...action.scope,ownerScope:'f'.repeat(64)}},result));assert(!await verifyGoalPass(action,{...result,receipt:{...result.receipt,unchangedSiblingDigests:[]}}))
 assert(!JSON.stringify(result.receipt).includes('owner-a'));assert(!JSON.stringify(result.receipt).includes('Fix all eligible leaves'));assert.deepEqual((await proposeGoalPass({scope:await scope(result.site),site:result.site,plan})).receipt.fixedNodeIds,[])
})
import {appendGoalLedger} from '../src/localGoalLedger.ts'
test('rolling ledger retains only digests and counts; invalid existing data refuses write',async()=>{
 const site=base(),plan=parseGoalPass('Add newsletter',site)!,result=await proposeGoalPass({scope:await scope(site),site,plan});let bytes='';const storage={getItem:()=>bytes||null,setItem:(_key:string,value:string)=>{bytes=value}}
 assert(appendGoalLedger(result.receipt,'pass',storage));assert(appendGoalLedger(result.receipt,'undo',storage));const records=JSON.parse(bytes);assert.deepEqual(records.map((r: any)=>r.kind),['pass','undo']);assert(!bytes.includes('newsletter'));assert(!bytes.includes('owner-a'));assert(!bytes.includes(site.title));assert(!bytes.includes('proj-goal-fixture'));bytes=JSON.stringify([{prompt:'must not retain raw content'}]);assert(!appendGoalLedger(result.receipt,'pass',storage))
})
import {GENERAL_CAPABILITIES} from '../src/generalDojoGraph.ts'
test('all 22 canonical capability labels produce typed signed dependency plans; FAQ attaches only explicit owner facts',async()=>{
 const site=base();assert.equal(GENERAL_CAPABILITIES.length,22)
 for(const cap of GENERAL_CAPABILITIES){const plan=parseGoalPass('Add '+cap.label,site);assert(plan?.kind==='goal'&&plan.goal.requested.includes(cap.id),cap.id)}
 const plan=parseGoalPass('Add FAQ with question “Can I book a call?” and answer “Email your request to the owner.”',site)!;assert(plan.kind==='goal'&&plan.faq);const action={scope:await scope(site),site,plan};const result=await proposeGoalPass(action);assert(await verifyGoalPass(action,result));assert.deepEqual(result.receipt.attached,['faq']);const m=result.site.modules?.find(m=>m.type==='faq');assert(m?.data.kind==='faq');assert.deepEqual(m.data.items,[{id:'question-1',question:'Can I book a call?',answer:'Email your request to the owner.'}]);assert.deepEqual(result.receipt.pendingModules,[])
 const prior=await proposeGoalPass({scope:await scope(site),site,plan:parseGoalPass('Add FAQ',site)!});assert.deepEqual(prior.receipt.pendingModules,['faq']);assert.deepEqual(prior.receipt.attached,[])
})
