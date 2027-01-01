import assert from 'node:assert/strict'
import {createServer} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const vite=await createServer({cacheDir:'.vite-owner-drafts-modular',server:{host:'127.0.0.1',port:0,hmr:false}});await vite.listen()
const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{
 const ctx=await browser.newContext(),posts=[]
 await ctx.route('**/*',r=>{const req=r.request();if(req.method()!=='GET')posts.push(req.url());return new URL(req.url()).origin===origin&&req.method()==='GET'?r.continue():r.abort()})
 const page=await ctx.newPage();await page.goto(origin+'/src/ownerDrafts.ts')
 const result=await page.evaluate(async()=>{
  const api=await import('/src/ownerDrafts.ts'),{sha256}=await import('/src/releaseProtocol.ts'),scope=['synthetic','module-parity','owner'],account=await sha256(JSON.stringify(scope))
  let allowed=true;const store=await api.openOwnerDrafts(scope,()=>allowed)
  const project={id:'legacy',name:'Synthetic legacy',versions:[{site:{title:'legacy'}}],current:0,messages:[]}
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('ourstudio-drafts-v1');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
  const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
  const key=await request(db.transaction('keys').objectStore('keys').get(account))
  const encoder=new TextEncoder(),tag=crypto.randomUUID(),iv=crypto.getRandomValues(new Uint8Array(12))
  const body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(JSON.stringify([account,project.id,tag]))},key,encoder.encode(JSON.stringify({project,pending:true})))
  const tx=db.transaction('drafts','readwrite');tx.objectStore('drafts').add({tag,iv,body},[account,project.id]);await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})
  const legacy=(await store.load()).find(x=>x.project.id===project.id)
  const nativeCompression=globalThis.CompressionStream;Object.defineProperty(globalThis,'CompressionStream',{value:undefined,configurable:true})
  await store.save({...project,id:'raw',name:'Raw fallback'},true)
  Object.defineProperty(globalThis,'CompressionStream',{value:nativeCompression,configurable:true})
  const rawRow=await request(db.transaction('drafts').objectStore('drafts').get([account,'raw']))
  const messages=Array.from({length:205},(_,i)=>({prompt:'Synthetic '+i,reply:'Result '+i}))
  const manifest=await store.saveChatSegments(project.id,messages),restored=await store.loadChatSegments(project.id)
  const entries=[{cardId:'fixture',instanceId:'worker-fixture',stage:'rights-gate',reason:'Synthetic rejection',recordedAt:'2026-01-01T00:00:00Z'}]
  await store.saveCodropsLedger(entries);const ledger=await store.loadCodropsLedger()
  const foreign=await api.openOwnerDrafts([...scope.slice(0,-1),'foreign'],()=>true)
  const deniedSegments=await foreign.loadChatSegments(project.id),deniedLedger=await foreign.loadCodropsLedger();foreign.close()
  const reopened=await api.openOwnerDrafts(scope,()=>true),rawReopened=(await reopened.load()).find(x=>x.project.id==='raw')
  const segmentTx=db.transaction('chatSegments','readwrite'),segmentStore=segmentTx.objectStore('chatSegments'),seg=[account,project.id+':1'],segmentRequest=segmentStore.get(seg)
  segmentRequest.onsuccess=()=>{const row=segmentRequest.result;new Uint8Array(row.body)[0]^=1;segmentStore.put(row,seg)}
  await new Promise((resolve,reject)=>{segmentTx.oncomplete=resolve;segmentTx.onerror=()=>reject(segmentTx.error)})
  let tamperDenied=false;try{await reopened.loadChatSegments(project.id)}catch{tamperDenied=true}
  allowed=false;let revokedDenied=false;try{await store.loadCodropsLedger()}catch{revokedDenied=true}
  store.close();reopened.close();db.close()
  return {nonextractable:key.extractable===false,legacy:legacy.project.name,rawCodec:rawRow.codec,rawReopened:rawReopened.project.name,segments:manifest.payload.segmentCount,chatMatches:restored.ok&&JSON.stringify(restored.messages)===JSON.stringify(messages),ledgerMatches:JSON.stringify(ledger)===JSON.stringify(entries),foreignSegmentDenied:!deniedSegments.ok,foreignLedgerDenied:deniedLedger.length===0,tamperDenied,revokedDenied}
 })
 assert.deepEqual(result,{nonextractable:true,legacy:'Synthetic legacy',rawCodec:'raw-v1',rawReopened:'Raw fallback',segments:3,chatMatches:true,ledgerMatches:true,foreignSegmentDenied:true,foreignLedgerDenied:true,tamperDenied:true,revokedDenied:true})
 assert.deepEqual(posts,[]);console.log('PASS exact legacy AAD, raw codec fallback, nonextractable key, encrypted segment/ledger parity, owner revocation and tamper rejection',result)
}finally{await browser.close();await vite.close()}
