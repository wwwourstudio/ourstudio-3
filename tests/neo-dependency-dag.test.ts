import test from 'node:test'
import assert from 'node:assert/strict'
import {original,normalizeSite} from '../src/builderData'
import {bindSiteNeoDagScope,planSiteNeoDag} from '../src/siteNeoDependencyDag'
import {decomposeNeoDagFailure,neoIdForNode,runNeoDependencyDag,runNeoDependencyDagTranches,NEO_DAG_LIMITS,NEO_SITE_DAG_LIMITS,validateNeoDag,type NeoDagAction,type NeoDagPlan,type NeoDagAdapter} from '../src/neoDependencyDag'
const site=normalizeSite(structuredClone(original))
const fixture=async()=>{const scope=await bindSiteNeoDagScope(site,'proj-dag-unit-fixture',0,null),plan:NeoDagPlan<number>={scope,nodes:[{id:'root',deps:['a','b','c'],recipe:'merge',input:0},{id:'a',deps:[],recipe:'check',input:1},{id:'b',deps:[],recipe:'check',input:2},{id:'c',deps:[],recipe:'check',input:3}]};return {scope,plan}}
const note=(action:NeoDagAction<number,number>)=>action.node.input+action.children.reduce((sum,c)=>sum+c.note,0)
const mockAdapter=(fail:string|null=null,started:string[]=[]):NeoDagAdapter<number,number>=>({run:async(action,ctx)=>{ctx.observeWorkerStart();started.push(action.node.id);await new Promise(r=>setTimeout(r,5));return action.node.id===fail?{status:'failed',code:'owner-input-required',note:note(action)}:{status:'verified',note:note(action)}},verify:(action,result)=>result.note===note(action)&&(result.status==='verified'?action.node.id!==fail:action.node.id===fail&&result.code==='owner-input-required')})
test('pure scheduler fixture verifies acyclic exact scope; rejects duplicate/missing/cyclic dependencies before work',async()=>{const {scope,plan}=await fixture();assert.equal(validateNeoDag(plan).criticalPathUnits,2);for(const nodes of [[...plan.nodes,plan.nodes[0]],[{...plan.nodes[0],deps:['missing']}],[{id:'a',deps:['b'],recipe:'check',input:0},{id:'b',deps:['a'],recipe:'check',input:0}]])assert.throws(()=>validateNeoDag({scope,nodes}));assert.equal(await neoIdForNode(scope,'a'),await neoIdForNode({...scope,baseVersion:1},'a'));assert.notEqual(await neoIdForNode(scope,'a'),await neoIdForNode(scope,'b'))})
test('pure scheduler failure blocks parent, verified siblings reused only after exact recheck; recursive refinement cannot change failed objective',async()=>{const {plan}=await fixture(),started:string[]=[];const run=await runNeoDependencyDag(plan,mockAdapter('b',started),{isCurrent:()=>true,concurrency:3});assert.deepEqual(new Set(started),new Set(['a','b','c']));assert.equal(run.outcomes.find(o=>o.nodeId==='root')?.status,'blocked');const refined=await decomposeNeoDagFailure(plan,run,'b',[{id:'b/inspect',deps:[],recipe:'check',input:0}]);assert.equal(refined.nodes.find(n=>n.id==='b')?.input,2);assert.deepEqual(refined.nodes.find(n=>n.id==='b')?.deps,['b/inspect']);const rerun=await runNeoDependencyDag(refined,mockAdapter('b'),{isCurrent:()=>true,previous:run,concurrency:3});assert.equal(rerun.reused,2);assert.equal(rerun.outcomes.find(o=>o.nodeId==='b')?.status,'failed');assert.equal(rerun.outcomes.find(o=>o.nodeId==='root')?.status,'blocked');await assert.rejects(()=>decomposeNeoDagFailure({...plan,nodes:plan.nodes.map(n=>n.id==='b'?{...n,input:9}:n)},run,'b',[{id:'b/inspect',deps:[],recipe:'check',input:0}]))})
test('forged cached note is independently rejected; current site cancellation stops new work',async()=>{const {plan}=await fixture(),run=await runNeoDependencyDag(plan,mockAdapter(),{isCurrent:()=>true,concurrency:3});assert(run.complete);const tampered=structuredClone(run),target=tampered.outcomes.find(o=>o.nodeId==='a');assert(target&&target.status==='verified');target.receipt.note=999;const r=await runNeoDependencyDag(plan,mockAdapter(),{isCurrent:()=>true,previous:tampered});assert.equal(r.outcomes.find(o=>o.nodeId==='a')?.status,'verified');assert.equal(r.reused,3);const cancelled=await runNeoDependencyDag(plan,mockAdapter(),{isCurrent:()=>false});assert.equal(cancelled.workerStarts,0);assert(cancelled.outcomes.every(o=>o.status==='cancelled'))})
test('site planner admits real dependency ancestry and does not treat owner input as a repaired leaf',async()=>{const fixture=normalizeSite(structuredClone(original));fixture.footerSocialLinks=[{platform:'instagram',url:''}];const scope=await bindSiteNeoDagScope(fixture,'proj-dag-site-fixture',0,null),plan=planSiteNeoDag(fixture,scope,{mode:'repair',nodeIds:['leaf-footer-social-instagram']});assert.equal(plan.nodes.find(n=>n.id==='leaf-footer-social-instagram')?.recipe,'site-requirement-check');assert(plan.nodes.some(n=>n.id==='site-root'));assert.throws(()=>planSiteNeoDag(fixture,scope,{mode:'audit',nodeIds:['fabricated-leaf']}))})

test('tranches bind original cross-cohort receipts, failures, reuse and bounded concurrency',async()=>{
 const {scope}=await fixture(),leaves=Array.from({length:130},(_,i)=>({id:'leaf-'+i,deps:[] as string[],recipe:'check',input:1}))
 const plan:NeoDagPlan<number>={scope,nodes:[{id:'root',deps:leaves.map(n=>n.id),recipe:'merge',input:0},...leaves,{id:'late-independent',deps:['leaf-129'],recipe:'check',input:2}]}
 const started:string[]=[]
 await assert.rejects(()=>runNeoDependencyDag(plan,mockAdapter(null,started),{isCurrent:()=>true}),/node budget/)
 assert.equal(started.length,0)
 const result=await runNeoDependencyDagTranches(plan,mockAdapter('leaf-0',started),{isCurrent:()=>true,concurrency:3})
 assert.equal(result.plannedTranches,3);assert.equal(result.outcomes.length,132);assert.equal(result.complete,false)
 assert.equal(result.workerStarts,131);assert.equal(new Set(started).size,131);assert(result.peakObservedWorkers<=3)
 const root=result.outcomes.find(o=>o.nodeId==='root')!,late=result.outcomes.find(o=>o.nodeId==='late-independent')!,lastLeaf=result.outcomes.find(o=>o.nodeId==='leaf-129')!
 assert(root.status==='blocked');assert.deepEqual(root.blockedBy,['leaf-0']);assert(late.status==='verified'&&lastLeaf.status==='verified');assert.deepEqual(late.receipt.childReceipts,[{nodeId:'leaf-129',digest:lastLeaf.receipt.digest}])
 const retry=await runNeoDependencyDagTranches(plan,mockAdapter(),{isCurrent:()=>true,previous:result,concurrency:3})
 assert.equal(retry.reused,130);assert.equal(retry.workerStarts,2);assert(retry.complete)
 const verifiedRoot=retry.outcomes.find(o=>o.nodeId==='root')!;assert(verifiedRoot.status==='verified');assert.equal(verifiedRoot.receipt.note,130);assert.equal(verifiedRoot.receipt.childReceipts.length,130)
 for(const edge of verifiedRoot.receipt.childReceipts){const child=retry.outcomes.find(o=>o.nodeId===edge.nodeId)!;assert(child.status==='verified'||child.status==='reused');assert.equal(child.receipt.digest,edge.digest)}
})
test('tranches validate full graph before work and cancellation at boundary starts no subsequent worker',async()=>{
 const {scope}=await fixture(),leaves=Array.from({length:129},(_,i)=>({id:'leaf-'+i,deps:[] as string[],recipe:'check',input:1})),plan:NeoDagPlan<number>={scope,nodes:leaves},started:string[]=[]
 await assert.rejects(()=>runNeoDependencyDagTranches({scope,nodes:[...leaves,{id:'bad',deps:['missing'],recipe:'check',input:0}]},mockAdapter(null,started),{isCurrent:()=>true}),/Invalid dependency graph/)
 await assert.rejects(()=>runNeoDependencyDagTranches({scope,nodes:Array.from({length:NEO_SITE_DAG_LIMITS.nodes+1},(_,i)=>({id:'too-many-'+i,recipe:'check',input:0,deps:[]}))},mockAdapter(null,started),{isCurrent:()=>true}),/node budget/)
 assert.equal(started.length,0)
 const abort=new AbortController();let completed=0
 const result=await runNeoDependencyDagTranches(plan,mockAdapter(null,started),{isCurrent:()=>true,signal:abort.signal,concurrency:3,onOutcome:o=>{if(o.status==='verified'&&++completed===NEO_DAG_LIMITS.nodes)abort.abort()}})
 assert.equal(result.workerStarts,NEO_DAG_LIMITS.nodes);assert.equal(result.complete,false);assert.equal(result.outcomes.filter(o=>o.status==='cancelled').length,129-NEO_DAG_LIMITS.nodes)
 assert(result.outcomes.slice(NEO_DAG_LIMITS.nodes).every(o=>!o.workerObserved))
})
test('site planner now creates a valid large plan without silently choosing only a subset',async()=>{
 const fixture=normalizeSite(structuredClone(original)),template=fixture.journeys[0];fixture.journeys=Array.from({length:35},(_,i)=>({...template,id:'tranche-'+i,name:'Fixture '+i}))
 const nodeIds=fixture.journeys.map(j=>{fixture.styles['card-'+j.id+'-name']={fontSize:'999px'};return 'leaf-home-card-'+j.id+'-name'})
 const scope=await bindSiteNeoDagScope(fixture,'proj-many-site-leaves',0,null),plan=planSiteNeoDag(fixture,scope,{mode:'repair',nodeIds})
 assert(plan.nodes.length>NEO_DAG_LIMITS.nodes);assert(plan.nodes.some(n=>n.id==='site-root'));for(const id of nodeIds)assert.equal(plan.nodes.find(n=>n.id===id)?.recipe,'site-style-repair')
})
