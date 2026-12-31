import {test} from 'node:test'
import assert from 'node:assert/strict'
import {appendOwnerGraphTasks,type OwnerGraphTask} from '../src/ownerAdminGraphContract'
import {auditInputDigest,makeAuditInput,isGraphAuditCommand,registeredAuditTask,topologyInput,workerAuditReceipt,finalizeLocalGraphAudit,verifyLocalGraphAudit} from '../src/ownerGraphAuditContract'
import {neoAuditTopology} from '../src/ownerGraphAuditNeo'
import {independentlyAuditTopology} from '../src/ownerGraphAuditVerifier'
import type {QueueNode,QueueView} from '../src/server/adminWorkQueue'
const node=(id:string,children:string[],dependsOn:string[]=children):QueueNode=>({id,label:id,children,dependsOn,historical:'O',status:'planned',workerId:'Neo-'+id,receipt:null})
const base:QueueView={schema:'ourstudio.admin-work-queue.v1',root:'root',seedDigest:'a'.repeat(64),sourceRunner:'not-configured',planner:'deterministic-scaffold',nodes:[node('root',['one','two']),node('one',[]),node('two',[],['one'])]}
const row:OwnerGraphTask={ownerUid:'fixture',id:'task-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',index:1,label:'Audit dependency graph',status:'planned'}
const scope='b'.repeat(64),attempt='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
test('exact registered graph audit creates two planned leaves; no fabricated execution',()=>{const g=appendOwnerGraphTasks(base,[row]);assert.equal(g.nodes.length,6);assert(registeredAuditTask(g,row.id));assert.equal(g.nodes.filter(n=>n.receipt||n.sourceReceipt||n.status==='verified').length,0);assert.equal(isGraphAuditCommand('Audit dependency graph and rewrite source'),false);assert.equal(isGraphAuditCommand('Audit dependencies'),false);assert(!registeredAuditTask(base,row.id));assert(!registeredAuditTask(appendOwnerGraphTasks(base,[{...row,label:'Fix the graph'}]),row.id))})
test('independent worker topology algorithms agree and exact receipt rejects altered task, graph, attempt, worker or result',async()=>{const g=appendOwnerGraphTasks(base,[row]),i=await makeAuditInput(g,row.id,scope,attempt);const result=neoAuditTopology(i.topology),v=independentlyAuditTopology(i.topology);assert.deepEqual(result,v);assert.deepEqual(result,{nodes:6,leaves:4,parentEdges:5,prerequisites:5});const nr=await workerAuditReceipt(i,i.leafIds[0],attempt+':neo',result),vr=await workerAuditReceipt(i,i.leafIds[1],attempt+':verify',v),r=await finalizeLocalGraphAudit(i,nr,vr,new Date(0).toISOString());assert.equal(r.inputDigest,await auditInputDigest(i));assert.equal(await verifyLocalGraphAudit(g,scope,r),true);const changed=structuredClone(g);changed.nodes[1].label='Changed exact graph';assert.equal(await verifyLocalGraphAudit(changed,scope,r),false);assert.equal(await verifyLocalGraphAudit(g,'c'.repeat(64),r),false);assert.equal(await verifyLocalGraphAudit(g,scope,{...r,attempt:'cccccccc-cccc-cccc-cccc-cccccccccccc'}),false);assert.equal(await verifyLocalGraphAudit(g,scope,{...r,receiptDigest:'c'.repeat(64)}),false);await assert.rejects(finalizeLocalGraphAudit(i,nr,{...vr,instanceId:nr.instanceId},new Date(0).toISOString()));await assert.rejects(finalizeLocalGraphAudit(i,nr,{...vr,result:{...v,prerequisites:9}},new Date(0).toISOString()));assert.equal(g.nodes.filter(n=>n.receipt||n.status==='verified').length,0)})
test('both independent algorithms reject missing duplicate or cyclic dependencies and invalid hierarchy',async()=>{const t=(await topologyInput(base)).topology;for(const alter of [
 (x:typeof t)=>x.nodes[1].dependsOn.push('missing'),
 (x:typeof t)=>x.nodes[1].dependsOn.push('two'),
 (x:typeof t)=>x.nodes[0].children.push('one'),
 (x:typeof t)=>x.nodes[0].children.pop(),
 (x:typeof t)=>x.nodes[2].children.push('root'),
 (x:typeof t)=>x.nodes[2].dependsOn.push('one')
]){const x=structuredClone(t);alter(x);assert.throws(()=>neoAuditTopology(x));assert.throws(()=>independentlyAuditTopology(x))}})
test('deep 7,000 node graph uses bounded iterative traversal and exact parity',()=>{const n=7000,nodes=Array.from({length:n},(_,j)=>({id:String(j),label:'Node '+j,children:j+1<n?[String(j+1)]:[],dependsOn:j+1<n?[String(j+1)]:[]}));const t={root:'0',seedDigest:'a'.repeat(64),nodes};assert.deepEqual(neoAuditTopology(t),{nodes:n,leaves:1,parentEdges:n-1,prerequisites:n-1});assert.deepEqual(independentlyAuditTopology(t),neoAuditTopology(t))})
