import assert from 'node:assert/strict'
import {test} from 'node:test'
import express from 'express'
import {canonicalJson,sha256,revisionDigest,releaseVersionSnapshot,REQUIRED_RELEASE_WIDTHS,isHostedPublicUrl} from '../src/releaseProtocol'
import {type StoredRevision,type PrivateRelease} from '../src/server/releaseGate'
import {type QualifiedRun,type OwnerConfirmation,type DesignTarget} from '../src/server/releaseDependencyGraph'
import {createReleaseRouter} from '../src/server/releaseRoutes'
import {hostingUrl,readHostedHttpsArtifact,type HostedReleaseAuthority} from '../src/server/hostedRelease'

test('independent HTTPS bytes must match exactly, only canonical provider root; no redirects/preview/demo',async()=>{
 const url='https://synthetic-site.web.app/',html='<h1>Exact HTML</h1>',digest=await sha256(html)
 let calls=0, responseUrl=url,body=html,contentType='text/html; charset=utf-8',status=200
 const fixtureFetch=async(input:RequestInfo|URL,init?:RequestInit)=>{
  calls++;assert.equal(input,url);assert.equal(init?.redirect,'error');assert.equal(init?.credentials,'omit');assert.equal(init?.cache,'no-store')
  const r=new Response(body,{status,headers:{'content-type':contentType}})
  Object.defineProperty(r,'url',{value:responseUrl});return r
 }
 assert.equal(await readHostedHttpsArtifact(url,digest,fixtureFetch as typeof fetch),true)
 for(const bad of ['http://synthetic-site.web.app/','https://evil.example/','https://synthetic-site.web.app/?preview=x','https://synthetic-site.web.app.evil.example/','https://user@synthetic-site.web.app/']){
  assert.equal(isHostedPublicUrl(bad),false);assert.equal(await readHostedHttpsArtifact(bad,digest,fixtureFetch as typeof fetch),false)
 }
 assert.equal(calls,1)
 body='Wrong body';assert.equal(await readHostedHttpsArtifact(url,digest,fixtureFetch as typeof fetch),false);body=html
 responseUrl='https://other-site.web.app/';assert.equal(await readHostedHttpsArtifact(url,digest,fixtureFetch as typeof fetch),false);responseUrl=url
 contentType='application/json';assert.equal(await readHostedHttpsArtifact(url,digest,fixtureFetch as typeof fetch),false);contentType='text/html'
 status=404;assert.equal(await readHostedHttpsArtifact(url,digest,fixtureFetch as typeof fetch),false)
})

test('actual release route: stage no live, exact owner/target, one idempotent activation, independent HTTPS only, unknown readback retry only',async t=>{
 const uid='owner-a',projectId='p1',slug='studio'
 const rev:StoredRevision={ownerId:uid,projectId,index:0,currentIndex:0,label:'V1',title:'Site',site:{buildPhase:'compiled',private:'not public'},manifestBody:'',manifestDigest:'',snapshotDigest:''}
 rev.snapshotDigest=await sha256('version:'+canonicalJson(releaseVersionSnapshot(rev)))
 rev.manifestBody=canonicalJson({current:0,versionRefs:[rev.snapshotDigest],name:rev.title});rev.manifestDigest=await sha256(rev.manifestBody)
 const request={slug,projectId,versionIndex:0,revisionDigest:await revisionDigest(projectId,0,releaseVersionSnapshot(rev))}
 const html='<h1>Exact owner site</h1>'
 let active:PrivateRelease|null=null,activationCalls=0,stageCalls=0,confirmation:OwnerConfirmation|null=null,updatedAtLabel='',httpsBody='Wrong HTML',targetId='firebase-hosting:synthetic-project/synthetic-site',revoke=false
 const journal=new Map<string,{run:QualifiedRun;attempt:'not-started'|'unknown'|'committed'}>()
 const env={rendererDigest:'a'.repeat(64),recipeDigest:'b'.repeat(64),connectorDigest:'c'.repeat(64),adapterVersion:'fixture/1'}
 const target=():DesignTarget=>({ownerId:uid,projectId,slug,targetId,connectorDigest:env.connectorDigest,activeReleaseId:active?.releaseId??null,activeArtifactDigest:active?.public.artifactDigest??null})
 const authority:HostedReleaseAuthority={
  async authenticate(token){return token===uid?{uid,verified:true}:token==='foreign'?{uid:'foreign',verified:true}:null},
  async loadRevision(owner,p,i){return owner===uid&&p===projectId&&i===0?rev:null},
  async inspectRevision(){return {requiredLeafIds:['heading'],requiredEndpointIds:[],unresolvedRequiredFields:[]}},
  async environment(){return env},
  async qualify(r,g,p){const artifactDigest=await sha256(html),d=await revisionDigest(r.projectId,r.index,releaseVersionSnapshot(r));return {html,receipts:['compiler','public-artifact',...REQUIRED_RELEASE_WIDTHS.map(w=>'responsive:'+w),...g.requiredLeafIds.map(id=>'leaf:'+id)].map(id=>({id,revisionDigest:d,artifactDigest,provenanceDigest:p,passed:true,authority:'server' as const}))}},
  async historicalRelease(){return null},async commitAtomically(){throw Error('Must not use staging-only direct commit')},
  async readPublic(){return active?.public??null},async list(){return []},async remove(){throw Error('Must not unpublish via local record')},
  async approvedTarget(owner,r){return !revoke&&owner===uid&&r.projectId===projectId&&r.slug===slug?target():null},
  async stageDesign(t,r){stageCalls++;return {targetId:t.targetId,releaseId:r.releaseId,artifactDigest:r.public.artifactDigest,stageId:'immutable-'+r.releaseId}},
  async saveRun(run){if(!journal.has(run.runId))journal.set(run.runId,{run,attempt:'not-started'});return true},
  async loadRun(owner,id){return owner===uid?journal.get(id)??null:null},
  async getConfirmation(){return confirmation},
  async recordOwnerConfirmation(c){const j=journal.get(c.runId);if(!j||j.attempt!=='not-started'||j.run.ownerId!==c.ownerId||j.run.release.public.artifactDigest!==c.artifactDigest||j.run.release.releaseId!==c.releaseId)return false;confirmation=c;return true},
  async activateDesignAtomically(run,c){const j=journal.get(run.runId)!;if(j.attempt!=='not-started'||revoke||canonicalJson(target())!==canonicalJson(run.target)||confirmation?.confirmationId!==c.confirmationId)return 'rejected';activationCalls++;j.attempt='unknown';confirmation=null;active=run.release;updatedAtLabel='2026-12-29T00:00:00Z';throw Error('Simulated lost provider activation response')},
  async readActiveDesign(){return active?{releaseId:active.releaseId,artifactDigest:active.public.artifactDigest}:null},
  async findHostedRun(owner,req){return owner===uid?[...journal.values()].find(j=>canonicalJson(j.run.request)===canonicalJson(req))?.run.runId??null:null},
  async listHostedRuns(owner){return owner===uid?[...journal.keys()].map(runId=>({runId,updatedAtLabel})):[]}
 }
 const fakeHttps:typeof fetch=async(input,init)=>{
  assert.equal(input,'https://synthetic-site.web.app/');assert.equal(init?.redirect,'error');assert.equal(init?.credentials,'omit')
  // Synthetic independent host response, never contacting an actual provider.
  const r=new Response(httpsBody,{headers:{'content-type':'text/html'}})
  Object.defineProperty(r,'url',{value:input});return r
 }
 const app=express();app.use('/api/release',createReleaseRouter(undefined,authority,(u,d)=>readHostedHttpsArtifact(u,d,fakeHttps)))
 app.use('/unconfigured',createReleaseRouter())
 const server=app.listen(0,'127.0.0.1')
 await new Promise<void>(r=>server.once('listening',r));t.after(()=>new Promise<void>(r=>{server.close(()=>r())}))
 const base='http://127.0.0.1:'+(server.address() as {port:number}).port
 const call=(path:string,body?:unknown,owner=uid)=>fetch(base+'/api/release'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+owner,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})})
 assert.equal((await (await call('/status')).json()).mode,'hosted')
 assert.equal((await fetch(base+'/unconfigured/publish',{method:'POST',body:'private'})).status,503)
 assert.equal((await call('/stage',request,'foreign')).status,403)
 assert.equal((await call('/stage',{...request,url:'https://evil.invalid/'})).status,400)
 targetId='https://evil.invalid';assert.equal((await call('/stage',request)).status,403);assert.equal(stageCalls,0)
 targetId='firebase-hosting:synthetic-project/synthetic-site'
 assert.equal(hostingUrl(target()),'https://synthetic-site.web.app/')
 const staged=await (await call('/stage',request)).json()
 assert.equal(staged.status,'awaiting-confirmation');assert.equal(staged.hostingVerified,undefined);assert.equal(activationCalls,0);assert.equal(active,null)
 assert.equal((await (await call('/stage',request)).json()).runId,staged.runId);assert.equal(stageCalls,1)
 assert.equal((await (await call('/hosted/'+staged.runId)).json()).status,'awaiting-confirmation');assert.equal(activationCalls,0)
 assert.deepEqual(await (await call('/owned')).json(),[])
 assert.equal((await call('/publish',{runId:staged.runId},'foreign')).status,404)
 assert.equal((await call('/publish',{runId:staged.runId,html:'invented'})).status,400)
 revoke=true;assert.equal((await call('/publish',{runId:staged.runId})).status,409);assert.equal(activationCalls,0);revoke=false
 const lost=await call('/publish',{runId:staged.runId});assert.equal(lost.status,409);assert.equal((await lost.json()).status,'activation-unknown');assert.equal(activationCalls,1)
 assert.deepEqual(await (await call('/owned')).json(),[])
 const rereview=await (await call('/stage',request)).json();assert.equal(rereview.status,'readback-only');assert.equal(rereview.runId,staged.runId);assert.equal(stageCalls,1)
 assert.equal((await call('/publish',{runId:staged.runId})).status,409);assert.equal(activationCalls,1)
 httpsBody=html
 const confirmed=await (await call('/hosted/'+staged.runId)).json()
 assert.equal(confirmed.status,'confirmed');assert.equal(confirmed.hostingVerified,true);assert.equal(confirmed.url,'https://synthetic-site.web.app/');assert.equal(confirmed.artifactDigest,await sha256(html));assert.equal(activationCalls,1)
 assert.equal((await (await call('/publish',{runId:staged.runId})).json()).status,'confirmed');assert.equal(activationCalls,1)
 const owned=await (await call('/owned')).json();assert.equal(owned.length,1);assert.equal(owned[0].url,confirmed.url)
 assert.equal((await fetch(base+'/api/release/owned/studio',{method:'DELETE',headers:{Authorization:'Bearer '+uid}})).status,503)
})
