import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createBlankProject,loadProjectsState,saveProjectsState,GUEST_STORAGE_KEY,exportProjectBackup,importProjectBackup} from '../src/projectStorage'
import {preparePrivateProject,restorePrivateProject} from '../src/privateProjectManifest'
import {PRIVATE_MAX_VERSIONS} from '../src/privateProjectLimits'
test('guest v2 excludes unknown legacy/account cache, preserves all guest versions and only imports explicit backup with fresh ID',()=>{
  const map=new Map<string,string>([['ourstudio.projects.v1',JSON.stringify([createBlankProject('PRIVATE OLD OWNER')])]])
  Object.defineProperty(globalThis,'window',{value:{localStorage:{getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>map.set(k,v)}},configurable:true})
  try{
    assert(!JSON.stringify(loadProjectsState()).includes('PRIVATE OLD OWNER'))
    const p=createBlankProject('My guest draft','private idea')
    p.versions=Array.from({length:16},(_,i)=>({...p.versions[0],label:'V'+i,published:true}))
    p.current=3
    assert(saveProjectsState([p],p.id))
    assert(map.has(GUEST_STORAGE_KEY))
    assert(map.has('ourstudio.projects.v1'))
    assert.equal(loadProjectsState().projects[0].versions.length,16)
    const copied=importProjectBackup(exportProjectBackup({...p,cloudRevision:'untrusted'}))
    assert.notEqual(copied.id,p.id)
    assert.equal(copied.cloudRevision,undefined)
    assert.equal(copied.versions.some(v=>v.published),false)
    assert.equal(copied.current,3)
    assert.throws(()=>importProjectBackup('{"project":{}}'),/Invalid/)
  }finally{Reflect.deleteProperty(globalThis,'window')}
})
test('content-addressed private history retains every version, current rollback pointer and complete messages; corruption rejects',async()=>{
  const p=createBlankProject('Private draft','private pitch')
  p.versions=Array.from({length:16},(_,i)=>({...p.versions[0],label:'V'+i}))
  p.current=4
  p.versions[4].capabilityBindings={schema:1,projectId:p.id,ownerScope:'local-editor',active:[],archive:[{binding:{id:'archive-demo',recipe:'store@1'},snapshot:{sample:'private archived source'}}]}
  p.messages=[{prompt:'private message',reply:'reply',clarifyingQuestions:[{question:'name?',options:['custom']}] }]
  const prepared=await preparePrivateProject(p)
  const byId=new Map(prepared.snapshots.map(s=>[s.digest,s]))
  const restored=await restorePrivateProject(p.id,prepared.manifest,prepared.revision,async id=>byId.get(id)!,p.updatedAt)
  assert.equal(restored.current,4);assert.equal(restored.versions.length,16);assert.deepEqual(restored.messages,p.messages)
  assert.deepEqual(restored.versions,p.versions);const imported=importProjectBackup(exportProjectBackup(p),'new-owner');assert.equal(imported.versions[4].capabilityBindings?.projectId,imported.id);assert.equal(imported.versions[4].capabilityBindings?.ownerScope,'new-owner');assert.deepEqual(imported.versions[4].capabilityBindings?.archive,p.versions[4].capabilityBindings?.archive);assert.equal(restored.initialPrompt,p.initialPrompt);assert.equal(restored.cloudRevision,prepared.revision)
  await assert.rejects(restorePrivateProject(p.id,prepared.manifest+' ',prepared.revision,async id=>byId.get(id)!,p.updatedAt),/manifest integrity/)
  await assert.rejects(restorePrivateProject(p.id,prepared.manifest,prepared.revision,async id=>({...byId.get(id)!,body:'tampered'}),p.updatedAt),/corrupted/)
  const changed=await preparePrivateProject({...p,current:1})
  assert.notEqual(changed.revision,prepared.revision)
  assert.deepEqual(changed.snapshots.map(s=>s.digest),prepared.snapshots.map(s=>s.digest))
  const atLimit={...p,versions:Array.from({length:PRIVATE_MAX_VERSIONS},(_,i)=>({...p.versions[0],label:'Full history '+i}))}
  const full=await preparePrivateProject(atLimit),fullById=new Map(full.snapshots.map(s=>[s.digest,s]))
  assert.deepEqual((await restorePrivateProject(p.id,full.manifest,full.revision,async id=>fullById.get(id)!,p.updatedAt)).versions,atLimit.versions)
  assert.equal(importProjectBackup(exportProjectBackup(atLimit)).versions.length,PRIVATE_MAX_VERSIONS)
  await assert.rejects(preparePrivateProject({...p,versions:Array.from({length:PRIVATE_MAX_VERSIONS+1},()=>p.versions[0])}),/No versions were discarded/)
})
