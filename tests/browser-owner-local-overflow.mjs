import assert from 'node:assert/strict'
import {createServer} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const vite=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
await vite.listen();const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium'})
try{
 const ctx=await browser.newContext();await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
 const init=async()=>{const p=await ctx.newPage();await p.goto(origin+'/src/ownerDrafts.ts');await p.evaluate(async()=>{
  window.api=await import('/src/ownerDrafts.ts');window.replay=await import('/src/ownerDraftReplay.ts');window.projectApi=await import('/src/projectStorage.ts');window.manifest=await import('/src/privateProjectManifest.ts');window.scope=['test','default','direct','owner-alpha'];window.store=await api.openOwnerDrafts(scope,()=>true)
 });return p}
 const first=await init()
 const seed=await first.evaluate(async()=>{
  const base=projectApi.createDefaultProject('Owner original');base.cloudRevision=(await manifest.preparePrivateProject(base)).revision
  await store.save(base,false)
  return base
 })
 await ctx.setOffline(true)
 await first.evaluate(async base=>{const next={...base,name:'Owner offline draft',messages:[{prompt:'Private note',reply:'Saved locally'}]};await store.save(next,true)},seed)
 await first.close();await ctx.setOffline(false)
 const page=await init()
 const local=await page.evaluate(async()=>{const ds=await store.load(),out=await store.readOutbox();const db=await new Promise(resolve=>{const r=indexedDB.open('ourstudio-drafts-v1');r.onsuccess=()=>resolve(r.result)});const rows=await new Promise(resolve=>{const r=db.transaction('drafts').objectStore('drafts').getAll();r.onsuccess=()=>resolve(r.result)});db.close();return {ds,out,codec:rows[0].codec,ciphertext:new TextDecoder().decode(rows[0].body),prior:await store.restorePrior(ds[0].project.id)}})
 assert.equal(local.ds[0].project.name,'Owner offline draft');assert.equal(local.out.length,1);assert.equal(local.codec,'gzip-v1');assert(!local.ciphertext.includes('Private note'));assert.equal(local.prior.project.name,'Owner original')
 await ctx.setOffline(true)
 const delayed=await page.evaluate(async()=>replay.replayOwnerDraftOutbox(store,()=>fetch('/network-missing').then(r=>r.json()),()=>{throw Error('must not write')},()=>true))
 assert.equal(delayed[0].state,'deferred')
 await ctx.setOffline(false)
 const synced=await page.evaluate(async base=>{
  let cloud=base,writes=0
  const out=await replay.replayOwnerDraftOutbox(store,async()=>[cloud],async p=>{
   if(p.cloudRevision!==cloud.cloudRevision)throw Error('CAS');writes++;cloud={...p,cloudRevision:(await manifest.preparePrivateProject(p)).revision};return {revision:cloud.cloudRevision}
  },()=>true)
  return {out,cloud,writes,local:await store.load(),outbox:await store.readOutbox()}
 },seed)
 assert.equal(synced.writes,1);assert.equal(synced.out[0].state,'confirmed');assert.equal(synced.cloud.name,'Owner offline draft');assert.equal(synced.local[0].pending,false);assert.equal(synced.outbox.length,0)
 const conflicted=await page.evaluate(async cloud=>{
  await store.save({...cloud,name:'Owner later edit'},true)
  const newer={...cloud,name:'Newer remote'};newer.cloudRevision=(await manifest.preparePrivateProject(newer)).revision
  let writes=0
  const out=await replay.replayOwnerDraftOutbox(store,async()=>[newer],async()=>{writes++;throw Error('must not overwrite')},()=>true)
  return {out,writes,local:await store.load(),outbox:await store.readOutbox()}
 },synced.cloud)
 assert.equal(conflicted.out[0].state,'conflict');assert.equal(conflicted.writes,0);assert.equal(conflicted.local[0].project.name,'Owner later edit');assert.equal(conflicted.outbox.length,1)
 // Inject a quota-style abort at the atomic outbox write; actual IndexedDB
 // transaction must preserve both previous draft and its retry pointer.
 const quota=await page.evaluate(async()=>{
  const real=IDBObjectStore.prototype.put
  IDBObjectStore.prototype.put=function(...args){if(this.name==='outbox')throw new DOMException('fixture quota','QuotaExceededError');return real.apply(this,args)}
  try{const [prior]=await store.load();try{await store.save({...prior.project,name:'Must not silently overwrite'},true)}catch(e){return {error:e.name,prior:(await store.load())[0].project.name,outbox:(await store.readOutbox()).length}}}finally{IDBObjectStore.prototype.put=real}
 })
 assert.deepEqual(quota,{error:'QuotaExceededError',prior:'Owner later edit',outbox:1})
 const overflow=await page.evaluate(async cloud=>{
  const p=projectApi.createDefaultProject('Overflow');p.messages=Array.from({length:101},(_,i)=>({prompt:'Private '+i,reply:'Retained'}));await store.save(p,true)
  let writes=0;const outcomes=await replay.replayOwnerDraftOutbox(store,async()=>[cloud],async()=>{writes++;throw Error('must not send oversized payload')},()=>true)
  return {out:outcomes.find(o=>o.projectId===p.id),writes,kept:(await store.load()).find(d=>d.project.id===p.id).project.messages.length}
 },{...synced.cloud,name:'Cloud distinct',cloudRevision:'f'.repeat(64)})
 assert.equal(overflow.out.state,'overflow');assert.equal(overflow.writes,0);assert.equal(overflow.kept,101)
 // Corrupt the current checkpoint, recover the protected prior, never replay.
 const restored=await page.evaluate(async id=>{
  const db=await new Promise(resolve=>{const r=indexedDB.open('ourstudio-drafts-v1');r.onsuccess=()=>resolve(r.result)}),tx=db.transaction('drafts','readwrite'),table=tx.objectStore('drafts')
  const cursor=table.openCursor();cursor.onsuccess=()=>{const c=cursor.result;if(!c)return;if(c.key[1]===id){const row=c.value;new Uint8Array(row.body)[0]^=1;c.update(row)}else c.continue()}
  await new Promise(resolve=>tx.oncomplete=resolve);db.close()
  const draft=(await store.load(true)).find(d=>d.project.id===id)
  const other=await api.openOwnerDrafts([...scope.slice(0,-1),'owner-beta'],()=>true);const cross=(await other.load()).length;other.close()
  return {draft,cross}
 },seed.id)
 assert.equal(restored.draft.recoveredFromPrior,true);assert.equal(restored.draft.project.name,'Owner offline draft');assert.equal(restored.cross,0)
 console.log('PASS actual IndexedDB gzip/AES-GCM, offline/reopen, one CAS replay on reconnect, remote conflict, atomic quota abort, overflow retained, corrupted latest protected prior, account isolation.')
}finally{await browser.close();await vite.close()}
