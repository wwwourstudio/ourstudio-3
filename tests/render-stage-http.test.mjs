// Actual standalone server entry smoke using only synthetic identifiers and loopback.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import express from 'express'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
const origin='https://ourstudio-stage-fixture.onrender.com'
const env={NODE_ENV:'production',OURSTUDIO_RENDER_STAGE:'review-only',OURSTUDIO_RENDER_STAGE_ORIGIN:origin,RENDER_EXTERNAL_URL:origin,VITE_OURSTUDIO_STAGING_ORIGIN:origin,VITE_OURSTUDIO_STAGING_RENDER_ORIGIN:origin,VITE_OURSTUDIO_FIREBASE_TARGET:'staging',VITE_OURSTUDIO_STAGING_PROJECT_ID:'ourstudio-dojo-staging',VITE_OURSTUDIO_STAGING_DATABASE_ID:'(default)',VITE_OURSTUDIO_STAGING_API_KEY:'AIza'+'A'.repeat(35),VITE_OURSTUDIO_STAGING_APP_ID:'1:123456:web:abcd1234',VITE_OURSTUDIO_STAGING_MESSAGING_SENDER_ID:'123456',VITE_OURSTUDIO_STAGING_AUTH_DOMAIN:'ourstudio-dojo-staging.firebaseapp.com',OURSTUDIO_AXIOM_PLAN_ONLY:'0',PORT:'32123'}
test('standalone staging entry serves exact built client and preserves all unavailable boundaries',async()=>{
 Object.assign(process.env,env)
 const listen=express.application.listen
 let server,ready
 const started=new Promise(r=>ready=r)
 express.application.listen=function(_port,_host,callback){server=listen.call(this,0,'127.0.0.1',()=>{callback?.();ready()});return server}
 try{
  await import('../server.render-staging.ts');await started
  const url='http://127.0.0.1:'+server.address().port
  const health=await fetch(url+'/healthz');assert.equal(health.status,200);assert.equal(health.headers.get('cache-control'),'no-store')
  assert.deepEqual(await health.json(),{state:'ready',scope:'review-only-staging',runtime:'unavailable',productionAuthorized:false})
  const index=await fetch(url+'/');assert.equal(index.status,200);assert.equal(await index.text(),readFileSync(resolve('dist','index.html'),'utf8'))
  assert.equal((await fetch(url+'/ourstudio-render-stage.json')).status,404);assert.equal((await fetch(url+'/ourstudio-stage-build.json')).status,404)
  for(const path of ['/api/private-dojo/status','/api/stage-owner/session','/api/stage-owner/projects','/api/admin/engineering','/api/release/status','/api/repository/status']){
   const r=await fetch(url+path);assert.equal(r.status,503);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal((await r.json()).productionAuthorized,false)
  }
  for(const path of ['/api/ai/plan','/api/ai/edit','/api/ai/media/image','/api/ai/chat','/api/ai/video','/api/private-dojo/execute','/api/stage-owner/projects/proj-fixture-one','/api/release/publish']){
   const r=await fetch(url+path,{method:'POST',headers:{'content-type':'application/json'},body:'{synthetic malformed review body'});assert.equal(r.status,503,path);assert.equal(r.headers.get('cache-control'),'no-store')
  }
  const status=await fetch(url+'/api/ai/status');assert.equal(status.status,200);assert.equal(status.headers.get('cache-control'),'no-store')
 }finally{express.application.listen=listen;if(server)await new Promise(r=>server.close(r))}
})
