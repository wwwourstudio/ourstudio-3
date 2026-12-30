// Actual offline Hosting UI, using synthetic guest data; all APIs and external network blocked.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {resolve,sep} from 'node:path'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const dir=resolve(process.argv[2]||'dist'),{origin,draftStorage}=JSON.parse(readFileSync(resolve(dir,'ourstudio-stage-build.json'),'utf8'))
assert.equal(draftStorage,'firebase-owner-direct')
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{
 const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const errors=[],posts=[],workerRequests=[];let denyWorker=false
 await ctx.route('**/*',route=>{const req=route.request(),u=new URL(req.url());if(req.method()!=='GET')posts.push(u.pathname);if(u.origin!==origin||u.pathname.startsWith('/api/')||req.method()!=='GET')return route.abort();if(u.pathname.includes('neoWebsite.worker-')){workerRequests.push(u.pathname);if(denyWorker)return route.abort()}const file=resolve(dir,'.'+(['/','/builder'].includes(u.pathname)?'/index.html':u.pathname));assert(file.startsWith(dir+sep));return route.fulfill({path:file})})
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000)
 const pr=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id===localStorage.getItem('ourstudio.guest.activeProject.v2')))
 const chat=p.getByRole('complementary',{name:'Studio chat'}),frame=p.frameLocator('iframe[title$="website preview"]'),input=chat.getByRole('textbox',{name:'Describe a website change'})
 await p.goto(origin);await p.locator('[data-studio-route-scene=settled][data-studio-route-view=home]').waitFor();const home=p.getByRole('textbox',{name:'What would you like to build?'});await home.fill('Build a custom app');await home.press('Enter');await frame.locator('[data-el="hero-title"]').waitFor();await p.waitForFunction(()=>{let pr=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')||'[]').find(x=>x.id===localStorage.getItem('ourstudio.guest.activeProject.v2'));return pr?.versions[pr.current]?.site.sourceKind==='axiom.local-preview.v2'})
 let before=await pr(),requests=workerRequests.length
 await input.fill('Set the headline color to #123456');await input.press('Enter')
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id===localStorage.getItem('ourstudio.guest.activeProject.v2'))?.messages.at(-1)?.localStyleExecution?.verified===true)
 let after=await pr(),r=after.messages.at(-1).localStyleExecution;assert.equal(after.current,before.current+1);assert.equal(r.projectId,before.id);assert.equal(r.baseVersion,before.current);assert.equal(r.ownerScope,sha(['ourstudio-local-copy-v1',null,before.id]));assert.equal(r.siteDigest,sha(before.versions[before.current].site));assert.equal(r.operation,'style');assert.equal(r.graph.recipe,'ourstudio.dojo.color-graph.v1');assert.deepEqual(r.graph.notes.map(n=>n.node),['scope','literal-color','neo-style','independent-render-check']);assert(r.graph.notes.every(n=>n.state==='verified'));assert.equal(r.graph.learnedModel,false);assert(workerRequests.length>requests);const {projectId,baseVersion,ownerScope,pageId,siteDigest}=r;assert.equal(r.resultDigest,sha({scope:{projectId,baseVersion,ownerScope,pageId,siteDigest},edit:{id:'hero-title',key:'color',value:'#123456'}}));const expected=structuredClone(before.versions[before.current].site);expected.styles['hero-title']={...expected.styles['hero-title'],color:'#123456'};assert.deepEqual(after.versions[after.current].site,expected)
 const title=frame.locator('[data-el="hero-title"]');assert.equal(await title.evaluate(el=>getComputedStyle(el).color),'rgb(18, 52, 86)');console.log('PASS real worker & independently rendered exact heading color, one style property only',JSON.stringify(r))
 await p.reload();await title.waitFor();assert.equal(await title.evaluate(el=>getComputedStyle(el).color),'rgb(18, 52, 86)');assert.deepEqual((await pr()).messages.at(-1).localStyleExecution,r);console.log('PASS exact color and graph receipt restore')
 before=await pr();denyWorker=true;await input.fill('Set the headline color to #654321');await input.press('Enter');await p.getByText(/Local color graph is blocked/).waitFor();assert.equal(await input.inputValue(),'Set the headline color to #654321');assert.equal((await pr()).current,before.current);assert.deepEqual((await pr()).versions,before.versions);console.log('PASS blocked real worker preserves prompt and exact draft')
 denyWorker=false;await input.fill('Set the headline color to url(https://example.com)');await input.press('Enter');await chat.getByText(/AI editing is offline|not connected to a qualified private runtime/).last().waitFor();assert.equal((await pr()).current,before.current);console.log('PASS unsafe/unqualified color syntax abstains')
 assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);console.log('PASS zero HTTP POST, no page errors; no customer data or real Firebase authority')
 await ctx.close()
}finally{await browser.close()}
