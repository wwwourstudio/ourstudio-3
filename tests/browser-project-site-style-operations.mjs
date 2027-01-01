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
 const candidate=async prompt=>{await send(prompt);const r=chat.getByText(/To approve this candidate operation, send Approve site operation/).last();await r.waitFor();const digest=(await r.innerText()).match(/Approve site operation ([a-f0-9]{64})/)?.[1];assert(digest);await send('Approve site operation '+digest);const c=chat.getByText(/To apply this exact candidate to the draft, send Adopt site candidate/).last();await c.waitFor();const hash=(await c.innerText()).match(/Adopt site candidate ([a-f0-9]{64})/)?.[1];assert(hash);return hash}
 const adopt=async digest=>send('Adopt site candidate '+digest)
 const draft=async(n,total)=>page.getByText(new RegExp('Draft V'+n+' of '+total)).waitFor()
 const style=(id,key)=>page.frameLocator('iframe[title="Actual site preview"]').locator('[data-el="'+id+'"]').evaluate((e,key)=>getComputedStyle(e).getPropertyValue(key),key)
 const color=()=>style('journeys-title','color')
 const size=()=>style('hero-title','font-size')
 const baseline=await color();const beforeA=await page.evaluate(()=>window.syntheticSiteDigest('proj-workspace-a'))
 await tab.click();await send('Show site graph operations');const list=chat.getByText(/Replace #RRGGBB/).last();await list.waitFor();const boundLine=(await list.innerText()).split('\n').find(line=>line.startsWith('Run site graph operation:')&&line.includes('"elementId":"journeys-title"')&&line.includes('"parameter":"color"'));assert(boundLine);const bound=JSON.parse(boundLine.slice(boundLine.indexOf('{')));await send('Run site graph operation: '+JSON.stringify({...bound,instanceId:'["wrong-page","element:journeys-title",0]',value:'#243647'}));await chat.getByText(/Exact rendered text instance no longer qualifies/).waitFor();assert.equal(count(),0)
 await send('Make the Card Title color #243647');await chat.getByText(/Which exact rendered text should change/).waitFor();assert.equal(count(),0)
 await send('Make the Story Heading color #243647');await chat.getByText(/No unique qualified rendered Story Heading/).waitFor();assert.equal(count(),0)
 await send('Make the Hero CTA font size 42px');await chat.getByText(/No unique qualified rendered Hero CTA/).waitFor();assert.equal(count(),0)
 await send('Make the hero headline font size 42px and publish');await chat.getByText(/What exact font size/).waitFor();assert.equal(count(),0)
 const a=await candidate('Make the Journeys Heading color #243647');assert.equal(count(),1);assert.equal(await color(),baseline)
 await page.getByRole('button',{name:'Toggle unsaved change'}).click();await adopt(a);await chat.getByText(/Exact current saved owner site version unavailable|Current editor revision is not the exact saved site|Site adoption scope changed|Exact unconsumed site candidate unavailable or stale/).waitFor();await draft(1,1)
 await page.getByRole('button',{name:'Toggle unsaved change'}).click();await adopt(a);await chat.getByText(/Adopted exact verified text style in local draft V2/).waitFor();await draft(2,2)
 await panel.getByText(/Latest site candidate adoption authorization/).click();await panel.getByText(/Exact adopted draft is current/).waitFor();assert.equal(await color(),'rgb(36, 54, 71)');assert.notEqual(await page.evaluate(()=>window.syntheticSiteDigest('proj-workspace-a')),beforeA)
 await select.selectOption('proj-workspace-b');await tab.click();const oldSize=await size();const b=await candidate('Make the hero headline font size 42px');assert.equal(count(),2);assert.equal(await size(),oldSize)
 await adopt(a);await chat.getByText(/Exact unconsumed site candidate unavailable or stale/).waitFor();await draft(1,1)
 await adopt(b);await chat.getByText(/Adopted exact verified text style in local draft V2/).waitFor();await draft(2,2);assert.equal(await size(),'42px')
 await select.selectOption('proj-workspace-a');await tab.click();await draft(2,2);assert.equal(await color(),'rgb(36, 54, 71)')
 await page.getByRole('button',{name:'Undo draft'}).click();await draft(1,2);assert.equal(await color(),baseline);assert.equal(await page.evaluate(()=>window.syntheticSiteDigest('proj-workspace-a')),beforeA)
 await adopt(a);await chat.getByText(/Exact unconsumed site candidate unavailable/).waitFor();await draft(1,2);assert.equal(count(),2)
 await page.reload();await tab.click();await draft(1,2);await panel.getByText(/Latest site candidate adoption authorization/).click();await panel.getByText(/Exact adopted draft is retained in history/).waitFor();assert.equal(await color(),baseline)
 await page.getByRole('button',{name:'Redo draft'}).click();await draft(2,2);await panel.getByText(/Exact adopted draft is current/).waitFor();assert.equal(await color(),'rgb(36, 54, 71)')
 const sizes=await page.evaluate(async()=>{const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('ourstudio-project-graph-v1');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});const rows=name=>new Promise((resolve,reject)=>{const r=db.transaction(name).objectStore(name).getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});const latest=await rows('latest'),history=await rows('history');db.close();return {latest:latest.length,history:history.length}})
 assert.deepEqual(sizes,{latest:2,history:4});assert.deepEqual(writes,[]);assert.deepEqual(errors,[])
 console.log('PASS exact nonhero text color + hero font size, actual Neo x2, reviewed/adopted x2, ambiguity/cross-page/button/compound denied, exact preview CSS, undo/reload/redo, stale/cross-site rejected, zero provider writes')
 await ctx.close()
}finally{await browser.close();await vite.close()}
