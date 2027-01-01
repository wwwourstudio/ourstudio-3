import assert from 'node:assert/strict'
import {test} from 'node:test'
import express from 'express'
import {createHash} from 'node:crypto'
import {createAdminRouter} from '../src/server/adminRoutes'
import {createOwnerCiPort,type OwnerCiGrant} from '../src/server/githubOwnerCi'
import {ownerCiRequestIdentity} from '../src/ownerSourceCi'
import type {PrivateAdminStore} from '../src/server/firebasePrivateAdmin'
import {EMPTY_MATRIX_DRAFT,validateMatrixDraft} from '../src/matrixGraphDraft'
import {buildMatrixGraph} from '../src/matrixGraph'
const base='a'.repeat(40),request={recipe:'static-class' as const,base,label:{path:'src/components/Fixture.tsx',before:'text-sm',after:'text-lg',kind:'className' as const},candidateBranch:true as const},id=createHash('sha256').update(ownerCiRequestIdentity(request)).digest('hex')
test('exact owner reservation absence is distinct from unavailable, malformed and foreign records',async()=>{
 const rows=new Map<string,Record<string,unknown>>(),store:PrivateAdminStore={get:async p=>rows.get(p)??null,transaction:async fn=>fn({get:async p=>rows.get(p)??null,set:(p,v)=>{rows.set(p,v)},create:(p,v)=>{assert(!rows.has(p));rows.set(p,v)}})}
 const grant:OwnerCiGrant={token:'fixture-only',actor:'fixture-source[bot]',repositoryId:1514777180,permissions:{actions:'write',contents:'read',metadata:'read'},expiresAt:Date.now()+60000};let available=true,providerPosts=0
 const provider:typeof fetch=async(input,init)=>{const u=new URL(String(input));if(u.pathname.endsWith('/git/ref/heads/main'))return Response.json({ref:'refs/heads/main',object:{type:'commit',sha:base}});if(u.pathname.endsWith('/dispatches')){providerPosts++;return new Response(null,{status:204})}if(u.pathname.endsWith('/runs'))return Response.json({workflow_runs:[]});throw Error('Unexpected fixture call')}
 const ownerCi=createOwnerCiPort({uid:'owner',root:'test',store,grant:async()=>available?grant:null,fetcher:provider}),app=express(),authority={mode:'fixture' as const,dedicatedAdminUid:'owner',readPlatformEvidence:async()=>[],ownerCi,async authenticate(token:string){return token==='owner'?{uid:'owner',verified:true,platformAdmin:true}:token==='other'?{uid:'other',verified:true,platformAdmin:false}:null}}
 app.use('/api/admin',createAdminRouter(authority));const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r))
 const addr=server.address() as {port:number},url='http://127.0.0.1:'+addr.port+'/api/admin/source-ci/run?base='+base+'&requestId='+id,get=(token='owner')=>fetch(url,{headers:{Authorization:'Bearer '+token}})
 try{
  assert.equal((await get('other')).status,403)
  const absent=await get();assert.equal(absent.status,404);assert.deepEqual(await absent.json(),{schema:'ourstudio.owner-ci-run-absence.v1',base,requestId:id,reservation:'absent'});assert.equal(providerPosts,0)
  const key='test/sourceCiJobs/'+id;rows.set(key,{ownerKey:'foreign',requestId:id,base,state:'reserved'});assert.equal((await get()).status,503);rows.delete(key)
  assert.equal((await ownerCi.dispatch(request,async()=>true))?.state,'accepted-not-confirmed');assert.equal(providerPosts,1)
  available=false;assert.equal((await get()).status,503);assert.equal(await ownerCi.reservationStatus!(base,id),'present')
  available=true;const recovered=await get();assert.equal(recovered.status,200);assert.equal((await recovered.json()).state,'unknown');assert.equal(providerPosts,1)
  assert.equal((await ownerCi.dispatch(request,async()=>true))?.state,'unknown');assert.equal(providerPosts,1)
 }finally{await new Promise<void>(r=>server.close(()=>r()))}
})
test('main promotion recovery is a planned canonical graph with eight seven-level atomic terminals',()=>{
 assert(validateMatrixDraft(EMPTY_MATRIX_DRAFT));const all=buildMatrixGraph({rendered:[],modules:null,agents:[],tasks:null,conversation:null,candidates:[]})
 const find=(n:typeof all,id:string):typeof all|undefined=>n.id===id?n:n.children.map(c=>find(c,id)).find(Boolean),parent=find(all,'matrix-v5-release-recovery-v2')!,graph=parent.children.find(n=>n.id==='matrix-v5-main-promotion-recovery-v1')!
 assert(graph);assert.equal(graph.children.length,8);let count=0,leaves=0
 const walk=(n:typeof all,d:number)=>{count++;assert(n.matrixContract?.inputs.length);assert(n.matrixContract.outputs.length);assert(n.matrixContract.checks.length);assert(n.sublabel.startsWith('Planned'));if(!n.children.length){assert(d>=7);leaves++;assert.equal(n.matrixContract.inputs.length,1);assert.equal(n.matrixContract.outputs.length,1);assert.equal(n.matrixContract.checks.length,1)}n.children.forEach(c=>walk(c,d+1))}
 walk(graph,0);assert.equal(count,57);assert.equal(leaves,8)
})
