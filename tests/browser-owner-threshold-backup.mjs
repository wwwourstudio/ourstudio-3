// Browser-local synthetic fixture; no Firebase, native folder or external provider.
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const vite=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}});await vite.listen()
const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium'})
try{
 const ctx=await browser.newContext()
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
 async function open(){
  const page=await ctx.newPage();await page.goto(origin+'/src/ownerDrafts.ts')
  await page.evaluate(async()=>{window.store=await (await import('/src/ownerDrafts.ts')).openOwnerDrafts(['synthetic','threshold','owner'],()=>true)})
  return page
 }
 let page=await open()
 const receipt=await page.evaluate(async()=>{
  const {createBlankProject}=await import('/src/projectStorage.ts'),{preparePrivateProject}=await import('/src/privateProjectManifest.ts'),{saveOwnerPrimary}=await import('/src/ownerPrimarySave.ts'),{draftContent}=await import('/src/ownerDrafts.ts'),{sha256}=await import('/src/releaseProtocol.ts')
  const seed=createBlankProject('Synthetic threshold'),project={...seed,versions:Array.from({length:80},(_,i)=>({...seed.versions[0],label:'Revision '+i})),current:3,cloudRevision:'a'.repeat(64)}
  const rev=(await preparePrivateProject(project)).revision
  const result=await saveOwnerPrimary(project,{current:()=>true,online:()=>true,saveCloud:async()=>({revision:rev}),retainLocal:(p,pending)=>store.save(p,pending)})
  const acknowledged=await store.acknowledge(project.id,await sha256(draftContent(project)),rev)
  return {result,acknowledged,rev,digest:await sha256(draftContent(project)),id:project.id}
 })
 assert.equal(receipt.result.state,'cloud-confirmed');assert.equal(receipt.result.localBackup,'confirmed');assert(receipt.acknowledged)
 await page.close();page=await open()
 const restored=await page.evaluate(async({id})=>{
  const [draft]=await store.load(),{draftContent}=await import('/src/ownerDrafts.ts'),{sha256}=await import('/src/releaseProtocol.ts')
  return {id:draft.project.id,versions:draft.project.versions.length,current:draft.project.current,pending:draft.pending,rev:draft.project.cloudRevision,digest:await sha256(draftContent(draft.project)),prior:await store.restorePrior(id)}
 },receipt)
 assert.deepEqual(restored,{id:receipt.id,versions:80,current:3,pending:false,rev:receipt.rev,digest:receipt.digest,prior:null})
 const pending=await page.evaluate(async()=>{
  const [draft]=await store.load(),{saveOwnerPrimary}=await import('/src/ownerPrimarySave.ts'),{draftContent}=await import('/src/ownerDrafts.ts'),{sha256}=await import('/src/releaseProtocol.ts')
  const p={...draft.project,versions:[...draft.project.versions,{...draft.project.versions[79],label:'Revision 80'}],current:80}
  const result=await saveOwnerPrimary(p,{current:()=>true,online:()=>true,saveCloud:async()=>{throw Object.assign(Error('Quota exceeded.'),{code:'resource-exhausted'})},retainLocal:(project,pending)=>store.save(project,pending)})
  return {result,digest:await sha256(draftContent(p))}
 })
 assert.equal(pending.result.state,'overflow-local');assert.equal(pending.result.localBackup,'confirmed')
 await page.close();page=await open()
 const final=await page.evaluate(async({id})=>{
  const [draft]=await store.load(),prior=await store.restorePrior(id)
  const {draftContent}=await import('/src/ownerDrafts.ts'),{sha256}=await import('/src/releaseProtocol.ts')
  return [draft.project.versions.length,draft.project.current,draft.pending,draft.project.cloudRevision,await sha256(draftContent(draft.project)),prior.project.versions.length,prior.pending]
 },receipt)
 assert.deepEqual(final,[81,80,true,receipt.rev,pending.digest,80,false])
 console.log('PASS actual encrypted threshold backup: primary confirmed first, independently restored full checkpoint, provider quota pending exact base and protected prior.')
}finally{await browser.close();await vite.close()}
