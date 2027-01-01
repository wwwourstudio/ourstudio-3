import assert from 'node:assert/strict'
import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {validOwnerSourcePublishRequest,type OwnerSourcePublishRequest} from '../src/ownerSourcePublish'
import {createOwnerSourcePublishPort} from '../src/server/githubOwnerSourcePublish'
import type {OwnerCiGrant,OwnerCiRun} from '../src/server/githubOwnerCi'
import type {PrivateAdminStore,PrivateDocument,PrivateTransaction} from '../src/server/firebasePrivateAdmin'
import {pushExactMain,sourcePublishId,verifiedPriorRun} from '../scripts/publish-owner-source.mjs'
import {base,commit,rid,branch,actor,repo,request,original,fixture} from './owner-source-publish-fixture'
test('exact owner candidate and explicit click dispatch one Actions workflow; publication only after verified jobs and exact main readback',async()=>{
 const f=fixture(),yes=async()=>true
 assert(validOwnerSourcePublishRequest(request));assert(!validOwnerSourcePublishRequest({...request,explicit:false}));assert(!validOwnerSourcePublishRequest({...request,branch:'main'}))
 const [a,b]=await Promise.all([f.port.publish(request,yes),f.port.publish(request,yes)])
 assert(a&&b);assert.equal(f.writes.length,1);assert.equal(f.writes[0].path,'/repos/'+repo+'/actions/workflows/publish-owner-source.yml/dispatches');assert.deepEqual(f.writes[0].data,{ref:'main',inputs:{recipe:'account-history-label',base,request_id:rid,candidate_run_id:'123',candidate_source_branch:branch,candidate_commit:commit,publish_id:sourcePublishId(request)}})
 assert.equal((await f.port.publishStatus(sourcePublishId(request)))?.state,'unknown')
 f.current=commit;assert.equal((await f.port.publishStatus(sourcePublishId(request)))?.state,'main-verified');assert.equal(f.writes.length,1)
})
test('missing current owner, wrong candidate, stale base, no grant and uncertain dispatch are fail-closed',async()=>{
 const f=fixture(),yes=async()=>true
 assert.equal(await f.port.publish(request,async()=>false),null)
 f.candidate={...original,commit:'e'.repeat(40)};assert.equal(await f.port.publish(request,yes),null)
 f.candidate=original;f.current='f'.repeat(40);assert.equal(await f.port.publish(request,yes),null);f.current=base
 f.grant=null;assert.equal(await f.port.publish(request,yes),null);assert.equal(f.writes.length,0)
 const g=fixture();g.providerStatus=503;assert.equal((await g.port.publish(request,yes))?.state,'unknown');assert.equal((await g.port.publish(request,yes))?.state,'unknown');assert.equal(g.writes.length,1)
})
test('real disposable bare Git only permits exact sole-parent non-force main advance; rejects stale rewind and nonparent',()=>{
 const home=mkdtempSync(join(tmpdir(),'ourstudio-publish-fixture-')),root=join(home,'work'),remote=join(home,'bare')
 try{
  mkdirSync(root);const git=(...args:string[])=>execFileSync('git',['-C',root,...args],{stdio:['ignore','pipe','pipe']}).toString().trim()
  execFileSync('git',['init','--bare',remote],{stdio:'ignore'});git('init','-b','main');git('config','user.name','fixture');git('config','user.email','fixture@example.invalid')
  writeFileSync(join(root,'fixture.txt'),'first');git('add','fixture.txt');git('commit','-m','first');const older=git('rev-parse','HEAD')
  writeFileSync(join(root,'fixture.txt'),'base');git('commit','-am','base');const parent=git('rev-parse','HEAD');git('remote','add','origin',remote);git('push','origin','main')
  writeFileSync(join(root,'fixture.txt'),'candidate');git('commit','-am','candidate');const child=git('rev-parse','HEAD'),r={...request,base:parent,commit:child}
  const main=()=>execFileSync('git',['--git-dir='+remote,'rev-parse','refs/heads/main']).toString().trim()
  // An ancestor rewind would be a valid ordinary FF without the exact advertised-base hook.
  execFileSync('git',['--git-dir='+remote,'update-ref','refs/heads/main',older,parent]);assert.throws(()=>pushExactMain({root,request:r,mode:'fixture',token:undefined}),/not confirmed/);assert.equal(main(),older)
  assert.throws(()=>pushExactMain({root,request:{...r,base:older},mode:'fixture',token:undefined}),/sole parent/)
  execFileSync('git',['--git-dir='+remote,'update-ref','refs/heads/main',parent,older]);
  // The receive-pack old-OID comparison must also reject a ref change after
  // advertisement and before application. Only this disposable fixture rewinds.
  const raceHook=join(remote,'hooks','pre-receive')
  writeFileSync(raceHook,`#!/bin/sh\nunset GIT_QUARANTINE_PATH GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES\ngit update-ref refs/heads/main ${older} ${parent}\n`,{mode:0o700})
  assert.throws(()=>pushExactMain({root,request:r,mode:'fixture',token:undefined}),/not confirmed/);assert.equal(main(),older)
  rmSync(raceHook);execFileSync('git',['--git-dir='+remote,'update-ref','refs/heads/main',parent,older])
  const result=pushExactMain({root,request:r,mode:'fixture',token:undefined});assert.deepEqual(result,{main:child,verified:true});assert.equal(main(),child)
  assert.throws(()=>pushExactMain({root,request:r,mode:'fixture',token:undefined}),/not confirmed/);assert.equal(main(),child)
 }finally{rmSync(home,{recursive:true,force:true})}
})
test('prior qualification must be exact successful workflow, actor, request and candidate job',()=>{
 const run={id:123,repository:{id:1514777180,full_name:repo},path:'.github/workflows/qualify-source.yml',event:'workflow_dispatch',head_branch:'main',head_sha:base,display_title:'Qualify source account-history-label '+rid,actor:{login:actor},triggering_actor:{login:actor},status:'completed',conclusion:'success'}
 const jobs={jobs:[{name:'qualify',steps:['Install exact locked dependencies','Run bounded Neo leaf and independent checks without write credentials']},{name:'promote_candidate',steps:['Create exact verified candidate branch']}].map(j=>({...j,steps:j.steps.map(name=>({name,status:'completed',conclusion:'success'})),run_id:123,head_sha:base,status:'completed',conclusion:'success'}))}
 assert(verifiedPriorRun(run,jobs,request,'account-history-label',actor));assert(!verifiedPriorRun({...run,triggering_actor:{login:'foreign'}},jobs,request,'account-history-label',actor));assert(!verifiedPriorRun(run,{jobs:jobs.jobs.slice(0,1)},request,'account-history-label',actor));assert(!verifiedPriorRun({...run,conclusion:'failure'},jobs,request,'account-history-label',actor))
})
