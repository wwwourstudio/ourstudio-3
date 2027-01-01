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
 await ctx.route('**/*',route=>{const req=route.request(),url=new URL(req.url());if(url.origin!==origin)return route.abort();if(req.method()!=='GET')writes.push(req.url());if(url.pathname==='/project-graph-blueprint-fixture')return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><div id="root"></div><script type="module" src="/tests/project-graph-blueprint-fixture.tsx"></script>'});return route.continue()})
 await page.goto(origin+'/project-graph-blueprint-fixture')
 const select=page.getByRole('combobox',{name:'Owned site'}),tab=page.getByRole('button',{name:'Planned workflows'}),panel=page.locator('[data-project-graph-view]'),chat=page.locator('[data-project-graph-chat]')
 const send=async text=>{await page.getByRole('textbox',{name:'Dojo chat'}).fill(text);await page.getByRole('button',{name:'Send'}).click()}
 const revision=async(n)=>{await panel.getByText(new RegExp('Encrypted owner-local planned workflow graph · revision '+n)).waitFor()}
 const review=async(text)=>{await send(text);const m=chat.getByText(/To save it with Neo, send Approve graph plan/).last();await m.waitFor();const digest=(await m.innerText()).match(/Approve graph plan ([a-f0-9]{64})/)?.[1];assert(digest);return digest}
 const cards=panel.locator('[aria-label="Site blueprint cards"]')
 await tab.click();await revision(1);await cards.waitFor();assert.equal(await cards.getByRole('button').count(),9)
 assert.equal(await chat.getByText(/Observed site blueprint Neo worker start/).count(),1)
 await cards.getByRole('button',{name:'Shared Tools'}).click();assert.match(await panel.innerText(),/Selected site features/)
 const a=await review('Plan a workflow for Contact form under Project graph / Public Pages')
 await select.selectOption('proj-workspace-b');await tab.click();await revision(1);await cards.waitFor();assert.equal(await cards.getByRole('button').count(),9)
 await send('Approve graph plan '+a);await chat.getByText(/unavailable or stale for this project/).waitFor()
 await tab.click();await revision(1)
 await select.selectOption('proj-workspace-a');await tab.click();await revision(1);await cards.waitFor()
 assert.equal(await chat.getByText(/Observed site blueprint Neo worker start/).count(),0)
 await page.reload();await tab.click();await revision(1);await cards.waitFor()
 assert.equal(await chat.getByText(/Observed site blueprint Neo worker start/).count(),0)
 const saved=await page.evaluate(async()=>{const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('ourstudio-project-graph-v1');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});const rows=async(name)=>new Promise((resolve,reject)=>{const r=db.transaction(name).objectStore(name).getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});const ks=await rows('keys'),history=await rows('history'),latest=await rows('latest');const addresses=await new Promise((resolve,reject)=>{const r=db.transaction('latest').objectStore('latest').getAllKeys();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});const graphs=await Promise.all(latest.map(async(r,i)=>{const key=await new Promise((resolve,reject)=>{const req=db.transaction('keys').objectStore('keys').get(addresses[i]);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});const aad=new TextEncoder().encode(JSON.stringify(['ourstudio.project-graph-draft.v1',addresses[i],r.revision]));const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:r.iv,additionalData:aad},key,r.body);const {draft,receipt}=JSON.parse(new TextDecoder().decode(plain));const features=draft.records.find(x=>x.label==='Selected site features');return {project:draft.identity.projectId,rootCards:draft.records.filter(x=>x.parent===draft.identity.rootId).length,features:draft.records.filter(x=>x.parent===features.id).map(x=>x.label),worker:receipt.workerId}}));db.close();return {keys:ks.length,history:history.length,latest:latest.length,encrypted:latest.every(r=>r.body instanceof ArrayBuffer),graphs}})
 assert.equal(saved.keys,2);assert.equal(saved.history,2);assert.equal(saved.latest,2);assert(saved.encrypted);assert.equal(new Set(saved.graphs.map(g=>g.worker)).size,2);for(const g of saved.graphs){assert.equal(g.rootCards,9);assert.deepEqual(g.features,g.project==='proj-workspace-a'?['Booking']:['Contact form'])}
 await select.selectOption('proj-guest');await tab.click();await panel.getByText(/verified existing cloud-owned project/).waitFor()
 assert.deepEqual(errors,[]);assert.deepEqual(writes,[])
 console.log('PASS nine direct cards, actual Neo bootstrap exactly once per site, scope switch, encrypted CAS and reload, guest denial')
 await ctx.close()
}finally{await browser.close();await vite.close()}
