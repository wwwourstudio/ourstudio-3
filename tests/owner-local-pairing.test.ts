import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import {createOwnerLocalPairing,isLocalRequest,exactPairRevision} from '../src/server/ownerLocalPairing'
const scope={projectId:'proj-pair-test',version:3,siteDigest:'a'.repeat(64)}
async function fixture(){
 let code='',now=1_000_000
 const prior=Date.now,log=console.log
 Date.now=()=>now;console.log=(s)=>{code=String(s).match(/[a-f0-9]{64}$/)?.[0]??''}
 const p=createOwnerLocalPairing();console.log=log
 const app=express()
 app.use((req,res,next)=>{if(!isLocalRequest(req)){res.status(403).end();return}next()})
 app.post('/pair',p.prePair,express.json({limit:'1kb'}),p.pairHandler)
 app.post('/task',p.authorize,express.json({limit:'1kb'}),(req,res)=>{res.status(exactPairRevision(res,req.body)?200:409).end()})
 const server=app.listen(0,'127.0.0.1')
 await new Promise<void>(r=>server.once('listening',()=>r()))
 const base='http://127.0.0.1:'+ (server.address() as {port:number}).port
 const post=(path:string,token:string,body:unknown=scope,origin=base)=>fetch(base+path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Origin:origin,'Sec-Fetch-Site':'same-origin'},body:JSON.stringify(body)})
 return {code,p,post,advance:(delta:number)=>{now+=delta},close:async()=>{Date.now=prior;await new Promise<void>(resolve=>server.close(()=>resolve()))}}
}
test('one-use bootstrap, exact scope, secret never reused, wrong origin/tuple/expiry blocked',async()=>{
 const f=await fixture()
 try{
  assert.equal((await f.post('/task',f.code)).status,403)
  assert.equal((await f.post('/pair','0'.repeat(64))).status,403)
  const response=await f.post('/pair',f.code);assert.equal(response.status,200);const session=await response.json()
  assert.equal(f.p.status().pairingAvailable,false);assert.equal(f.p.status().sessionAvailable,true)
  assert.deepEqual(session.scope,scope);assert.equal(session.productionAuthorized,false)
  assert.equal((await f.post('/pair',f.code)).status,403)
  assert.equal((await f.post('/task',session.token)).status,200)
  assert.equal((await f.post('/task',session.token,{...scope,version:4})).status,409)
  assert.equal((await f.post('/task',session.token,{...scope,projectId:'proj-foreign'})).status,409)
  assert.equal((await f.post('/task',session.token,{...scope,siteDigest:'b'.repeat(64)})).status,409)
  assert.equal((await f.post('/task',session.token,scope,'https://foreign.invalid')).status,403)
  f.advance(15*60_000);assert.equal((await f.post('/task',session.token)).status,403);assert.equal(f.p.status().sessionAvailable,false)
 }finally{await f.close()}
})
test('five wrong attempts and expired bootstrap do not pair',async()=>{
 const f=await fixture();try{for(let i=0;i<5;i++)assert.equal((await f.post('/pair','0'.repeat(64))).status,403);assert.equal((await f.post('/pair',f.code)).status,403)}finally{await f.close()}
 const expired=await fixture();try{expired.advance(5*60_000);assert.equal((await expired.post('/pair',expired.code)).status,403)}finally{await expired.close()}
})
