import assert from 'node:assert/strict'
import {test} from 'node:test'
import express from 'express'
import {revisionDigest,sha256,REQUIRED_RELEASE_WIDTHS} from '../src/releaseProtocol'
import {releaseExactRevision,readReleaseRequest, type ReleaseAuthority, type StoredRevision,type PrivateRelease, type ServerReceipt} from '../src/server/releaseGate'
import {createReleaseRouter} from '../src/server/releaseRoutes'

async function fixture(){
  let rev:StoredRevision={ownerId:'owner-a',projectId:'p-a',index:0,currentIndex:0,title:'Public title',label:'V1',site:{buildPhase:'compiled',buildPlan:{private:'SECRET'}}}
  const html='<h1>Public title</h1>'
  let graph={requiredLeafIds:['heading'],requiredEndpointIds:['contact'],unresolvedRequiredFields:[] as string[]}
  let editReceipts:(r:ServerReceipt[])=>ServerReceipt[]=r=>r
  let allowCommit=true
  const history:PrivateRelease[]=[]
  let active:PrivateRelease|null=null
  const authority:ReleaseAuthority={
    async authenticate(token){return token==='local-a'?{uid:'owner-a',verified:true}:token==='local-b'?{uid:'owner-b',verified:true}:null},
    async loadRevision(uid,p,i){return rev.ownerId===uid&&rev.projectId===p&&rev.index===i?rev:null},
    async inspectRevision(){return graph},
    async qualify(r,g){
      const digest=await revisionDigest(r.projectId,r.index,r.site), artifactDigest=await sha256(html)
      const ids=['compiler','public-artifact',...REQUIRED_RELEASE_WIDTHS.map(w=>'responsive:'+w),...g.requiredLeafIds.map(id=>'leaf:'+id),...g.requiredEndpointIds.map(id=>'endpoint:'+id)]
      return {html,receipts:editReceipts(ids.map(id=>({id,revisionDigest:digest,artifactDigest,passed:true,authority:'server',...(id.startsWith('endpoint:')?{endpoint:{real:true,demo:false}}:{})})))}
    },
    async historicalRelease(uid,slug,id){return history.find(r=>r.ownerId===uid&&r.public.slug===slug&&r.releaseId===id)??null},
    async commitAtomically(request,result){
      if(!allowCommit || result.ownerId!==rev.ownerId || (!request.rollbackReleaseId && rev.currentIndex!==request.versionIndex)||await revisionDigest(rev.projectId,rev.index,rev.site)!==request.revisionDigest||active&&active.ownerId!==result.ownerId)return false
      active=result;history.push(result);return true
    },
    async readPublic(slug){return active?.public.slug===slug?active.public:null},
    async list(uid){return active?.ownerId===uid?[{slug:active.public.slug,title:active.public.title,versionLabel:active.public.versionLabel,updatedAtLabel:'fixture'}]:[]},
    async remove(uid,slug){if(active?.ownerId!==uid||active.public.slug!==slug)return false;active=null;return true},
  }
  const req={slug:'site-a',projectId:'p-a',versionIndex:0,revisionDigest:await revisionDigest(rev.projectId,rev.index,rev.site)}
  return {authority,req,history,get active(){return active},setRev:(r:StoredRevision)=>rev=r,get rev(){return rev},setGraph:(g:typeof graph)=>graph=g,setReceipts:(f:typeof editReceipts)=>editReceipts=f,blockCommit:()=>{allowCommit=false}}
}
test('server exact revision, owner, leaves, responsive evidence and actual endpoint receipts are mandatory',async()=>{
  const f=await fixture()
  await assert.rejects(releaseExactRevision(f.authority,'owner-b',f.req),/Private revision/)
  await assert.rejects(releaseExactRevision(f.authority,'owner-a',{...f.req,revisionDigest:'a'.repeat(64)}),/Saved revision changed/)
  assert.throws(()=>readReleaseRequest({...f.req,receipts:[{passed:true}]}),/client evidence/)
  f.setGraph({requiredLeafIds:['heading'],requiredEndpointIds:[],unresolvedRequiredFields:['business-name']})
  await assert.rejects(releaseExactRevision(f.authority,'owner-a',f.req),/inputs/)
  f.setGraph({requiredLeafIds:['heading'],requiredEndpointIds:['contact'],unresolvedRequiredFields:[]})
  for(const id of ['compiler','leaf:heading','responsive:320','endpoint:contact']){
    f.setReceipts(rows=>rows.filter(r=>r.id!==id))
    await assert.rejects(releaseExactRevision(f.authority,'owner-a',f.req),/Missing or invalid/)
  }
  f.setReceipts(rows=>rows.map(r=>r.id==='endpoint:contact'?{...r,endpoint:{real:false,demo:true}}:r))
  await assert.rejects(releaseExactRevision(f.authority,'owner-a',f.req),/Missing or invalid/)
  f.setReceipts(rows=>rows.map(r=>({...r,artifactDigest:'b'.repeat(64)})))
  await assert.rejects(releaseExactRevision(f.authority,'owner-a',f.req),/Missing or invalid/)
  assert.equal(f.history.length,0)
  f.setReceipts(rows=>rows)
  f.setRev({...f.rev,site:{...f.rev.site,modules:[{type:'store'}]}})
  await assert.rejects(releaseExactRevision(f.authority,'owner-a',{...f.req,revisionDigest:await revisionDigest(f.rev.projectId,f.rev.index,f.rev.site)}),/demo modules/)
  f.setRev({...f.rev,site:{...f.rev.site,modules:undefined}})
  const first=await releaseExactRevision(f.authority,'owner-a',f.req)
  assert(!JSON.stringify(first.public).includes('SECRET'))
  assert.equal(first.public.html,'<h1>Public title</h1>')
  await assert.rejects(releaseExactRevision(f.authority,'owner-a',{...f.req,rollbackReleaseId:'b'.repeat(64)}),/Rollback/)
  f.setRev({...f.rev,currentIndex:1})
  await assert.rejects(releaseExactRevision(f.authority,'owner-a',f.req),/current revision/)
  assert.equal((await releaseExactRevision(f.authority,'owner-a',{...f.req,rollbackReleaseId:first.releaseId})).releaseId,first.releaseId)
  f.blockCommit()
  await assert.rejects(releaseExactRevision(f.authority,'owner-a',{...f.req,rollbackReleaseId:first.releaseId}),/Release changed/)
})
test('real loopback Express router authenticates owner, isolates public artifacts and fails closed by default',async t=>{
  const f=await fixture()
  const app=express()
  app.use('/api/release',createReleaseRouter(f.authority))
  app.use('/unconfigured',createReleaseRouter())
  const server=app.listen(0,'127.0.0.1')
  await new Promise<void>(r=>server.once('listening',r))
  t.after(()=>new Promise<void>(resolve=>{server.close(()=>resolve())}))
  const base='http://127.0.0.1:'+ (server.address() as {port:number}).port
  const post=(token:string,body:unknown,path='/api/release/publish')=>fetch(base+path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)})
  assert.equal((await post('local-a',{secret:'private'},'/unconfigured/publish')).status,503)
  assert.equal((await post('bad',f.req)).status,401)
  assert.equal((await post('local-b',f.req)).status,404)
  assert.equal((await post('local-a',{...f.req,passed:true})).status,400)
  const release=await post('local-a',f.req)
  assert.equal(release.status,200)
  assert.equal((await release.json()).status,'confirmed')
  const publicData=await (await fetch(base+'/api/release/public/site-a')).json()
  assert.deepEqual(Object.keys(publicData).sort(),['artifactDigest','html','slug','title','versionLabel'].sort())
  assert(!JSON.stringify(publicData).includes('SECRET'))
  const reqOwner=(owner:string)=>fetch(base+'/api/release/owned',{headers:{Authorization:'Bearer '+owner}})
  assert.equal((await (await reqOwner('local-b')).json()).length,0)
  assert.equal((await (await reqOwner('local-a')).json()).length,1)
  assert.equal((await fetch(base+'/api/release/owned/site-a',{method:'DELETE',headers:{Authorization:'Bearer local-b'}})).status,404)
})
