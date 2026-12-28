import assert from 'node:assert/strict'
import {test} from 'node:test'
import {canonicalJson,sha256,revisionDigest,releaseVersionSnapshot,REQUIRED_RELEASE_WIDTHS} from '../src/releaseProtocol'
import {type StoredRevision,type PrivateRelease} from '../src/server/releaseGate'
import {prepareReleaseGraph,activateReleaseGraph,type ReleaseGraphAuthority,type QualifiedRun,type OwnerConfirmation,type DesignTarget} from '../src/server/releaseDependencyGraph'

test('release graph requires confirmation, detects stale/revoked/unknown attempts, rollback changes only design pointer',async()=>{
  const uid='owner-a', projectId='p1',slug='studio'
  const rev:StoredRevision={ownerId:uid,projectId,index:0,currentIndex:0,label:'V1',title:'Site',site:{buildPhase:'compiled'},manifestBody:'',manifestDigest:'',snapshotDigest:''}
  async function pin(){rev.snapshotDigest=await sha256('version:'+canonicalJson(releaseVersionSnapshot(rev)));rev.manifestBody=canonicalJson({current:rev.currentIndex,versionRefs:[rev.snapshotDigest],name:rev.title});rev.manifestDigest=await sha256(rev.manifestBody)}
  await pin()
  let active:PrivateRelease|null=null,confirmation:OwnerConfirmation|null=null,revoked=false,unknown=false,loseReadback=false,tamperStage=false,activationCalls=0,qualifyCalls=0
  const business={orders:[{id:1,amount:1200}],customers:['private']},businessBefore=canonicalJson(business)
  const journal=new Map<string,{run:QualifiedRun;attempt:'not-started'|'unknown'|'committed'}>()
  const history=new Map<string,PrivateRelease>()
  const env={rendererDigest:'a'.repeat(64),recipeDigest:'b'.repeat(64),connectorDigest:'c'.repeat(64),adapterVersion:'fixture/1'}
  const target=():DesignTarget=>({ownerId:uid,projectId,slug,targetId:'local-target',connectorDigest:env.connectorDigest,activeReleaseId:active?.releaseId??null,activeArtifactDigest:active?.public.artifactDigest??null})
  const authority:ReleaseGraphAuthority={
    async authenticate(token){return token===uid?{uid,verified:true}:null},
    async loadRevision(owner,p,i){return owner===uid&&p===projectId&&i===0?rev:null},
    async inspectRevision(){return {requiredLeafIds:['heading'],requiredEndpointIds:[],unresolvedRequiredFields:[]}},
    async environment(){return env},
    async qualify(r,g,p){qualifyCalls++;const html='<h1>'+r.label+'</h1>',artifactDigest=await sha256(html),d=await revisionDigest(r.projectId,r.index,releaseVersionSnapshot(r));return {html,receipts:['compiler','public-artifact',...REQUIRED_RELEASE_WIDTHS.map(w=>'responsive:'+w),...g.requiredLeafIds.map(id=>'leaf:'+id)].map(id=>({id,revisionDigest:d,artifactDigest,provenanceDigest:p,passed:true,authority:'server' as const}))}},
    async historicalRelease(owner,s,id){return owner===uid&&s===slug?history.get(id)??null:null},
    async commitAtomically(){throw new Error('Orchestrator must not use the direct activation path')},
    async readPublic(){return loseReadback?null:active?.public??null},
    async list(){return []},async remove(){return false},
    async approvedTarget(owner,r){return !revoked&&owner===uid&&r.projectId===projectId&&r.slug===slug?target():null},
    async stageDesign(t,r){return {targetId:t.targetId,releaseId:r.releaseId,artifactDigest:tamperStage?'f'.repeat(64):r.public.artifactDigest,stageId:'staged-1'}},
    async saveRun(run){if(!journal.has(run.runId))journal.set(run.runId,{run,attempt:'not-started'});return true},
    async loadRun(owner,id){return owner===uid?journal.get(id)??null:null},
    async getConfirmation(){return confirmation},
    async activateDesignAtomically(run,c){
      activationCalls++;const j=journal.get(run.runId)!
      if(j.attempt!=='not-started'||revoked||canonicalJson(target())!==canonicalJson(run.target)||rev.manifestDigest!==run.release.provenance.manifestDigest||
       c.confirmationId!==confirmation?.confirmationId||run.release.public.artifactDigest!==run.staged.artifactDigest)return 'rejected'
      j.attempt='unknown';confirmation=null
      active=run.release;history.set(active.releaseId,active)
      if(unknown)throw Error('Lost provider response')
      j.attempt='committed';return 'committed'
    },
    async readActiveDesign(){return loseReadback||!active?null:{releaseId:active.releaseId,artifactDigest:active.public.artifactDigest}}
  }
  const request={slug,projectId,versionIndex:0,revisionDigest:await revisionDigest(projectId,0,releaseVersionSnapshot(rev))}
  const approve=(r:QualifiedRun,action:'publish'|'rollback'='publish')=>confirmation={runId:r.runId,ownerId:uid,action,expectedActiveId:r.target.activeReleaseId,releaseId:r.release.releaseId,artifactDigest:r.release.public.artifactDigest,expiresAt:Date.now()+60_000,confirmationId:'d'.repeat(64)}
  assert.equal((await prepareReleaseGraph(authority,'wrong',request)).status,'blocked')
  tamperStage=true;assert.equal((await prepareReleaseGraph(authority,uid,request)).status,'blocked');tamperStage=false
  const prepared=await prepareReleaseGraph(authority,uid,request)
  assert.equal(prepared.status,'awaiting-confirmation');if(prepared.status!=='awaiting-confirmation')throw Error('stage')
  const run=prepared.run
  assert.equal(active,null)
  assert.equal((await activateReleaseGraph(authority,uid,run.runId)).status,'blocked')
  approve(run);revoked=true;assert.equal((await activateReleaseGraph(authority,uid,run.runId)).status,'blocked');revoked=false
  approve(run);confirmation!.expiresAt=Date.now()-1;assert.equal((await activateReleaseGraph(authority,uid,run.runId)).status,'blocked')
  approve(run);rev.title='Changed';await pin();assert.equal((await activateReleaseGraph(authority,uid,run.runId)).status,'blocked');rev.title='Site';await pin()
  const beforeActivation=activationCalls
  approve(run);unknown=true;loseReadback=true
  const count=qualifyCalls
  const lost=await activateReleaseGraph(authority,uid,run.runId);assert.equal(lost.status,'activation-unknown')
  assert.equal((await activateReleaseGraph(authority,uid,run.runId)).status,'activation-unknown');assert.equal(activationCalls,beforeActivation+1)
  loseReadback=false;assert.equal((await activateReleaseGraph(authority,uid,run.runId)).status,'confirmed')
  assert.equal(qualifyCalls,count);assert.equal(activationCalls,beforeActivation+1)
  const first=history.get(run.release.releaseId)!
  unknown=false;rev.currentIndex=1;await pin()
  const rolled=await prepareReleaseGraph(authority,uid,{...request,rollbackReleaseId:first.releaseId})
  assert.equal(rolled.status,'awaiting-confirmation');if(rolled.status!=='awaiting-confirmation')throw Error('rollback')
  approve(rolled.run,'publish');assert.equal((await activateReleaseGraph(authority,uid,rolled.run.runId)).status,'blocked')
  approve(rolled.run,'rollback')
  assert.equal((await activateReleaseGraph(authority,uid,rolled.run.runId)).status,'confirmed')
  assert.equal((active as PrivateRelease|null)?.public.html,first.public.html)
  assert.equal(canonicalJson(business),businessBefore)
})
