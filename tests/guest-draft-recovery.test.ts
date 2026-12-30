import test from 'node:test'
import assert from 'node:assert/strict'
import { createBlankProject, GUEST_STORAGE_KEY, GUEST_ACTIVE_KEY } from '../src/projectStorage'
import { currentDeviceDraft, prepareGuestRecovery, recoveryDisposition, assertGuestRecoveryCapacity, bindGuestHandoff, readGuestHandoff, handoffSource, finishGuestHandoff } from '../src/guestDraftRecovery'
import { preparePrivateProject, restorePrivateProject } from '../src/privateProjectManifest'
import { canonicalJson } from '../src/releaseProtocol'
const source=createBlankProject('Synthetic recovery')
source.versions[0].site.title='Original owner text';source.messages=[{prompt:'Synthetic input',reply:'Synthetic output'}]
source.versions.push({...source.versions[0],site:{...source.versions[0].site,title:'Newer owner text'},label:'Changed draft'});source.current=1
const other=createBlankProject('Other unrelated device draft')
const raw=JSON.stringify([other,source]);const map=new Map([[GUEST_STORAGE_KEY,raw],[GUEST_ACTIVE_KEY,source.id]])
const storage={getItem:(key:string)=>map.get(key)??null}
test('only exact active device guest; never a fresh fallback or ambiguous record',()=>{
 assert.equal(currentDeviceDraft(storage)?.id,source.id)
 assert.equal(currentDeviceDraft(storage,'unavailable'),null)
 assert.equal(currentDeviceDraft({getItem:()=>null}),null)
 assert.equal(map.get(GUEST_STORAGE_KEY),raw)
})
test('same guest bytes + same owner => same fresh destination; distinct owner or edit => different destination',async()=>{
 const first=await prepareGuestRecovery(source,'synthetic-a'),second=await prepareGuestRecovery({...source,updatedAt:'new timestamp'},'synthetic-a')
 assert.equal(first.project.id,second.project.id);assert.equal(first.revision,second.revision);assert.notEqual(first.project.id,source.id)
 assert.notEqual((await prepareGuestRecovery(source,'synthetic-b')).project.id,first.project.id)
 assert.notEqual((await prepareGuestRecovery({...source,messages:[...source.messages,{prompt:'new',reply:'new'}]},'synthetic-a')).project.id,first.project.id)
 assert.equal(first.project.current,source.current);assert.equal(canonicalJson(first.project.messages),canonicalJson(source.messages))
 assert.deepEqual(first.project.versions.map(v=>v.site),source.versions.map(v=>v.site));assert(!first.project.cloudRevision)
 const bundle=await preparePrivateProject(first.project),byDigest=new Map(bundle.snapshots.map(s=>[s.digest,s]))
 const restored=await restorePrivateProject(first.project.id,bundle.manifest,bundle.revision,async digest=>byDigest.get(digest)!,new Date().toISOString())
 assert.equal(restored.cloudRevision,first.revision);assert.equal(canonicalJson(restored.messages),canonicalJson(source.messages));assert.deepEqual(restored.versions.map(v=>v.site),source.versions.map(v=>v.site))
 assert.equal(recoveryDisposition(undefined,first.revision),'create');assert.equal(recoveryDisposition(restored,first.revision),'open');assert.equal(recoveryDisposition({...restored,cloudRevision:'different'},first.revision),'conflict');assert.equal(map.get(GUEST_STORAGE_KEY),raw)
})
test('draft with former cloud revision, blank project or invalid history is rejected',async()=>{
 await assert.rejects(prepareGuestRecovery({...source,cloudRevision:'old'},'synthetic-a'))
 await assert.rejects(prepareGuestRecovery(createBlankProject(),'synthetic-a'))
 await assert.rejects(prepareGuestRecovery({...source,current:99},'synthetic-a'))
})

test('no recovery write when adding the draft would exceed the existing direct stage list limit',async()=>{
 const {project}=await prepareGuestRecovery(source,'synthetic-a')
 await assertGuestRecoveryCapacity([],project)
 await assert.rejects(assertGuestRecoveryCapacity(Array.from({length:20},(_,i)=>({...project,id:'proj-synthetic-'+i})),project),/site limit/)
})

function fakeStorage(initial:Map<string,string>):Storage {
 const data=new Map(initial)
 return {get length(){return data.size},getItem:key=>data.get(key)??null,setItem:(k,v)=>{data.set(k,v)},removeItem:k=>{data.delete(k)},clear:()=>data.clear(),key:i=>[...data.keys()][i]??null}
}
test('explicit owner binding persists retry on reload, rejects mismatched owner and changed source, leaves guest bytes',async()=>{
 const local=fakeStorage(map),session=fakeStorage(new Map())
 assert.equal(readGuestHandoff(session,'owner-a'),null)
 const h=await bindGuestHandoff(source,'owner-a',local,session)
 assert.deepEqual(readGuestHandoff(session,'owner-a'),h)
 assert.equal(readGuestHandoff(session,'owner-b'),null)
 assert.equal(canonicalJson(await handoffSource(h,local)),canonicalJson(source))
 await assert.rejects(bindGuestHandoff(source,'owner-b',local,session),/another account/)
 local.setItem(GUEST_STORAGE_KEY,JSON.stringify([{...source,name:'Edited'}]))
 assert.equal(await handoffSource(h,local),null)
 await assert.rejects(bindGuestHandoff({...source,name:'Edited'},'owner-a',local,session),/earlier account copy/)
 local.setItem(GUEST_STORAGE_KEY,raw)
 finishGuestHandoff(h,session)
 assert.equal(readGuestHandoff(session,'owner-a'),null)
 assert.equal(local.getItem(GUEST_STORAGE_KEY),raw)
})
