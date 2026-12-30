import assert from 'node:assert/strict'
import {createServer} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const vite=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
await vite.listen()
const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium'})
try {
  const ctx=await browser.newContext()
  await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
  async function open(){
    const page=await ctx.newPage()
    await page.goto(origin+'/src/ownerDrafts.ts')
    await page.evaluate(async()=>{
      window.api=await import('/src/ownerDrafts.ts')
      window.scope=['test','db','local','alpha']
      window.store=await api.openOwnerDrafts(scope,()=>true)
    })
    return page
  }
  const first=await open()
  await ctx.setOffline(true)
  await first.evaluate(async()=>{
    await store.save({id:'p',name:'secret title',versions:[{site:{title:'draft'}}],current:0,messages:[],cloudRevision:'a'},true)
  })
  await first.close()
  await ctx.setOffline(false)
  const page=await open()
  await ctx.setOffline(true)
  assert.deepEqual(await page.evaluate(async()=>{
    const drafts=await store.load()
    const other=await api.openOwnerDrafts([...scope.slice(0,-1),'beta'],()=>true)
    const {projects,conflicts}=api.recoverDrafts(null,drafts)
    const server={...projects[0],name:'newer',cloudRevision:'b'}
    const merged=api.recoverDrafts([server],drafts)
    return [projects[0].name,conflicts.size,(await other.load()).length,merged.conflicts.has('p'),merged.projects[0].cloudRevision,server.name]
  }),['secret title',0,0,true,'a','newer'])
  await ctx.setOffline(false)
  const stale=await open()
  await stale.evaluate(()=>store.load())
  await page.evaluate(async()=>{const [d]=await store.load();await store.save({...d.project,name:'latest'},true)})
  await assert.rejects(stale.evaluate(()=>store.remove('p')),/another window/)
  await page.evaluate(async()=>{
    const db=await new Promise(resolve=>{const r=indexedDB.open('ourstudio-drafts-v1');r.onsuccess=()=>resolve(r.result)})
    const tx=db.transaction('drafts','readwrite'), table=tx.objectStore('drafts')
    const req=table.openCursor()
    req.onsuccess=()=>{const c=req.result,row=c.value;new Uint8Array(row.body)[0]^=1;c.update(row)}
    await new Promise(resolve=>tx.oncomplete=resolve)
  })
  await assert.rejects(page.evaluate(()=>store.load()),/OperationError|decrypt|operation failed/i)
  // Corrupt latest remains recoverable without overwriting its authenticated prior.
  assert.deepEqual(await page.evaluate(async()=>{
    const [d]=await store.load(true)
    const conflict=api.recoverDrafts([{...d.project,name:'cloud'}],[d]).conflicts.has('p')
    await store.save({...d.project,name:'review copy'},true)
    const retained=await store.restorePrior('p')
    return [d.project.name,d.recoveredFromPrior,conflict,retained.project.name]
  }),['secret title',true,true,'secret title'])
  // Exact cloud acknowledgement cannot clear a newer encrypted pending edit.
  assert.deepEqual(await page.evaluate(async()=>{
    const {sha256}=await import('/src/releaseProtocol.ts')
    const [old]=await store.load()
    const oldDigest=await sha256(api.draftContent(old.project))
    await store.save({...old.project,name:'new edit'},true)
    const stale=await store.acknowledge('p',oldDigest,'f'.repeat(64))
    const [pending]=await store.load()
    const pointer=(await store.readOutbox()).find(e=>e.id==='save:p')
    const exact=await store.acknowledge('p',pending.contentDigest,'e'.repeat(64))
    const [saved]=await store.load()
    return [stale,pending.pending,!!pointer,exact,saved.pending,saved.project.cloudRevision,(await store.readOutbox()).length]
  }),[false,true,true,true,false,'e'.repeat(64),0])

  console.log('PASS owner drafts: offline save, reopen, account isolation, conflict, stale tab and tamper rejection')
} finally {await browser.close();await vite.close()}
