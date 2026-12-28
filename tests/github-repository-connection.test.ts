import assert from 'node:assert/strict'
import {test} from 'node:test'
import express from 'express'
import {createGithubRepositoryRouter,type GithubMetadataAuthority,type GithubMetadataGrant,type GithubRepoSelection} from '../src/server/githubRepositoryRoutes'
import {canonicalJson} from '../src/releaseProtocol'

test('metadata chooser authenticates owner, intersects explicit repo scope, rejects stale grant and never exposes credentials',async t=>{
  const valid={ownerId:'owner-a',projectId:'project-a',installationId:123,githubUserId:456,credentialRef:'secret-ref',allowedRepositoryIds:[10],grantVersion:'v1',expiresAt:Date.now()+60_000,permissions:{metadata:'read' as const},revoked:false}
  let grant:GithubMetadataGrant={...valid}, listCalls=0, selection:GithubRepoSelection|null=null, mutateDuringRead=false, denyProvider=false, denyCAS=false
  const authority:GithubMetadataAuthority={
    async authenticate(token){return token==='owner-a'||token==='owner-b'?{uid:token,verified:true}:null},
    // Simulate a buggy underlying lookup: gate must still filter cross-owner/project.
    async grants(){return [{...grant}]},
    async listRepositories(g){
      listCalls++;assert.equal(g.credentialRef,'secret-ref')
      if(denyProvider)throw new Error('provider denied')
      if(mutateDuringRead)grant={...grant,grantVersion:'v2'}
      return [
        {id:10,installationId:123,fullName:'org/approved',defaultBranch:'main',private:true},
        {id:11,installationId:123,fullName:'org/unapproved',defaultBranch:'main',private:true},
        {id:10,installationId:999,fullName:'other/unapproved',defaultBranch:'main',private:true},
      ]
    },
    async selectAtomically(g,s){if(denyCAS||canonicalJson(g)!==canonicalJson(grant))return false;selection=s;return true},
  }
  const app=express()
  app.use('/disabled',createGithubRepositoryRouter())
  app.use('/enabled',createGithubRepositoryRouter(authority))
  const server=app.listen(0,'127.0.0.1')
  await new Promise<void>(r=>server.once('listening',r));t.after(()=>new Promise<void>(r=>server.close(()=>r())))
  const base='http://127.0.0.1:'+(server.address() as {port:number}).port
  const get=(path:string,token='owner-a')=>fetch(base+path,{headers:{Authorization:'Bearer '+token}})
  const post=(body:unknown,token='owner-a')=>fetch(base+'/enabled/select',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)})
  assert.equal((await get('/disabled/status')).status,503)
  assert.equal((await get('/disabled/repos/project-a')).status,503)
  assert.equal((await get('/enabled/status')).status,200)
  assert.equal((await get('/enabled/repos/project-a','bad')).status,401)
  assert.equal((await get('/enabled/repos/project-a','owner-b')).status,403)
  assert.equal((await get('/enabled/repos/other-project')).status,403)
  assert.equal(listCalls,0)
  const output=await (await get('/enabled/repos/project-a')).json()
  assert.deepEqual(output.repositories,[{id:10,installationId:123,fullName:'org/approved',defaultBranch:'main',private:true}])
  for(const hidden of ['secret-ref','credentialRef','githubUserId','ownerId'])assert(!JSON.stringify(output).includes(hidden))
  const select={projectId:'project-a',installationId:123,repositoryId:10}
  assert.equal((await post({...select,url:'https://example.invalid'})).status,400)
  assert.equal((await post({...select,repositoryId:11})).status,403)
  assert.equal((await post({...select,installationId:999})).status,403)
  assert.equal((await post(select,'owner-b')).status,403)
  assert.equal(selection,null)
  for(const broken of [{revoked:true},{expiresAt:Date.now()-1},{permissions:{metadata:'read',contents:'read'}}]){
    grant={...valid,...broken} as GithubMetadataGrant
    assert.equal((await post(select)).status,403)
  }
  grant={...valid};denyProvider=true
  assert.equal((await post(select)).status,503);denyProvider=false
  mutateDuringRead=true
  assert.equal((await post(select)).status,409);mutateDuringRead=false;grant={...valid}
  denyCAS=true;assert.equal((await post(select)).status,409);denyCAS=false
  assert.equal(selection,null)
  const approved=await post(select);assert.equal(approved.status,200)
  const metadata=await approved.json()
  assert.equal(metadata.scope,'metadata:read');assert.match(metadata.attestation,/^[a-f0-9]{64}$/)
  assert.equal((selection as GithubRepoSelection|null)?.attestation,metadata.attestation)
  assert.equal((selection as GithubRepoSelection|null)?.ownerId,'owner-a')
  assert(!JSON.stringify(metadata).includes('secret-ref'))
  grant={...valid,revoked:true}
  assert.equal((await post(select)).status,403)
})
