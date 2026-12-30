import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {OfflineRegistry} from '../kits/axiom-site-dojo-scoped-companion-v1/registry.mjs'
import {constructProjectGraph,projectManifest,PROJECT_NODE,PROJECT_MOTION,inspectProjectGraph} from '../kits/axiom-site-dojo-scoped-companion-v1/project-motion-runner.mjs'
import {PEEL} from '../kits/axiom-site-dojo-scoped-companion-v1/capability-catalog.mjs'
import {ORIGINAL_PEEL_SOURCE} from '../src/localPeelPreview'
import {ORIGINAL_STORYBOARD_SOURCE} from '../src/localMotionPreview'
import {composeInitialPreview} from '../src/initialPreviewGraph'
import {documentFor} from '../src/builderData'
const sha=(s:string)=>createHash('sha256').update(s).digest('hex')
const owner='local-'+'a'.repeat(32),other='local-'+'b'.repeat(32),site='proj-local-motion-test'
test('actual project graph binds exact draft and immutable revision; explicit enrollment only',()=>{
 const p=mkdtempSync(join(tmpdir(),'os-motion-test-'))
 const preview=composeInitialPreview('Build a photography website named "River Light"',true)!
 const graph=constructProjectGraph(owner,site,1,sha(JSON.stringify(preview.site)))
 const config={statePath:join(p,'test.sqlite'),coreDir:join(p,'none'),pythonPath:join(p,'none'),projectGraph:graph}
 try{
 assert.ok(inspectProjectGraph(graph));assert.equal(inspectProjectGraph({...graph,siteDigest:'0'.repeat(64)}),null)
 const r=new OfflineRegistry(config);assert.equal(r.approveSite(owner,JSON.stringify(projectManifest('axiom.site.v1',graph))).status,'blocked');assert.equal(r.approveProjectGraph(other).status,'blocked')
 assert.equal(r.approveProjectGraph(owner).status,'approved')
 const token=r.openLocalSession(site,owner);assert.ok(token);assert.equal(r.openLocalSession(site,other),null)
 const q={version:'axiom.site.v1',requestId:'motion-unit-1',siteId:site,sourceRevision:graph.digest,page:'home',component:PROJECT_NODE,capability:PROJECT_MOTION,kind:'proposal',inputs:{graph:graph.digest},evidence:[]}
 assert.equal(r.dispatch(token,JSON.stringify({...q,requestId:'wrong-site',siteId:'proj-other-site'})).instance,null)
 assert.equal(r.dispatch(token,JSON.stringify({...q,requestId:'wrong-graph',inputs:{graph:'0'.repeat(64)}})).instance,null)
 const res=r.dispatch(token,JSON.stringify(q));assert.equal(res.reason,'project_motion_verified');assert.equal(res.receipt.siteDigest,graph.siteDigest);assert.equal(res.receipt.productionAuthorized,false);assert.equal(res.result?.length,6);assert.equal(r.validateReceipt(token,JSON.stringify(q),JSON.stringify(res.receipt)),true);assert.equal(r.snapshot(token)?.instances.length,1)
 assert.equal(r.dispatch(token,JSON.stringify(q)).replayed,true);assert.equal(r.snapshot(token)?.instances.length,1);
 const p2={...q,requestId:'peel-unit-1',component:'interaction:hero-peel',capability:PEEL};const peel=r.dispatch(token,JSON.stringify(p2));assert.equal(peel.reason,'project_peel_verified');assert.equal(peel.result?.length,5);assert.equal(peel.receipt.neoId,res.receipt.neoId);assert.notEqual(peel.instance?.instanceId,res.instance?.instanceId);assert.equal(r.validateReceipt(token,JSON.stringify(p2),JSON.stringify(peel.receipt)),true);assert.equal(r.dispatch(token,JSON.stringify(p2)).replayed,true);assert.equal(r.snapshot(token)?.instances.length,2);r.close()
 const modified=constructProjectGraph(owner,site,2,sha('changed'))
 const r2=new OfflineRegistry({...config,projectGraph:modified});assert.equal(r2.approveProjectGraph(owner).status,'blocked');r2.close()
 }finally{rmSync(p,{recursive:true,force:true})}
})
test('exact original script source; only opt-in locally scoped preview, never export',()=>{
 assert.equal(sha(ORIGINAL_STORYBOARD_SOURCE),'1820ba6076fbced51219de429920b4bb03b48b8ed5743fc722d9669359b3d557')
 const site=composeInitialPreview('Build a photography website named "River Light"',true)!.site
 assert(!documentFor(site,[]).includes('os-local-motion-decoration'))
 assert(documentFor(site,[],{localMotionPreview:true}).includes('os-local-motion-decoration'))
 assert(!documentFor(site,[],{localMotionPreview:true,exportMultiPage:true}).includes('os-local-motion-decoration'))
 assert.equal(sha(ORIGINAL_PEEL_SOURCE),'863a95a02b902f6590c29c2a5304de202d7bceba46d3b19f536b4064cbfe353d');assert(documentFor(site,[],{localPeelPreview:true}).includes('os-local-peel-card'));assert(!documentFor(site,[],{localPeelPreview:true,exportMultiPage:true}).includes('os-local-peel-card'))
})

import {planLocalCapabilityBrief} from '../src/localCapabilityPlan'
import {selectProjectPlan} from '../kits/axiom-site-dojo-scoped-companion-v1/project-capability-plan.mjs'
import {MOTION} from '../kits/axiom-site-dojo-scoped-companion-v1/capability-catalog.mjs'
test('typed original graph composer selects only explicit supported constraints and abstains when ambiguous',()=>{
 const graph=constructProjectGraph(owner,site,1,sha('draft'))
 const bound=planLocalCapabilityBrief('Build a website with scroll animation and a peel-off effect')
 assert.deepEqual(bound.requested,[MOTION,PEEL]);assert.deepEqual(selectProjectPlan(graph,bound).nodes.map(x=>x.capability),[MOTION,PEEL])
 assert.deepEqual(planLocalCapabilityBrief('Build a website named "Scroll animation" without peel-off').requested,[])
 assert.equal(selectProjectPlan(graph,planLocalCapabilityBrief('Build a website with scroll animation and maybe peel-off')).status,'needs-owner-input')
 assert.equal(selectProjectPlan(graph,planLocalCapabilityBrief('Build a website with scroll animation and 3D')).status,'needs-owner-input')
 assert.equal(selectProjectPlan(graph,{requested:['shell'],excluded:[],uncertain:[],blocked:[]}).status,'blocked')
})
