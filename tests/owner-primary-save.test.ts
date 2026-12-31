import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createDefaultProject} from '../src/projectStorage.ts'
import {preparePrivateProject} from '../src/privateProjectManifest.ts'
import {saveOwnerPrimary,preflightOwnerPrimarySave,admitOwnerPrimaryReplay,classifyOwnerCloudFailure,type OwnerPrimarySavePort} from '../src/ownerPrimarySave.ts'
const seed=()=>createDefaultProject('Private owner fixture')
async function fixture(){const original=seed(),base=(await preparePrivateProject(original)).revision,project={...original,cloudRevision:base,name:'Owner edit'},expected=(await preparePrivateProject(project)).revision;return {project,base,expected}}
const active=()=>true
const quota=()=>{throw new DOMException('fixture device quota','QuotaExceededError')}
test('Firebase primary valid write stays cloud-confirmed when optional encrypted browser backup fails quota',async()=>{const {project,expected}=await fixture();let writes=0,local=0;const result=await saveOwnerPrimary(project,{current:active,online:active,saveCloud:async p=>{writes++;assert.equal(p.cloudRevision,project.cloudRevision);return {revision:expected}},mirrorConfirmed:true,retainLocal:async()=>{local++;quota()}});assert.deepEqual(result,{state:'cloud-confirmed',revision:expected,localBackup:'failed',cloudMayHaveCommitted:true});assert.equal(writes,1);assert.equal(local,1)})
test('valid online save does not silently mirror or transfer when local backup not requested',async()=>{const {project,expected}=await fixture();let local=0;const result=await saveOwnerPrimary(project,{current:active,online:active,saveCloud:async()=>({revision:expected}),retainLocal:async()=>{local++}});assert.equal(result.state,'cloud-confirmed');assert.equal(result.localBackup,'not-requested');assert.equal(local,0)})
test('oversized valid histories are retained exactly as local overflow, never sent to cloud',async()=>{const {project,base}=await fixture(),overflow={...project,messages:Array.from({length:101},(_,i)=>({prompt:'Private '+i,reply:'Retained'}))};let writes=0,stored=0;assert.deepEqual(await preflightOwnerPrimarySave(overflow),{state:'capacity',reason:'messages'});const result=await saveOwnerPrimary(overflow,{current:active,online:active,saveCloud:async()=>{writes++;throw Error('must not write')},retainLocal:async(p,pending)=>{assert.equal(p.cloudRevision,base);assert(pending);stored=p.messages.length}});assert.deepEqual(result,{state:'overflow-local',reason:'capacity',localBackup:'confirmed',baseRevision:base,cloudMayHaveCommitted:false});assert.equal(writes,0);assert.equal(stored,101)})
test('malformed name/current are not capacity overflow and never written',async()=>{const {project}=await fixture();assert.deepEqual(await preflightOwnerPrimarySave({...project,name:''}),{state:'invalid'});assert.deepEqual(await preflightOwnerPrimarySave({...project,current:100}),{state:'invalid'});let n=0;const result=await saveOwnerPrimary({...project,name:''},{current:active,online:active,saveCloud:async()=>{n++;throw Error()},retainLocal:async()=>{n++}});assert.equal(result.state,'invalid');assert.equal(n,0)})
test('offline, cloud CAS conflict, and local quota preserve exact old base without retry or overwrite',async()=>{const {project,base}=await fixture();let writes=0;const port:OwnerPrimarySavePort={current:active,online:()=>false,saveCloud:async()=>{writes++;throw Error('Private draft revision changed or could not be verified.')},retainLocal:async(p,pending)=>{assert(pending);assert.equal(p.cloudRevision,base)}};const pending=await saveOwnerPrimary(project,port);assert.equal(pending.state,'pending-local');assert.equal(writes,0);const conflict=await saveOwnerPrimary(project,{...port,online:active});assert.equal(conflict.state,'review-copy');assert.equal(writes,1);const failed=await saveOwnerPrimary(project,{...port,retainLocal:async()=>quota()});assert.deepEqual(failed,{state:'backup-failed',fallback:'pending-local',reason:'offline',localBackup:'failed',baseRevision:base,cloudMayHaveCommitted:false});assert.equal(writes,1)})
test('mismatched cloud receipt is review-only and never advances old pointer; scope switch prevents local mirror',async()=>{const {project,base}=await fixture();const wrong=await saveOwnerPrimary(project,{current:active,online:active,saveCloud:async()=>({revision:'f'.repeat(64)}),retainLocal:async(p,pending)=>{assert(pending);assert.equal(p.cloudRevision,base)}});assert.equal(wrong.state,'review-copy');let current=true,local=0;const switched=await saveOwnerPrimary(project,{current:()=>current,online:active,saveCloud:async()=>{current=false;return {revision:'a'.repeat(64)}},retainLocal:async()=>{local++},mirrorConfirmed:true});assert.deepEqual(switched,{state:'scope-changed',localBackup:'not-requested',cloudMayHaveCommitted:true});assert.equal(local,0)})
test('reconnect does not resurrect a deleted remote or silently overwrite a new revision',async()=>{const {project,base,expected}=await fixture();assert.deepEqual(admitOwnerPrimaryReplay(project,null),{state:'review-copy',reason:'remote-deleted'});assert.deepEqual(admitOwnerPrimaryReplay(project,{...project,name:'Different server',cloudRevision:'f'.repeat(64)}),{state:'review-copy',reason:'remote-changed'});assert.deepEqual(admitOwnerPrimaryReplay(project,{...project,name:'Original server',cloudRevision:base}),{state:'eligible'});assert.deepEqual(admitOwnerPrimaryReplay(project,{...project,cloudRevision:expected}),{state:'already-confirmed',revision:expected});assert.deepEqual(admitOwnerPrimaryReplay({...project,cloudRevision:undefined},null),{state:'eligible'});assert.equal(classifyOwnerCloudFailure(Error('Private project name must contain 1–100 characters.')),'invalid')})

test('51 revisions proceed to Firebase with original immutable history intact, true count overflow retains all 101',async()=>{
 const source=seed(),versions=Array.from({length:100},(_,i)=>({...source.versions[0],label:'Revision '+i,site:{...source.versions[0].site,title:'Fixture '+i}}))
 const original={...source,versions:versions.slice(0,50),current:49},base=(await preparePrivateProject(original)).revision
 const project={...original,versions:versions.slice(0,51),current:50,cloudRevision:base},revision=(await preparePrivateProject(project)).revision
 assert.deepEqual(await preflightOwnerPrimarySave(project),{state:'eligible',revision})
 const result=await saveOwnerPrimary(project,{current:active,online:active,saveCloud:async p=>{assert.deepEqual(p.versions,project.versions);assert.equal(p.cloudRevision,base);return {revision}}})
 assert.equal(result.state,'cloud-confirmed')
 const overflow={...project,versions:[...versions,{...versions[99],label:'Revision 100'}],current:100}
 assert.deepEqual(await preflightOwnerPrimarySave(overflow),{state:'capacity',reason:'versions'})
 const retained=await saveOwnerPrimary(overflow,{current:active,online:active,saveCloud:async()=>assert.fail('overflow cloud write'),retainLocal:async(p,pending)=>{assert(pending);assert.deepEqual(p,overflow)}})
 assert.equal(retained.state,'overflow-local')
})

test('automatic 80% history headroom checkpoint follows exact Firebase confirmation without changing the cloud pointer',async()=>{
 const {project,base}=await fixture(),versions=Array.from({length:80},(_,i)=>({...project.versions[0],label:'Version '+i})),near={...project,versions,current:79}
 const expected=(await preparePrivateProject(near)).revision
 assert.deepEqual(await preflightOwnerPrimarySave(near),{state:'eligible',revision:expected,localCheckpointRecommended:true})
 let saved=0
 const port:OwnerPrimarySavePort={current:active,online:active,saveCloud:async p=>{assert.equal(p.cloudRevision,base);assert.deepEqual(p.versions,versions);saved++;return {revision:expected}},retainLocal:async(p,pending)=>{assert.equal(saved,1);assert.equal(pending,false);assert.equal(p.cloudRevision,expected);assert.deepEqual(p.versions,versions)}}
 assert.deepEqual(await saveOwnerPrimary(near,port),{state:'cloud-confirmed',revision:expected,localBackup:'confirmed',cloudMayHaveCommitted:true})
 const failed=await saveOwnerPrimary(near,{...port,retainLocal:async()=>quota()})
 assert.equal(failed.state,'cloud-confirmed');assert.equal(failed.localBackup,'failed')
})
test('near snapshot byte budget requests exact local checkpoint below count threshold',async()=>{
 const {project}=await fixture(),large={...project,versions:[{...project.versions[0],site:{...project.versions[0].site,title:'x'.repeat(650_000)}}],current:0}
 const expected=(await preparePrivateProject(large)).revision
 assert.deepEqual(await preflightOwnerPrimarySave(large),{state:'eligible',revision:expected,localCheckpointRecommended:true})
})
test('provider storage quota refusal retains the full pending exact base even below local count threshold',async()=>{
 const {project,base}=await fixture(),reason=Object.assign(new Error('Quota exceeded.'),{code:'resource-exhausted'})
 const observed=await saveOwnerPrimary(project,{current:active,online:active,saveCloud:async()=>{throw reason},retainLocal:async(p,pending)=>{assert(pending);assert.deepEqual(p,project);assert.equal(p.cloudRevision,base)}})
 assert.deepEqual(observed,{state:'overflow-local',reason:'capacity',localBackup:'confirmed',baseRevision:base,cloudMayHaveCommitted:true})
})
