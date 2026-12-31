import {test} from 'node:test'
import assert from 'node:assert/strict'
import {nativeNeoTeacherIntent} from '../src/nativeNeoChat.ts'
import {localNativeNeoApp} from '../src/server/localNativeNeo.ts'
import {createNativeNeoLeaf} from '../src/server/nativeNeoLeaf.ts'
import {createServer} from 'node:net'
import {request as httpRequest} from 'node:http'
test('explicit native teacher request parser accepts only six supplied measured values; never turns a generic task into GPU work',()=>{
 assert.deepEqual(nativeNeoTeacherIntent('Native GPU teacher: .1, 0.2, .3, 0.4, .5, .6'),{kind:'run',state:[.1,.2,.3,.4,.5,.6]})
 for(const phrase of ['Native GPU teacher','native GPU teacher: 0,0,0,0,0,2','native GPU teacher: 0,0,0,0,NaN,1','native GPU teacher: 0,0,0,0,0,0 and publish','native GPU teacher: 0,0,0,0,0'])assert.equal(nativeNeoTeacherIntent(phrase).kind,'clarify')
 for(const phrase of ['Use GPU','Fix the website','hi Dojo','Can you run native GPU teacher tomorrow?'])assert.equal(nativeNeoTeacherIntent(phrase).kind,'other')
})
test('fixed native loopback service exposes no source, device or CI capability; hostile origin, host, role refused',async t=>{
 const f=createServer();await new Promise<void>(r=>f.listen(0,'127.0.0.1',r));const port=(f.address() as {port:number}).port;await new Promise<void>(r=>f.close(()=>r()))
 const revision='a'.repeat(40),authority={mode:'runtime' as const,dedicatedAdminUid:'owner',readPlatformEvidence:async()=>[],authenticate:async(token:string)=>token==='owner'?{uid:'owner',verified:true,platformAdmin:true}:token==='ordinary'?{uid:'ordinary',verified:true,platformAdmin:false}:null,nativeNeo:{leaf:createNativeNeoLeaf({executable:'/not-configured',sha256:'0'.repeat(64)}),revision}}
 const server=localNativeNeoApp(authority,port).listen(port,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));t.after(()=>new Promise<void>(r=>server.close(()=>r())))
 const base='http://127.0.0.1:'+port+'/api/admin',origin='https://ourstudio.world',endpoint='/native-neo/teacher'
 const req=(route:string,token='owner',o=origin,host='127.0.0.1:'+port)=>fetch(base+route,{headers:{origin:o,host,authorization:'Bearer '+token}})
 assert.equal((await req(endpoint+'/status','owner','https://evil.test')).status,403)
 assert.equal(await new Promise<number|undefined>((resolve,reject)=>{const r=httpRequest(base+endpoint+'/status',{headers:{origin,host:'evil.test',authorization:'Bearer owner'}},res=>{res.resume();resolve(res.statusCode)});r.on('error',reject);r.end()}),403)
 assert.equal((await req(endpoint+'/status','ordinary')).status,403)
 assert.equal((await req(endpoint+'/status','bad')).status,401)
 assert.deepEqual(await (await req(endpoint+'/status')).json(),{available:true,revision})
 for(const route of ['/source-ci','/system-project','/device/status','/work-queue','/graph'])assert.equal((await req(route)).status,403)
 assert.equal((await fetch(base+endpoint,{method:'OPTIONS',headers:{origin,'access-control-request-method':'POST','access-control-request-headers':'authorization,content-type'}})).status,204)
 assert.equal((await fetch(base+endpoint,{method:'OPTIONS',headers:{origin,'access-control-request-method':'POST','access-control-request-headers':'x-evil'}})).status,403)
 assert.equal((await fetch(base+endpoint,{method:'POST',headers:{origin,authorization:'Bearer owner','content-type':'text/plain'},body:'bad'})).status,415)
})
