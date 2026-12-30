import test from 'node:test'
import assert from 'node:assert/strict'
import {composeInitialPreview} from '../src/initialPreviewGraph'
import {copyScope,copyDigest,proposeLocalCopy,type CopyAction} from '../src/localCopyEdit'
import {runCopyGraph,CopyGraphBlocked,COPY_GRAPH_NODES,COPY_GRAPH_RECIPE} from '../src/localCopyGraph'
const get=async(owner='owner-a',project='proj-test-copy')=>{const site=composeInitialPreview('Build a custom app',true)!.site;const scope=await copyScope(site,project,1,owner);return {op:'copy',scope,site,selection:[],prompt:'Set the headline to “Exact user words”'} as CopyAction}
const expected={id:'hero-title',text:'Exact user words'}
test('actual private typed recipe, receipt chain, stop on first failed dependency',async()=>{
 const a=await get();let nativeCalls=0;const dispatch=async(x:CopyAction)=>{nativeCalls++;return proposeLocalCopy(x)}
 const pass=await runCopyGraph(a,expected,'owner-a',dispatch)
 assert.equal(nativeCalls,1);assert.equal(pass.evidence.recipe,COPY_GRAPH_RECIPE);assert.equal(pass.evidence.learnedModel,false);assert.equal(pass.evidence.status,'verified-to-commit');assert.deepEqual(pass.evidence.notes.map(n=>n.node),COPY_GRAPH_NODES.map(n=>n.id));assert.ok(pass.evidence.notes.every(n=>n.state==='verified'&&/^[a-f0-9]{64}$/.test(n.receipt!)))
 assert.ok(!JSON.stringify(pass.evidence).includes('Exact user words'));assert.notEqual(pass.evidence.scopeDigest,(await runCopyGraph(await get('owner-b'),expected,'owner-b',dispatch)).evidence.scopeDigest);assert.notEqual(pass.evidence.scopeDigest,(await runCopyGraph(await get('owner-a','proj-other-site'),expected,'owner-a',dispatch)).evidence.scopeDigest)
 const blocked=async(action:CopyAction,owner:string,worker:typeof dispatch,states:string[])=>assert.rejects(()=>runCopyGraph(action,expected,owner,worker),e=>e instanceof CopyGraphBlocked&&e.evidence.status==='blocked'&&JSON.stringify(e.evidence.notes.map(n=>n.state))===JSON.stringify(states))
 await blocked(a,'owner-b',dispatch,['blocked','waiting','waiting','waiting']);assert.equal(nativeCalls,3)
 await blocked({...a,prompt:'Improve my website'},'owner-a',dispatch,['verified','blocked','waiting','waiting']);assert.equal(nativeCalls,3)
 await blocked(a,'owner-a',async()=>{throw Error('worker unavailable')},['verified','verified','blocked','waiting'])
 await blocked(a,'owner-a',async()=>{const edit={id:'hero-title',text:'Wrong'};return {scope:a.scope,edit,resultDigest:await copyDigest({scope:a.scope,edit})}},['verified','verified','verified','blocked'])
})
