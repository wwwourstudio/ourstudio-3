import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createEngineeringReader} from '../src/server/engineeringInventory.ts'
import {createAdminRouter} from '../src/server/adminRoutes.ts'
import {engineeringFixture} from './admin-engineering-fixture.ts'
import express from 'express'
test('engineering reader validates immutable pins, exact provenance, topology, no extra payload and no runtime promotion',()=>{
 const f=engineeringFixture(),r=f.reader(),g=r.overview() as any,m=r.module(0) as any
 assert.equal(g.groups.length,3);assert.equal(g.leaves.length,2);assert.equal(g.productionAuthorized,false);assert(g.groups[0].children.includes('axiom:axiom-root'));assert.equal(g.leaves[1].status,'blocked');assert.equal(g.leaves[1].releaseEvidence,'unknown')
 assert.equal(m.module.symbols[0].name,'fixtureSymbol');assert(!JSON.stringify({g,m}).includes('never include private extra'));assert.equal(r.module(9),null)
 const mk=()=>createEngineeringReader({graph:f.pin(f.graph),inventory:f.pin(f.inventory),axiom:f.pin(f.axiom)})
 const original=f.graph.leaves[0].dependsOn;
 f.graph.groups[0].children.push('fixture.child');f.graph.leaves.push({...f.graph.leaves[0],id:'fixture.child',label:'Child',dependsOn:['fixture.leaf']});const hierarchy=createEngineeringReader({graph:f.pin(f.graph),inventory:f.pin(f.inventory)}).overview() as any;assert.deepEqual(hierarchy.verificationOrder,['fixture.leaf','fixture.child']);assert.deepEqual(hierarchy.leaves[0].affectedDependents,['fixture.child']);assert.deepEqual(hierarchy.leaves[1].affectedDependents,[]);f.graph.groups[0].children.pop();f.graph.leaves.pop();f.graph.leaves[0].dependsOn=['fixture.leaf'];assert.throws(mk);f.graph.leaves[0].dependsOn=original;f.graph.leaves[0].dependsOn=['missing'];assert.throws(mk);f.graph.leaves[0].dependsOn=original
 const pin=f.pin(f.graph);pin.sha256='0'.repeat(64);assert.throws(()=>createEngineeringReader({graph:pin,inventory:f.pin(f.inventory)}))
 f.inventory.commit='0'.repeat(40);assert.throws(mk)
})
test('engineering reads denied before authority; only dedicated verified owner gets pinned read-only metadata',async t=>{
 const reader=engineeringFixture().reader();let reads=0,allowed=true
 const app=express();app.use('/default',createAdminRouter());app.use('/no-snapshot',createAdminRouter({mode:'fixture',dedicatedAdminUid:'owner',authenticate:async()=>({uid:'owner',verified:true,platformAdmin:true}),readPlatformEvidence:async()=>[]}));app.use('/api/admin',createAdminRouter({mode:'fixture',dedicatedAdminUid:'owner',authenticate:async token=>token==='invalid'?null:{uid:token==='ordinary'?'ordinary':'owner',verified:token!=='unverified',platformAdmin:allowed&&token!=='no-role'},readPlatformEvidence:async()=>[],engineeringSnapshot:{overview:()=>{reads++;return reader.overview()},module:(n)=>{reads++;return reader.module(n)}}}))
 const s=app.listen(0,'127.0.0.1');await new Promise(r=>s.once('listening',r));t.after(()=>new Promise<void>(r=>s.close(()=>r())));const base='http://127.0.0.1:'+(s.address() as {port:number}).port
 const get=(path:string,token?:string)=>fetch(base+path,{headers:token?{Authorization:'Bearer '+token}:{}})
 for(const suffix of ['/engineering','/engineering/module/0']){assert.equal((await get('/api/admin'+suffix)).status,401);assert.equal((await get('/default'+suffix,'owner')).status,503);assert.equal((await get('/no-snapshot'+suffix,'owner')).status,503);for(const token of ['ordinary','no-role'])assert.equal((await get('/api/admin'+suffix,token)).status,403);for(const token of ['unverified','invalid'])assert.equal((await get('/api/admin'+suffix,token)).status,401)}
 assert.equal(reads,0);const g=await get('/api/admin/engineering','owner');assert.equal(g.headers.get('cache-control'),'no-store');assert.equal(g.status,200);assert.equal((await g.json()).productionAuthorized,false)
 const m=await get('/api/admin/engineering/module/0','owner');assert.equal(m.status,200);assert.equal((await m.json()).module.path,'src/fixture.ts');assert.equal(reads,2);assert.equal((await get('/api/admin/engineering/module/invalid','owner')).status,404);assert.equal(reads,2)
 allowed=false;assert.equal((await get('/api/admin/engineering','owner')).status,403);assert.equal((await get('/api/admin/engineering/module/0','owner')).status,403);assert.equal(reads,2)
})
