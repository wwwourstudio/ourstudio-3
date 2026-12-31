// Exact compiled builder chat entry: explicit broad repair invokes the existing
// verified graph, not an exact-element fallback. No intervention before Send.
import assert from 'node:assert/strict'
import {normalizeSite,original} from '../src/builderData.ts'
import {buildDependencyMap} from '../src/dependencyMap.ts'
import {readFileSync} from 'node:fs'
import {resolve,sep} from 'node:path'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const dir=resolve(process.argv[2]||'dist'),{origin}=JSON.parse(readFileSync(resolve(dir,'ourstudio-stage-build.json'),'utf8'))
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
const site=normalizeSite(structuredClone(original)),template=site.journeys[0]
site.journeys=Array.from({length:35},(_,i)=>({...template,id:'tranche-'+i,name:'Fixture '+i}))
const elementIds=site.journeys.map(j=>'card-'+j.id+'-name'),nodeIds=elementIds.map(id=>'leaf-home-'+id)
for(const id of elementIds)site.styles[id]={fontSize:'999px'}
site.footerSocialLinks=[{platform:'instagram',url:''}]
const graph=buildDependencyMap(site)
assert(nodeIds.every(id=>graph.nodeMap[id].issues.some(i=>i.code==='FONT_SIZE_BOUNDS')))
try{for(const width of [1440,390]){
 const ctx=await browser.newContext({viewport:{width,height:width===1440?900:844},reducedMotion:'reduce'}),workers=[],posts=[],errors=[]
 await ctx.route('**/*',route=>{const req=route.request(),url=new URL(req.url());if(req.method()!=='GET')posts.push(url.href);if(url.origin!==origin||url.pathname.startsWith('/api/')||req.method()!=='GET')return route.abort();if(url.pathname.includes('siteNeoDependencyDag.worker-'))workers.push(url.pathname);const file=resolve(dir,'.'+(['/','/builder'].includes(url.pathname)?'/index.html':url.pathname));assert(file.startsWith(dir+sep));return route.fulfill({path:file})})
 await ctx.addInitScript(site=>{if(self!==top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'proj-neo-tranche-fixture',name:'Neo tranche fixture',versions:[{site,label:'Fixture'}],current:0,messages:[{prompt:'Undo last change',reply:'Restore fixture for an explicit repair turn.',versionIndex:0}]}]));localStorage.setItem('ourstudio.guest.activeProject.v2','proj-neo-tranche-fixture')},site)
 await ctx.addInitScript(()=>{const NativeWorker=window.Worker,live=new Set(),evidence={peak:0,created:0,terminated:0};window.Worker=class extends NativeWorker{constructor(url,options){super(url,options);if(String(url).includes('siteNeoDependencyDag.worker-')){this.__fixtureId=++evidence.created;live.add(this.__fixtureId);evidence.peak=Math.max(evidence.peak,live.size)}}terminate(){if(live.delete(this.__fixtureId))evidence.terminated++;return super.terminate()}};window.__trancheEvidence=evidence})
 const p=await ctx.newPage();p.setDefaultTimeout(90000);p.on('pageerror',e=>errors.push(e.message));const chat=p.getByRole('complementary',{name:'Studio chat'}),skip=p.getByRole('dialog').getByRole('button',{name:'Skip',exact:true}).last(),saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-neo-tranche-fixture'))
 await p.goto(origin+'/builder?project=proj-neo-tranche-fixture');await p.locator('[data-studio-route-scene=settled][data-studio-route-view=builder]').waitFor();if(await skip.isVisible())await skip.click();await p.frameLocator('iframe[title$="website preview"]').locator('[data-el="hero-title"]').waitFor();assert.equal((await saved()).current,0)
 if(width<1024&&!await chat.isVisible())await p.getByRole('button',{name:'Open chat'}).click();const input=chat.getByRole('textbox',{name:'Describe a website change'});await input.waitFor();const prompt=width===1440?'Can you check and fix the whole site?':'Review this site for incomplete content and layout issues and fix all eligible issues';await input.fill(prompt);await p.waitForTimeout(300);assert.equal((await saved()).current,0);assert.equal(workers.length,0);await input.press('Enter')
 await p.waitForFunction(count=>{const pr=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-neo-tranche-fixture');return pr.current===1&&pr.messages.at(-1)?.neoDagExecution?.fixedNodeIds?.length===count},nodeIds.length)
 const after=await saved(),receipt=after.messages.at(-1).neoDagExecution,evidence=await p.evaluate(()=>window.__trancheEvidence)
 assert(receipt.plannedTranches>=2);assert(receipt.nodes.length>64);assert.deepEqual(receipt.fixedNodeIds.slice().sort(),nodeIds.slice().sort());assert.equal(receipt.requirementsComplete,false)
 assert(elementIds.every(id=>after.versions[1].site.styles[id].fontSize==='180px'));assert.equal(after.versions[1].site.footerSocialLinks[0].url,'')
 assert(receipt.nodes.some(n=>n.nodeId==='leaf-footer-social-instagram'&&n.status==='failed'&&n.code==='owner-input-required'))
 assert(receipt.nodes.some(n=>n.nodeId==='site-root'&&n.status==='blocked'&&n.blockedBy.includes('leaf-footer-social-instagram')))
 assert.equal(evidence.created,receipt.workerStarts);assert.equal(evidence.created,evidence.terminated);assert(receipt.peakObservedWorkers>1&&receipt.peakObservedWorkers<=evidence.peak);assert(evidence.created>64&&evidence.peak>1&&evidence.peak<=4);assert(workers.length>=receipt.workerStarts);assert.deepEqual(errors,[]);assert.deepEqual(posts,[])
 assert.equal(after.messages.at(-1).prompt,prompt);assert.equal(receipt.mode,'repair');assert.match(after.messages.at(-1).reply,/Dojo split the graph into \d+ bounded tranches/);assert.match(after.messages.at(-1).reply,/Instagram/i);assert(!after.messages.at(-1).reply.includes('axiom.website_edit'));assert(!after.messages.at(-1).reply.includes('Which exact element'));await input.waitFor();await input.fill('Review for incomplete content and layout');await input.press('Enter');await p.waitForFunction(()=>{const r=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-neo-tranche-fixture');return r.messages.at(-1)?.neoDagExecution?.mode==='audit'});const audited=await saved();assert.equal(audited.current,after.current);assert.equal(audited.messages.at(-1).neoDagExecution.fixedNodeIds.length,0);assert.match(audited.messages.at(-1).reply,/I checked/)
 console.log(JSON.stringify({width,plannedTranches:receipt.plannedTranches,actualWorkerObjects:evidence.created,terminated:evidence.terminated,peakActualWorkers:evidence.peak,fixed:receipt.fixedNodeIds.length,ownerUnknownUnchanged:true,allNodes:receipt.nodes.length}));await ctx.close()
}}finally{await browser.close()}
