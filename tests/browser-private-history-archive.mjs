// Local Chromium, Vite, real IndexedDB/AES-GCM. No provider or user data.
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const vite=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
await vite.listen()
const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium'})
try{
 const ctx=await browser.newContext()
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
 async function open(){
  const page=await ctx.newPage();await page.goto(origin+'/src/ownerDrafts.ts')
  await page.evaluate(async()=>{
   window.api=await import('/src/ownerDrafts.ts')
   window.scope=['synthetic','local','archive-owner']
   window.store=await api.openOwnerDrafts(scope,()=>true)
  });return page
 }
 let page=await open()
 const info=await page.evaluate(async()=>{
  const {createBlankProject}=await import('/src/projectStorage.ts'),p=createBlankProject('Private fixture')
  const source={...p,versions:Array.from({length:101},(_,i)=>({...p.versions[0],label:'Full history '+i})),current:4,cloudRevision:'a'.repeat(64)}
  await store.save(source,true)
  const receipt=await store.saveHistoryArchive(source)
  const same=await store.saveHistoryArchive(source)
  return {id:p.id,receipt,same,active:(await store.load())[0].project.versions.length}
 })
 assert.equal(info.active,101);assert.equal(info.receipt.versionCount,101);assert.equal(info.receipt.promotionAllowed,false);assert.deepEqual(info.receipt,info.same)
 await page.close();page=await open()
 const result=await page.evaluate(async({id,receipt})=>{
  const archive=await store.loadHistoryArchive(id,receipt.digest)
  const other=await api.openOwnerDrafts(['synthetic','local','foreign-owner'],()=>true)
  const denied=await other.loadHistoryArchive(id,receipt.digest)
  other.close()
  return [archive.source.versions.length,archive.source.current,archive.candidateForReview.versions.length,archive.candidateForReview.versions[archive.candidateForReview.current].label,archive.promotionAllowed,denied,(await store.load())[0].pending]
 },info)
 assert.deepEqual(result,[101,4,80,'Full history 4',false,null,true])
 await page.evaluate(async()=>{
  const [active]=await store.load()
  for(let i=1;i<=3;i++)await store.saveHistoryArchive({...active.project,name:'Archive '+i})
  const before=await store.loadHistoryArchive(active.project.id,(await store.saveHistoryArchive(active.project)).digest)
  if(before.source.name!=='Private fixture')throw Error('Existing archive changed')
 })
 await assert.rejects(page.evaluate(async()=>{const [active]=await store.load();await store.saveHistoryArchive({...active.project,name:'Archive fifth'})}),/count budget reached/)
 await page.evaluate(async({id,receipt})=>{
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('ourstudio-history-archives-v1');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
  const {sha256}=await import('/src/releaseProtocol.ts'),account=await sha256(JSON.stringify(scope))
  const tx=db.transaction('historyArchives','readwrite'),table=tx.objectStore('historyArchives'),req=table.get([account,id+':'+receipt.digest])
  req.onsuccess=()=>{const row=req.result;new Uint8Array(row.body)[0]^=1;table.put(row,[account,id+':'+receipt.digest])}
  await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})
  db.close()
 },info)
 await assert.rejects(page.evaluate(({id,receipt})=>store.loadHistoryArchive(id,receipt.digest),info),/OperationError|decrypt|operation failed/i)
 assert.equal(await page.evaluate(async()=> (await store.load())[0].project.versions.length),101)
 console.log('PASS private history archive: encrypted independent reopen/readback, immutable repeat, cross-owner denial, tamper rejection, untouched active draft.')
}finally{await browser.close();await vite.close()}
