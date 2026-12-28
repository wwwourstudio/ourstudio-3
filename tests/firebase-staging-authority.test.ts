import assert from 'node:assert/strict'
import {test} from 'node:test'
import {canonicalJson,releaseVersionSnapshot,revisionDigest,sha256,REQUIRED_RELEASE_WIDTHS} from '../src/releaseProtocol'
import {createFirebaseStagingAuthority,type FirebaseStagingTransport} from '../src/server/firebaseStagingAuthority'
import {releaseExactRevision} from '../src/server/releaseGate'

test('Firebase staging port requires approved project, token audience, private snapshot and transaction recheck',async()=>{
  const docs=new Map<string,Record<string,unknown>>()
  const snapshot=releaseVersionSnapshot({site:{buildPhase:'compiled',private:'author only'},label:'R1'})
  const body=canonicalJson(snapshot),digest=await sha256('version:'+body)
  const manifest=canonicalJson({name:'Staging title',current:0,versionRefs:[digest],messageRefs:[]})
  const manifestDigest=await sha256(manifest)
  docs.set('projects/p1',{schema:'private-project-v2',ownerId:'u1',manifest,revision:manifestDigest})
  docs.set('projects/p1/snapshots/'+digest,{ownerId:'u1',kind:'version',digest,body})
  let checkRevoked=false, txCount=0
  const transport:FirebaseStagingTransport={
    projectId:'approved-pilot',
    async verifyIdToken(token,revoked){checkRevoked=revoked;return {uid:token==='right'?'u1':'u2',aud:token==='wrong-audience'?'wrong':'approved-pilot',iss:'https://securetoken.google.com/approved-pilot',email_verified:true}},
    async get(path){return docs.get(path)??null},
    async transact(fn){txCount++;const next=new Map(docs);const value=await fn({async get(path){return next.get(path)??null},set(path,data){next.set(path,data)},delete(path){next.delete(path)}});docs.clear();for(const [key,val] of next)docs.set(key,val);return value},
  }
  const target={projectId:'approved-pilot',ownerId:'u1',projectRecordId:'p1',slug:'pilot',purpose:'static-staging-pilot' as const}
  const compiler={
    async environment(){return {rendererDigest:'a'.repeat(64),recipeDigest:'b'.repeat(64),connectorDigest:'c'.repeat(64),adapterVersion:'mock/1'}},
    async inspect(){return {requiredLeafIds:['heading'],requiredEndpointIds:[],unresolvedRequiredFields:[]}},
    async qualify(r:any,g:any,p:string){const html='<h1>Staging title</h1>',artifactDigest=await sha256(html),d=await revisionDigest(r.projectId,r.index,releaseVersionSnapshot(r));return {html,receipts:['compiler','public-artifact',...REQUIRED_RELEASE_WIDTHS.map(w=>'responsive:'+w),'leaf:heading'].map(id=>({id,artifactDigest,provenanceDigest:p,revisionDigest:d,passed:true,authority:'server' as const}))}},
  }
  assert.throws(()=>createFirebaseStagingAuthority({...target,projectId:'wrong'},transport,compiler),/approved/)
  const authority=createFirebaseStagingAuthority(target,transport,compiler)
  assert.equal(await authority.authenticate('wrong-audience'),null)
  assert.equal(await authority.authenticate('wrong-user'),null)
  assert.deepEqual(await authority.authenticate('right'),{uid:'u1',verified:true})
  assert(checkRevoked)
  const req={slug:'pilot',projectId:'p1',versionIndex:0,revisionDigest:await revisionDigest('p1',0,snapshot)}
  await assert.rejects(releaseExactRevision(authority,'u2',req),/Private revision/)
  const r=await releaseExactRevision(authority,'u1',req)
  assert.equal(r.provenance.manifestDigest,manifestDigest)
  assert.equal(txCount,1)
  assert.deepEqual(await authority.readPublic('pilot'),r.public)
  assert(!JSON.stringify(r.public).includes('author only'))
  assert.equal(await authority.readPublic('other'),null)
  assert.equal((await authority.list('u2')).length,0)
  assert.equal(await authority.remove('u2','pilot'),false)
  // A current manifest change detected during requalification prevents a replacement.
  const old=compiler.qualify
  compiler.qualify=async(...args)=>{const result=await old(...args);const edited=canonicalJson({name:'Changed',current:0,versionRefs:[digest],messageRefs:[]});docs.set('projects/p1',{schema:'private-project-v2',ownerId:'u1',manifest:edited,revision:await sha256(edited)});return result}
  await assert.rejects(releaseExactRevision(authority,'u1',req),/Release changed/)
  assert.deepEqual(await authority.readPublic('pilot'),r.public)
  assert.equal(await authority.remove('u1','pilot'),true)
  assert.equal(await authority.readPublic('pilot'),null)
})
