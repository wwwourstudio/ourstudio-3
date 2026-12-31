import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createBlankProject} from '../src/projectStorage'
import {prepareHistoryArchive,restoreHistoryArchive,exportHistoryArchive,readHistoryArchiveFile} from '../src/privateHistoryArchive'
import {canonicalJson} from '../src/releaseProtocol'
import {preflightOwnerPrimarySave} from '../src/ownerPrimarySave'

const owner='a'.repeat(64)
const fixture=()=>{
 const p=createBlankProject('Archive fixture')
 return {...p,cloudRevision:'b'.repeat(64),versions:Array.from({length:101},(_,i)=>({...p.versions[0],label:'Revision '+i,site:{...p.versions[0].site,title:'Fixture '+i}})),current:3,messages:Array.from({length:103},(_,i)=>({prompt:'Prompt '+i,reply:'Reply '+i}))}
}
test('bounded archive preserves all historical bytes and current rollback target, never grants promotion',async()=>{
 const p=fixture(),before=canonicalJson(p),plan=await prepareHistoryArchive(p,owner)
 const result=await readHistoryArchiveFile(exportHistoryArchive(plan),owner,p.id)
 assert.equal(canonicalJson(result.source),before);assert.equal(canonicalJson(p),before)
 assert.equal(result.source.versions.length,101);assert.equal(result.source.messages.length,103)
 assert.equal(result.candidateForReview.versions.length,80);assert.equal(result.candidateForReview.messages.length,80)
 assert.equal(result.candidateForReview.versions[result.candidateForReview.current].label,p.versions[3].label)
 assert.equal(result.candidateForReview.versions.at(-1)?.label,p.versions.at(-1)?.label)
 assert.equal(result.candidateForReview.cloudRevision,p.cloudRevision);assert.equal(result.promotionAllowed,false)
 assert.deepEqual(await preflightOwnerPrimarySave(result.candidateForReview),{state:'eligible',revision:plan.candidateManifestDigest,localCheckpointRecommended:true})
 assert(plan.dependencies.find(n=>n.id==='verify-two-independent-restores')?.dependsOn.includes('restore-independent-owner-archive'))
})
test('independent restore rejects tampered bytes, forged scope, selected index, digest and stale identity',async()=>{
 const p=fixture(),plan=await prepareHistoryArchive(p,owner)
 for(const tampered of [{...plan,source:{...p,name:'tampered'}},{...plan,digest:'c'.repeat(64)},{...plan,retainedVersionIndices:plan.retainedVersionIndices.slice(1)},{...plan,baseRevision:null},{...plan,candidateManifestDigest:'c'.repeat(64)},{...plan,dependencies:[]}]){
  await assert.rejects(restoreHistoryArchive(tampered,owner,p.id),/integrity mismatch/)
 }
 await assert.rejects(restoreHistoryArchive(plan,'c'.repeat(64),p.id),/scope mismatch/)
 await assert.rejects(restoreHistoryArchive(plan,owner,'proj-wrong'),/scope mismatch/)
 await assert.rejects(prepareHistoryArchive({...p,current:-1},owner),/Invalid private history/)
 await assert.rejects(prepareHistoryArchive(createBlankProject('Small'),owner),/No bounded history/)
})
test('oversized retained snapshot does not manufacture a valid active window',async()=>{
 const p=fixture();p.versions[3].site.title='x'.repeat(900_000)
 await assert.rejects(prepareHistoryArchive(p,owner),/active window still exceeds/)
})
