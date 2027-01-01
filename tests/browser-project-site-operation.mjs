import assert from 'node:assert/strict'
import {createServer} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const vite=await createServer({mode:'owner-local',server:{host:'127.0.0.1',port:0,hmr:false}})
await vite.listen()
const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE??'/usr/bin/chromium',args:['--no-sandbox']})
try{
 const ctx=await browser.newContext({viewport:{width:1280,height:900}}),page=await ctx.newPage(),errors=[],writes=[]
 page.on('pageerror',e=>errors.push(e.message))
 await ctx.route('**/*',route=>{const req=route.request(),url=new URL(req.url());if(url.origin!==origin)return route.abort();if(req.method()!=='GET')writes.push(req.url());if(url.pathname==='/project-site-operation-fixture')return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><div id="root"></div><script type="module" src="/tests/project-site-operation-fixture.tsx"></script>'});return route.continue()})
 await page.goto(origin+'/project-site-operation-fixture')
 const select=page.getByRole('combobox',{name:'Owned site'}),tab=page.getByRole('button',{name:'Planned workflows'}),panel=page.locator('[data-project-graph-view]'),chat=page.locator('[data-project-graph-chat]')
 const send=async text=>{await page.getByRole('textbox',{name:'Dojo chat'}).fill(text);await page.getByRole('button',{name:'Send'}).click()}
 const revision=async(n)=>{await panel.getByText(new RegExp('Encrypted owner-local planned workflow graph · revision '+n)).waitFor()}
 const review=async(text)=>{await send(text);const m=chat.getByText(/To save it with Neo, send Approve graph plan/).last();await m.waitFor();const digest=(await m.innerText()).match(/Approve graph plan ([a-f0-9]{64})/)?.[1];assert(digest);return digest}
 const workers=[];page.on('worker',w=>workers.push(w.url()))
 const exactRequest=async()=>{await send('Show site graph operations');const m=chat.getByText(/Replace #RRGGBB/).last();await m.waitFor();const text=await m.innerText();const line=text.split('\n').find(l=>l.startsWith('Run site graph operation:'));assert(line);const input=JSON.parse(line.slice(line.indexOf('{')));return {...input,color:'#d0e6ff'}}
 const run=async request=>send('Run site graph operation: '+JSON.stringify(request))
 const beforeA=await page.evaluate(()=>window.syntheticSiteDigest('proj-workspace-a'))
 await tab.click();await revision(0)
 const a=await exactRequest();await run(a)
 await chat.getByText(/Neo verified the exact site color candidate/).waitFor()
 await panel.getByText(/Last verified site color candidate/).waitFor();assert.equal(workers.filter(w=>w.includes('neoWebsite.worker')).length,1)
 assert.equal(await page.evaluate(()=>window.syntheticSiteDigest('proj-workspace-a')),beforeA)
 await run(a);await chat.getByText(/Stale or cancelled site operation/).waitFor();assert.equal(workers.filter(w=>w.includes('neoWebsite.worker')).length,1)
 await select.selectOption('proj-workspace-b');await tab.click();await revision(0)
 await run(a);await chat.getByText(/Unbound or stale site operation/).waitFor();assert.equal(workers.filter(w=>w.includes('neoWebsite.worker')).length,1)
 await tab.click();const b=await exactRequest()
 await run({...b,leafId:'leaf-not-bound'});await chat.getByText(/no qualified color operation binding/).waitFor();assert.equal(workers.filter(w=>w.includes('neoWebsite.worker')).length,1)
 await tab.click();await page.getByRole('button',{name:'Toggle unsaved change'}).click();await run(b)
 await chat.getByText(/Exact current saved owner site version unavailable/).waitFor();assert.equal(workers.filter(w=>w.includes('neoWebsite.worker')).length,1)
 await page.getByRole('button',{name:'Toggle unsaved change'}).click();await tab.click()
 const beforeB=await page.evaluate(()=>window.syntheticSiteDigest('proj-workspace-b'))
 await run(b);await chat.getByText(/Neo verified the exact site color candidate/).waitFor();assert.equal(workers.filter(w=>w.includes('neoWebsite.worker')).length,2)
 assert.equal(await page.evaluate(()=>window.syntheticSiteDigest('proj-workspace-b')),beforeB)
 await select.selectOption('proj-workspace-a');await tab.click();await revision(1);await panel.getByText(/Last verified site color candidate/).waitFor()
 await page.reload();await tab.click();await revision(1);await panel.getByText(/Last verified site color candidate/).waitFor()
 const saved=await page.evaluate(async()=>{const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('ourstudio-project-graph-v1');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});const rows=async(name)=>new Promise((resolve,reject)=>{const r=db.transaction(name).objectStore(name).getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});const latest=await rows('latest'),history=await rows('history'),addresses=await new Promise((resolve,reject)=>{const r=db.transaction('latest').objectStore('latest').getAllKeys();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});const receipts=await Promise.all(latest.map(async(r,i)=>{const key=await new Promise((resolve,reject)=>{const req=db.transaction('keys').objectStore('keys').get(addresses[i]);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});const aad=new TextEncoder().encode(JSON.stringify(['ourstudio.project-graph-draft.v1',addresses[i],r.revision]));const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:r.iv,additionalData:aad},key,r.body);const {draft,receipt}=JSON.parse(new TextDecoder().decode(plain));return {kind:receipt.kind,owner:draft.identity.projectId,base:receipt.baseSiteDigest,candidate:receipt.candidateSiteDigest,worker:receipt.requestId,notes:receipt.notes.length,records:draft.records.length}}));db.close();return {latest:latest.length,history:history.length,receipts}})
 assert.equal(saved.latest,2);assert.equal(saved.history,2);assert.equal(new Set(saved.receipts.map(r=>r.worker)).size,2);for(const r of saved.receipts){assert.equal(r.kind,'neo-site-color-candidate');assert.notEqual(r.base,r.candidate);assert.equal(r.notes,4);assert.equal(r.records,0)}
 await select.selectOption('proj-guest');await tab.click();await run(a);await chat.getByText(/verified existing cloud-owned project/).waitFor()
 assert.deepEqual(errors,[]);assert.deepEqual(writes,[])
 console.log('PASS ordinary graph-bound site operation, actual Neo worker x2, exact saved revision, independent receipt, encrypted CAS/reload, cross-site/stale/unbound/unsaved/guest denied')
 await ctx.close()
}finally{await browser.close();await vite.close()}
