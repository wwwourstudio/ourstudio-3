import {test} from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {inspectTutorial,runTutorial,makeTutorialReceipt,TUTORIAL_GRAPH,TUTORIAL_OWNER,TUTORIAL_SITE} from '../kits/axiom-site-dojo-scoped-companion-v1/tutorial-runner.mjs'
import {verifyTutorialReceipt} from '../src/localTutorialReceipt'
const canonical=(x:unknown)=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
const hash=(x:unknown)=>createHash('sha256').update(canonical(x)).digest('hex')
test('browser verifier checks real fixed graph result and rejects altered stage evidence even if outer receipt rehashed',async()=>{
 const dir=resolve('kits/axiom-site-dojo-scoped-companion-v1/tutorial-fixture'),scope=inspectTutorial(dir)
 assert(scope)
 const generated=runTutorial(dir,scope);assert(generated.ok)
 const row={dojo_id:'1'.repeat(64),site_id:TUTORIAL_SITE,owner_id:TUTORIAL_OWNER},q={sourceRevision:TUTORIAL_GRAPH,requestId:'tutorial-'+TUTORIAL_GRAPH.slice(0,56)}
 const result=generated.result,receipt=makeTutorialReceipt(row,q,'2'.repeat(64),'3'.repeat(64),'tutorial_fixture_verified',result,scope)
 const boundRevision={projectId:'fixture-project',version:0,siteDigest:'4'.repeat(64)}
 const raw={boundRevision,scope:'owner-local-operator-only',fixture:'owned-learning-procedure-v1',receipt,result,replayed:false,productionAuthorized:false}
 const verified=await verifyTutorialReceipt(raw,boundRevision);assert.equal(verified.stages.length,26);assert.equal(verified.receiptHash,receipt.receiptHash)
 const bad=structuredClone(raw);bad.result.jobs[0].stages.verify.evidence.behavior[0]=100
 const {receiptHash,...body}=bad.receipt;body.resultHash=hash(bad.result);bad.receipt={...body,receiptHash:hash(body)}
 await assert.rejects(()=>verifyTutorialReceipt(bad,boundRevision))
 await assert.rejects(()=>verifyTutorialReceipt({...raw,productionAuthorized:true},boundRevision))
 await assert.rejects(()=>verifyTutorialReceipt(raw,{...boundRevision,version:1}))
 await assert.rejects(()=>verifyTutorialReceipt({...raw,receipt:{...raw.receipt,principalId:'foreign'}},boundRevision))
})
