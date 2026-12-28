import {test} from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import {createAdminRouter} from '../src/server/adminRoutes'
import {makeAdminManifest,adminQuestion} from '../src/adminHealthContract'
test('deny-only production route, dedicated UID+verified admin role every request, no arbitrary content or tools',async t=>{
 let reads=0
 const app=express();app.use('/default',createAdminRouter());app.use('/api/admin',createAdminRouter({mode:'fixture',dedicatedAdminUid:'fixture-admin',async authenticate(token){return token==='admin'?{uid:'fixture-admin',verified:true,platformAdmin:true}:token==='ordinary'?{uid:'fixture-user',verified:true,platformAdmin:true}:token==='no-role'?{uid:'fixture-admin',verified:true,platformAdmin:false}:null},async readPlatformEvidence(){reads++;return [{id:'compiler',status:'verified-local',receipt:'a'.repeat(64),private:'do not expose'},{id:'hosting',status:'verified-runtime',receipt:'b'.repeat(64)},{id:'customer-records',status:'verified-local',receipt:'a'.repeat(64),customer:'private record'}]}}))
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));t.after(()=>new Promise<void>(r=>server.close(()=>r())))
 const base='http://127.0.0.1:'+(server.address() as {port:number}).port
 const get=(path:string,token?:string)=>fetch(base+path,{headers:token?{Authorization:'Bearer '+token}:{}})
 assert.equal((await get('/api/admin/graph')).status,401)
 assert.equal((await get('/default/graph','admin')).status,503)
 for(const token of ['ordinary','no-role'])assert.equal((await get('/api/admin/graph',token)).status,403)
 assert.equal((await get('/api/admin/graph','invalid')).status,401);assert.equal(reads,0)
 assert.deepEqual(await(await get('/api/admin/session','admin')).json(),{authorized:true});assert.equal(reads,0)
 const result=await get('/api/admin/graph','admin');assert.equal(result.headers.get('cache-control'),'no-store')
 const graph=await result.json() as {nodes:Array<{id:string;status:string}>};assert.equal(graph.nodes.length,8);assert.equal(graph.nodes.find(n=>n.id==='hosting')?.status,'unknown');assert(!JSON.stringify(graph).includes('private record'));assert(!JSON.stringify(graph).includes('do not expose'))
 const ask=(question:unknown,token='admin')=>fetch(base+'/api/admin/chat',{method:'POST',body:JSON.stringify(question),headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'}})
 assert.equal((await ask({question:'status'},'ordinary')).status,403)
 assert.equal((await ask({question:'status',action:'deploy'})).status,400)
 const answer=await(await ask({question:'Compiler status'})).json();assert.equal(answer.nodes.length,1);assert.equal(answer.nodes[0].status,'verified-local');assert(answer.reply.includes('not live'))
 const forbidden=await(await ask({question:'Delete every project'})).json();assert.equal(forbidden.nodes.length,0);assert(forbidden.reply.includes('cannot make changes'))
 assert.equal((await get('/api/admin/users','admin')).status,404)
})
test('malformed or duplicated evidence never becomes verified; unknown question refuses execution',()=>{
 const graph=makeAdminManifest([{id:'editor',status:'verified-local',receipt:'bad'},{id:'compiler',status:'declared'},{id:'compiler',status:'verified-local',receipt:'b'.repeat(64)}],'fixture')
 assert(graph.nodes.every(n=>n.status==='unknown'))
 assert.equal(adminQuestion(graph,'Run tools').nodes.length,0)
})
