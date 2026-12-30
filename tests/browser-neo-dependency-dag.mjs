import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import express from 'express'
import {build} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const dir=await mkdtemp(join(tmpdir(),'ourstudio-neo-dag-browser-'))
let server,browser
try{
 await build({mode:'production',build:{outDir:dir,emptyOutDir:true,rollupOptions:{input:resolve('tests/neo-dag-harness.html')}}})
 const app=express();app.use(express.static(dir));server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
 const ctx=await browser.newContext({viewport:{width:1440,height:900}}),requests=[],errors=[],posts=[]
 await ctx.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(req.method()!=='GET')posts.push(req.url());if(u.origin!==base||req.method()!=='GET')return r.abort();if(u.pathname.includes('siteNeoDependencyDag.worker-'))requests.push(u.pathname);return r.continue()})
 await ctx.addInitScript(()=>{const NativeWorker=window.Worker,live=new Set(),names=[],evidence={peak:0,created:0,terminated:0,names};window.Worker=class extends NativeWorker{constructor(url,options){super(url,options);this.__fixtureId=++evidence.created;live.add(this.__fixtureId);names.push(options?.name);evidence.peak=Math.max(evidence.peak,live.size)}terminate(){if(live.delete(this.__fixtureId))evidence.terminated++;return super.terminate()}};window.__neoEvidence=evidence})
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/tests/neo-dag-harness.html');await p.waitForFunction(()=>typeof window.runNeoDagFixture==='function');const r=await p.evaluate(()=>window.runNeoDagFixture());const {first,second,missing,parent}=r.ids
 function outcome(run,id){return run.report.outcomes.find(x=>x.nodeId===id)}
 assert.equal(r.firstRun.report.complete,true);assert.equal(r.firstRun.report.peakAdmitted,3);assert.equal(r.firstRun.report.workerStarts,4);assert.equal(r.firstRun.candidate.verified,true);assert.equal(r.firstRun.candidate.site.styles['hero-title'].fontSize,'180px');assert.equal(r.firstRun.candidate.site.styles['hero-subtitle'].fontSize,'180px');assert.equal(r.originalSite.styles['hero-title'].fontSize,'999px');const root=outcome(r.firstRun,parent);assert.equal(root.receipt.note.patches.length,2);assert.equal(root.receipt.childReceipts.length,3);assert(root.startedAtMs>=outcome(r.firstRun,first).startedAtMs);assert.equal(new Set(r.firstRun.report.outcomes.map(x=>x.neoId)).size,4)
 assert.equal(r.blocked.report.complete,false);assert.equal(outcome(r.blocked,first).status,'verified');assert.equal(outcome(r.blocked,second).status,'verified');assert.equal(outcome(r.blocked,missing).status,'failed');assert.equal(outcome(r.blocked,missing).code,'owner-input-required');assert.deepEqual(outcome(r.blocked,parent).blockedBy,[missing]);assert.equal(outcome(r.blocked,parent).workerObserved,false);assert.equal(r.blocked.report.workerStarts,3);assert.equal(r.blocked.candidate.verified,false);assert.equal(r.blocked.candidate.site.styles['hero-title'].fontSize,'999px');assert.equal(r.blocked.partialCandidate.verified,true);assert.equal(r.blocked.partialCandidate.site.styles['hero-title'].fontSize,'180px');assert.equal(r.blocked.partialCandidate.fixedNodeIds.length,2);assert(r.blocked.escalations.some(e=>e.dependencyId===missing&&e.disposition==='owner-input'))
 assert.equal(outcome(r.retried,first).status,'reused');assert.equal(outcome(r.retried,second).status,'reused');assert.equal(outcome(r.retried,missing+'/inspect').status,'verified');assert.equal(outcome(r.retried,missing).status,'failed');assert.equal(outcome(r.retried,missing).neoId,outcome(r.blocked,missing).neoId);assert.equal(r.retried.report.workerStarts,2);assert.equal(r.retried.requirementsComplete,false);assert.equal(r.isolated,true)
 assert(r.selectedPlan.nodes.some(n=>n.id===parent&&n.deps.length));assert.equal(r.selectedRun.candidate.verified,true);assert.equal(r.selectedRun.candidate.site.styles['hero-title'].fontSize,'180px');const live=await p.evaluate(()=>window.__neoEvidence);assert(live.peak>=3);assert.equal(live.created,live.terminated);assert.equal(live.created,r.firstRun.report.workerStarts+r.blocked.report.workerStarts+r.retried.report.workerStarts+r.selectedRun.report.workerStarts);assert.deepEqual(errors,[]);assert.deepEqual(posts,[]);console.log(JSON.stringify({realWorkerObjects:live.created,terminated:live.terminated,peakActualLiveWorkerObjects:live.peak,firstPeakAdmitted:r.firstRun.report.peakAdmitted,firstPeakObservedWorkerStarts:r.firstRun.report.peakObservedWorkers,failedNode:missing,blockedParent:parent,recursiveReused:r.retried.report.reused,recursiveNewWorkers:r.retried.report.workerStarts,distinctOwnerNeo:r.isolated,staticCandidateVerified:r.firstRun.candidate.verified,networkWorkerRequests:requests.length}))
 const requested=await p.evaluate(()=>window.runRequestedPageFixture())
 const routeCandidate=requested.result.candidate
 assert(routeCandidate.verified,routeCandidate.reason)
 assert.deepEqual(routeCandidate.fixedNodeIds.slice().sort(),requested.nodeIds.slice().sort())
 assert(routeCandidate.site.pages.some(p=>p.id==='services')&&routeCandidate.site.pages.some(p=>p.id==='portfolio'))
 assert(requested.result.report.workerStarts>=2)
 console.log(JSON.stringify({actualRequestedPageWorkers:requested.result.report.workerStarts,repairedRouteLeaves:routeCandidate.fixedNodeIds,verified:routeCandidate.verified}))
 await ctx.close()
}finally{await browser?.close();if(server)await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true})}
