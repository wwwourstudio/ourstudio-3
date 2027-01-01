import assert from 'node:assert/strict'
import {createServer} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const vite=await createServer({mode:'owner-local',server:{host:'127.0.0.1',port:0,hmr:false}})
await vite.listen()
const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE??'/usr/bin/chromium',args:['--no-sandbox']})
try{
 const ctx=await browser.newContext({viewport:{width:1440,height:900}}),page=await ctx.newPage(),errors=[],writes=[],workers=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('worker',w=>workers.push(w.url()))
 await ctx.route('**/*',route=>{const req=route.request(),url=new URL(req.url());if(url.origin!==origin)return route.abort();if(req.method()!=='GET')writes.push(req.url());if(url.pathname==='/site-adoption-fixture')return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><div id="root"></div><script type="module" src="/tests/project-site-adoption-fixture.tsx"></script>'});return route.continue()})
 await page.goto(origin+'/site-adoption-fixture')
 const chat=page.locator('[data-project-graph-chat]'),panel=page.locator('[data-project-graph-view]'),select=page.getByRole('combobox',{name:'Owned site'}),tab=page.getByRole('button',{name:'Planned workflows'})
 const count=()=>workers.filter(w=>w.includes('neoWebsite.worker')).length
 const send=async text=>{await page.getByRole('textbox',{name:'Dojo chat'}).fill(text);await page.getByRole('button',{name:'Send'}).click()}
 const candidate=async color=>{await send('Make the hero headline color '+color);const r=chat.getByText(/To approve this candidate operation, send Approve site operation/).last();await r.waitFor();const digest=(await r.innerText()).match(/Approve site operation ([a-f0-9]{64})/)?.[1];assert(digest);await send('Approve site operation '+digest);const c=chat.getByText(/To apply this exact candidate to the draft, send Adopt site candidate/).last();await c.waitFor();const hash=(await c.innerText()).match(/Adopt site candidate ([a-f0-9]{64})/)?.[1];assert(hash);return hash}
 const adopt=async digest=>send('Adopt site candidate '+digest)
 const draft=async(n,total)=>page.getByText(new RegExp('Draft V'+n+' of '+total)).waitFor()
 const color=()=>page.frameLocator('iframe[title="Actual site preview"]').locator('[data-el="hero-title"]').evaluate(e=>getComputedStyle(e).color)
 const baseline=await color();const beforeA=await page.evaluate(()=>window.syntheticSiteDigest('proj-workspace-a'))
 await tab.click();const a=await candidate('#d0e6ff');assert.equal(count(),1);assert.equal(await color(),baseline)
 await page.getByRole('button',{name:'Toggle unsaved change'}).click();await adopt(a);await chat.getByText(/Exact current saved owner site version unavailable|Current editor revision is not the exact saved site|Site adoption scope changed|Exact unconsumed site candidate unavailable or stale/).waitFor();await draft(1,1)
 await page.getByRole('button',{name:'Toggle unsaved change'}).click();await adopt(a);await chat.getByText(/Adopted exact verified color in local draft V2/).waitFor();await draft(2,2)
 await panel.getByText(/Latest site candidate adoption authorization/).click();await panel.getByText(/Exact adopted draft is current/).waitFor();assert.equal(await color(),'rgb(208, 230, 255)');assert.notEqual(await page.evaluate(()=>window.syntheticSiteDigest('proj-workspace-a')),beforeA)
 await select.selectOption('proj-workspace-b');await tab.click();const b=await candidate('#d2e8ff');assert.equal(count(),2)
 await adopt(a);await chat.getByText(/Exact unconsumed site candidate unavailable or stale/).waitFor();await draft(1,1)
 await adopt(b);await chat.getByText(/Adopted exact verified color in local draft V2/).waitFor();await draft(2,2);assert.equal(await color(),'rgb(210, 232, 255)')
 await select.selectOption('proj-workspace-a');await tab.click();await draft(2,2);assert.equal(await color(),'rgb(208, 230, 255)')
 await page.getByRole('button',{name:'Undo draft'}).click();await draft(1,2);assert.equal(await color(),baseline);assert.equal(await page.evaluate(()=>window.syntheticSiteDigest('proj-workspace-a')),beforeA)
 await adopt(a);await chat.getByText(/Exact unconsumed site candidate unavailable/).waitFor();await draft(1,2);assert.equal(count(),2)
 await page.reload();await tab.click();await draft(1,2);await panel.getByText(/Latest site candidate adoption authorization/).click();await panel.getByText(/Exact adopted draft is retained in history/).waitFor();assert.equal(await color(),baseline)
 await page.getByRole('button',{name:'Redo draft'}).click();await draft(2,2);await panel.getByText(/Exact adopted draft is current/).waitFor();assert.equal(await color(),'rgb(208, 230, 255)')
 const sizes=await page.evaluate(async()=>{const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('ourstudio-project-graph-v1');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});const rows=name=>new Promise((resolve,reject)=>{const r=db.transaction(name).objectStore(name).getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});const latest=await rows('latest'),history=await rows('history');db.close();return {latest:latest.length,history:history.length}})
 assert.deepEqual(sizes,{latest:2,history:4});assert.deepEqual(writes,[]);assert.deepEqual(errors,[])
 console.log('PASS real Neo x2, single-use exact encrypted adoption x2, shared editor commit, real rendered preview, independent site history, undo/reload/redo, cross-site/stale rejected; zero provider writes')
 await ctx.close()
}finally{await browser.close();await vite.close()}
