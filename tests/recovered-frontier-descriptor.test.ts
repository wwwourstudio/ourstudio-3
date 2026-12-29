import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {selectOptimalFrontierOrder,FRONTIER_LIMITS,type FrontierNode} from '../src/server/dojoFrontierOptimizer'
import {createSiteDojoInstanceDescriptor,verifySiteDojoInstanceDescriptor,type SiteDojoScope} from '../src/siteDojoInstance'
import {canonicalJson} from '../src/releaseProtocol'
const n=(id:string,estimatedMs=1,deps:string[]=[],state:FrontierNode['state']='pending',required:string[]=[],accepted:string[]=[]):FrontierNode=>({id,estimatedMs,deps,state,required,accepted})
// Independent enumeration by recursive include/exclude, closed-set validation
// and exact cardinality/cost objective; no imported optimizer helpers.
function oracle(nodes:FrontierNode[],budget:number,checked:string[]){
 const done=new Set(checked),pending=nodes.filter(x=>!done.has(x.id))
 let bestCount=0,bestCost=0
 function visit(i:number,chosen:FrontierNode[]){
  if(i<pending.length){visit(i+1,chosen);visit(i+1,[...chosen,pending[i]]);return}
  const ids=new Set([...done,...chosen.map(x=>x.id)])
  if(chosen.some(x=>x.state!=='pending'||x.required.some(r=>!x.accepted.includes(r))||x.deps.some(d=>!ids.has(d))))return
  const cost=chosen.reduce((sum,x)=>sum+x.estimatedMs,0)
  if(cost<=budget&&(chosen.length>bestCount||chosen.length===bestCount&&cost<bestCost)){bestCount=chosen.length;bestCost=cost}
 }
 visit(0,[]);return {bestCount,bestCost}
}
function validate(nodes:FrontierNode[],budget:number,checked:string[],plan:ReturnType<typeof selectOptimalFrontierOrder>){
 const done=new Set(checked),byId=new Map(nodes.map(x=>[x.id,x]));let sum=0
 assert.deepEqual(plan.order,plan.subsetIds);assert.equal(new Set(plan.order).size,plan.order.length)
 for(const id of plan.order){assert(!done.has(id));const x=byId.get(id)!;assert(x);assert.equal(x.state,'pending');assert(x.required.every(r=>x.accepted.includes(r)));assert(x.deps.every(d=>done.has(d)));done.add(id);sum+=x.estimatedMs}
 assert.equal(sum,plan.summedCostMs);assert(sum<=budget);assert.equal(plan.execution,'none');assert.equal(plan.productionAuthorized,false)
}
test('zero/no-fit, missing premise and skipped prerequisite never return unaffordable work',()=>{
 const x=[n('root',100),n('child',1,['root']),n('blocked',1,[],'pending',['fact'],[])]
 for(const budget of [0,1,99]){const p=selectOptimalFrontierOrder(x,budget);assert.deepEqual(p.order,[]);validate(x,budget,[],p)}
 const p=selectOptimalFrontierOrder(x,101);assert.deepEqual(p.order,['root','child'])
})
test('exact objective independently matches 256 varied DAGs and 1024 budgets',()=>{
 let state=314159;const rand=(max:number)=>((state=(Math.imul(state,1664525)+1013904223)>>>0)%max)
 for(let t=0;t<256;t++){
  const count=1+rand(12),nodes:FrontierNode[]=[]
  for(let i=0;i<count;i++){const deps=nodes.filter(()=>rand(5)===0).map(x=>x.id),state=rand(7)===0?'blocked':'pending',required=rand(5)===0?['premise']:[],accepted=rand(2)===0?['premise']:[];nodes.push(n('n'+i,1+rand(20),deps,state,required,accepted))}
  for(const budget of [0,5,20,100]){const p=selectOptimalFrontierOrder(nodes,budget);const q=oracle(nodes,budget,[]);validate(nodes,budget,[],p);assert.equal(p.order.length,q.bestCount);assert.equal(p.summedCostMs,q.bestCost);assert(p.optimalWithinModel);assert.deepEqual(selectOptimalFrontierOrder([...nodes].reverse(),budget),p)}
 }
})
test('large ready heuristic never selects skipped dependency, blocked or unmet prerequisite',()=>{
 const x=[n('costly',100),n('child',1,['costly']),n('blocked',1,[],'blocked'),n('blocked-child',1,['blocked']),n('missing',1,[],'pending',['fact']),n('missing-child',1,['missing']),...Array.from({length:13},(_,i)=>n('leaf'+i,2))]
 for(const budget of [0,5,13,30,110]){const p=selectOptimalFrontierOrder(x,budget);validate(x,budget,[],p);assert.equal(p.mode,'greedy-ready');assert.equal(p.optimalWithinModel,false);assert(!p.order.includes('blocked-child'));assert(!p.order.includes('missing-child'));if(budget<100)assert(!p.order.includes('child'))}
})
test('checked references require separately accepted exact set and closed prerequisites',()=>{
 const x=[n('root',2,[],'checked',['proof'],['proof']),n('child',1,['root'])]
 assert.throws(()=>selectOptimalFrontierOrder(x,1));assert.throws(()=>selectOptimalFrontierOrder(x,1,['root','foreign']))
 const p=selectOptimalFrontierOrder(x,1,['root']);assert.deepEqual(p.order,['child']);validate(x,1,['root'],p)
 assert.throws(()=>selectOptimalFrontierOrder([n('root'),n('child',1,['root'],'checked')],1,['child']))
 assert.throws(()=>selectOptimalFrontierOrder([n('root',1,[],'checked',['fact'],[])],1,['root']))
})
test('malformed IDs, duplicate nodes/edges/premises, sparse arrays, missing edges, cycles, invalid costs and budget fail closed',()=>{
 const invalid:FrontierNode[][]=[[n('x'),n('x')],[n('x',1,['absent'])],[n('x',1,['x'])],[n('x',1,['y']),n('y',1,['x'])],[n('x'),n('y',1,['x','x'])],[n('x',1,[],'pending',['a','a'])],[n('x',1,[],'pending',new Array(1))],[n('bad id')],...[0,-1,NaN,Infinity,1.5,FRONTIER_LIMITS.maxCostMs+1].map(c=>[n('x',c)])]
 for(const nodes of invalid)assert.throws(()=>selectOptimalFrontierOrder(nodes,100))
 for(const budget of [-1,1.5,NaN,Infinity,FRONTIER_LIMITS.maxCostMs+1])assert.throws(()=>selectOptimalFrontierOrder([n('x')],budget))
 assert.throws(()=>selectOptimalFrontierOrder(Array.from({length:FRONTIER_LIMITS.nodes+1},(_,i)=>n('x'+i)),100))
})
const scope:SiteDojoScope={ownerId:'Owner_A',projectId:'proj-synthetic-a',siteId:'Site_A',dojoId:'Dojo_A',neoId:'Neo_A',revisionDigest:'a'.repeat(64)}
test('descriptor binds exact opaque private references and revision via independent SHA-256; no operation/runtime or public embedding',async()=>{
 const d=await createSiteDojoInstanceDescriptor(scope),{bindingDigest,...basis}=d
 assert.equal(bindingDigest,createHash('sha256').update(canonicalJson(basis)).digest('hex'))
 assert.equal(d.scope.ownerId,scope.ownerId);assert.equal(d.scope.siteId,scope.siteId);assert.equal(d.scope.dojoId,scope.dojoId);assert.equal(d.scope.neoId,scope.neoId)
 assert.deepEqual(d.operations,[]);assert.equal(d.runtime,'unqualified');assert.equal(d.isolation,'unverified');assert.equal(d.execution,'none');assert.equal(d.productionAuthorized,false)
 assert(await verifySiteDojoInstanceDescriptor(scope,d));assert(Object.isFrozen(d));assert(Object.isFrozen(d.scope));assert(Object.isFrozen(d.operations))
 assert.deepEqual(await createSiteDojoInstanceDescriptor({...scope}),d)
 assert(!JSON.stringify(d).includes('siteTitle'));assert(!JSON.stringify(d).includes('forkId'));assert(!JSON.stringify(d).includes('pageIds'))
 for(const key of ['ownerId','projectId','siteId','dojoId','neoId','revisionDigest'] as const){const changed={...scope,[key]:key==='revisionDigest'?'b'.repeat(64):key==='projectId'?'proj-synthetic-b':'Changed_B'};const x=await createSiteDojoInstanceDescriptor(changed);assert.notEqual(x.bindingDigest,d.bindingDigest);assert(!await verifySiteDojoInstanceDescriptor(changed,d))}
})
test('descriptor rejects missing or transformed IDs, extra raw data, forged grants, tampered scope and digest',async()=>{
 const d=await createSiteDojoInstanceDescriptor(scope)
 for(const bad of [{...scope,ownerId:''},{...scope,siteId:' site_a '},{...scope,dojoId:'<script>'},{...scope,neoId:scope.dojoId},{...scope,revisionDigest:'abc'},{...scope,siteTitle:'Private title'}])await assert.rejects(()=>createSiteDojoInstanceDescriptor(bad))
 for(const bad of [{...d,operations:['/build']},{...d,productionAuthorized:true},{...d,runtime:'running'},{...d,isolation:'forked-site-package'},{...d,bindingDigest:'b'.repeat(64)},{...d,scope:{...scope,siteId:'Other'}},{...d,siteTitle:'Private title'}])assert(!await verifySiteDojoInstanceDescriptor(scope,bad))
})
