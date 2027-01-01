import {test} from 'node:test'
import {createServer} from 'node:net'
import assert from 'node:assert/strict'
import {localOwnerCiApp} from '../src/server/localOwnerCi'
const origin='https://ourstudio.world'
test('compiled Home preview route is default-off, explicit POST only, exact origin and owner before bounded admission',async()=>{
 let invoked=0
 const authority={mode:'fixture' as const,dedicatedAdminUid:'owner',readPlatformEvidence:async()=>[],async authenticate(token:string){return token==='owner'?{uid:'owner',verified:true,platformAdmin:true}:token==='ordinary'?{uid:'ordinary',verified:true,platformAdmin:false}:null},ownerCi:{async base(){return 'a'.repeat(40)},async dispatch(){return null},async status(){return null}}}
 for(const enabled of [false,true]){
 const reservation=createServer();await new Promise<void>(resolve=>reservation.listen(0,'127.0.0.1',resolve));const port=(reservation.address() as {port:number}).port;await new Promise<void>(r=>reservation.close(()=>r()))
  const app=localOwnerCiApp(authority,port,undefined,undefined,undefined,undefined,undefined,enabled?async()=>{invoked++;return null}:undefined),server=app.listen(port,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));const url='http://127.0.0.1:'+port+'/api/admin/source-ci/preview-home'
  try{
   const headers={Origin:origin,Authorization:'Bearer owner','Content-Type':'application/json'},post={method:'POST',headers,body:'{}'}
   assert.equal((await fetch(url,post)).status,enabled?400:403)
   assert.equal((await fetch(url,{method:'GET',headers})).status,403)
   assert.equal((await fetch(url,{...post,headers:{...headers,Origin:'https://wrong.example'}})).status,403)
   assert.equal((await fetch(url,{...post,headers:{...headers,Authorization:'Bearer ordinary'}})).status,403)
   assert.equal((await fetch(url,{...post,headers:{Origin:origin,'Content-Type':'application/json'}})).status,enabled?401:403)
   const pre=await fetch(url,{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,content-type'}});assert.equal(pre.status,enabled?204:403)
   assert.equal(invoked,0)
  }finally{await new Promise<void>(r=>server.close(()=>r()))}
 }
})
