import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {canonicalJson,sha256} from '../src/releaseProtocol'
import {parseMatrixGraphManifest} from '../src/matrixGraphDraft'
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {graphBlueprintDescriptors,loadGraphBlueprint,parseBlueprintRequest} from '../src/graphBlueprintRegistry'
import {proposeBlueprintGraph,listProtectedGraphBlueprints} from '../src/blueprintGraphReview'
import {EMPTY_MATRIX_DRAFT,applyMatrixCommand,validateMatrixDraft} from '../src/matrixGraphDraft'
import {admittedNaturalReview} from '../src/naturalGraphPlanner'
test('selected blueprints have pinned exact counts/depth/digests and are valid protected planned graphs',async()=>{
 const foundingIds=new Set(['project-audit-v1','original-creative-research-v1','brand-art-direction-v1','advanced-motion-graphics-v1','rendered-experience-quality-v1','code-architecture-modularity-v1','git','firebase','dns','identity','api','backup','migration','monitor','incident','quality','publish','ab','agents','evidence','learning'].map((x,i)=>i<6?x:'operations-'+x+'-v1'))
 const descriptors=graphBlueprintDescriptors('protected').filter(d=>foundingIds.has(d.id))
 assert.deepEqual(descriptors.slice(0,6).map(d=>[d.records,d.depth]),[[192,7],[32,7],[43,7],[48,9],[37,7],[49,7]])
 assert.equal(descriptors.reduce((n,d)=>n+d.records,0),819)
 assert.equal(new Set(descriptors.map(d=>d.digest)).size,21)
 assert(graphBlueprintDescriptors('site-scoped').every(d=>!foundingIds.has(d.id)))
 assert.deepEqual(parseBlueprintRequest('Show graph blueprints'),{kind:'blueprint-list'});assert.deepEqual(parseBlueprintRequest('Show graph blueprints operations-v1 page 2'),{kind:'blueprint-list',filter:'operations-v1',page:2});assert.match(listProtectedGraphBlueprints(),/operations-v1 · 15 blueprints, 418 records/);assert.match(listProtectedGraphBlueprints('operations-v1',2),/Page 2 of 2/);assert(!listProtectedGraphBlueprints('operations-v1',2).includes('operations-git-v1'))
 assert.deepEqual(parseBlueprintRequest('Show graph blueprint project-audit-v1'),{kind:'blueprint-show',query:'project-audit-v1'})
 assert.equal(parseBlueprintRequest('Create this blueprint'),null)
 for(const d of descriptors){
  const loaded=await loadGraphBlueprint(d.id,EMPTY_MATRIX_DRAFT,'protected',()=>true)
  assert.deepEqual(loaded.descriptor,d);assert(loaded.command.kind==='create');assert.equal(loaded.command.parent,d.parent)
  const proposal=applyMatrixCommand(EMPTY_MATRIX_DRAFT,loaded.command);assert.equal(proposal.created,d.records);assert(validateMatrixDraft(proposal.draft))
 }
 assert.equal(EMPTY_MATRIX_DRAFT.records.length,0)
 await assert.rejects(()=>loadGraphBlueprint('project-audit-v1',EMPTY_MATRIX_DRAFT,'site-scoped',()=>true),/authorized blueprint/)
 await assert.rejects(()=>loadGraphBlueprint('project-audit-v1',EMPTY_MATRIX_DRAFT,'protected',()=>false),/authority/)
})
test('blueprint inspection has no writes and explicit owner/revision digest approval; duplicate root fails closed',async()=>{
 const selected=await proposeBlueprintGraph('fixture-owner',EMPTY_MATRIX_DRAFT,'project-audit-v1',()=>true)
 assert(selected.review);assert.equal(selected.review.card.blueprint?.records,192);assert.equal(selected.review.card.blueprint?.depth,7);assert.equal(selected.review.card.parent.id,'matrix-v4-1');assert(!('owner' in selected.review.card))
 assert.equal(EMPTY_MATRIX_DRAFT.revision,0)
 const command=await admittedNaturalReview(selected.review,'fixture-owner',EMPTY_MATRIX_DRAFT,selected.review.digest)
 const applied=applyMatrixCommand(EMPTY_MATRIX_DRAFT,command);assert.equal(applied.draft.records.length,192)
 const duplicate=await proposeBlueprintGraph('fixture-owner',applied.draft,'project-audit-v1',()=>true)
 assert(!duplicate.review);assert.match(duplicate.message,/cannot be instantiated/)
 await assert.rejects(()=>admittedNaturalReview(selected.review!,'other-owner',EMPTY_MATRIX_DRAFT,selected.review!.digest),/stale/)
 await assert.rejects(()=>admittedNaturalReview(selected.review!,'fixture-owner',applied.draft,selected.review!.digest),/stale/)
})

test('ordered legacy family remains optional; when present, dry-run each protected batch cumulatively and deny site payloads',async t=>{
 const protectedRows=graphBlueprintDescriptors('protected').filter(d=>d.family==='legacy-v1').sort((a,b)=>(a.batch??0)-(b.batch??0))
 const siteRows=graphBlueprintDescriptors('site-scoped').filter(d=>d.family==='legacy-v1')
 if(!protectedRows.length&&!siteRows.length){t.skip('Legacy catalog source artifacts not yet admitted');return}
 assert.equal(protectedRows.length,24);assert.equal(protectedRows.reduce((n,d)=>n+d.records,0),3921)
 assert.equal(siteRows.length,4);assert.equal(siteRows.reduce((n,d)=>n+d.records,0),553)
 assert.deepEqual([...protectedRows,...siteRows].map(d=>d.batch).sort((a,b)=>a!-b!),Array.from({length:28},(_,i)=>i+1))
 await assert.rejects(()=>loadGraphBlueprint(protectedRows.find(d=>d.batch===4)!.id,EMPTY_MATRIX_DRAFT,'protected',()=>true),/catalog order/)
 let cumulative=structuredClone(EMPTY_MATRIX_DRAFT)
 for(const row of protectedRows){const loaded=await loadGraphBlueprint(row.id,cumulative,'protected',()=>true);const next=applyMatrixCommand(cumulative,loaded.command);assert.equal(next.created,row.records);cumulative=next.draft}
 assert.equal(cumulative.records.length,3921);assert(validateMatrixDraft(cumulative));assert.equal(EMPTY_MATRIX_DRAFT.records.length,0)
 for(const row of siteRows)await assert.rejects(()=>loadGraphBlueprint(row.id,EMPTY_MATRIX_DRAFT,'site-scoped',()=>true),/adapter/)
})

test('full reviewed catalog artifacts match 106 descriptors and 8393 planned records; no mass instantiation',async t=>{
 const inventoryPath='src/graphs/catalog-blueprint-verification.json'
 if(!existsSync(inventoryPath)){t.skip('Bulk catalog artifacts not yet admitted');return}
 const inventory=JSON.parse(readFileSync(inventoryPath,'utf8')) as {total:number;entries:{id:string;scope:string;records:number;depth:number;digest:string;path:string;roots:{length:number};runtimeAdapter:string;family:string}[]}
 const protectedRows=graphBlueprintDescriptors('protected'),siteRows=graphBlueprintDescriptors('site-scoped'),all=[...protectedRows,...siteRows]
 assert.equal(inventory.total,7574);assert.equal(inventory.entries.length,85)
 assert.equal(all.length,106);assert.equal(all.reduce((n,d)=>n+d.records,0),8393)
 assert.equal(protectedRows.length,76);assert.equal(protectedRows.reduce((n,d)=>n+d.records,0),6081)
 assert.equal(siteRows.length,30);assert.equal(siteRows.reduce((n,d)=>n+d.records,0),2312)
 const seen=new Set<string>()
 function measure(n:any,d=1):{records:number;depth:number}{const children=(n.children??[]).map((c:any)=>measure(c,d+1));return {records:1+children.reduce((sum:number,x:{records:number})=>sum+x.records,0),depth:Math.max(d,...children.map((x:{depth:number})=>x.depth))}}
 for(const e of inventory.entries){
  assert(!seen.has(e.id));seen.add(e.id)
  const desc=all.find(d=>d.id===e.id);assert(desc)
  assert.equal(desc.digest,e.digest);assert.equal(desc.records,e.records);assert.equal(desc.depth,e.depth);assert.equal(desc.scope,e.scope)
  const bytes=readFileSync(join('src/graphs',e.path)),data=JSON.parse(bytes.toString('utf8')),parsed=parseMatrixGraphManifest(new Uint8Array(bytes).buffer)
  assert.equal(await sha256(canonicalJson(data)),desc.digest);assert.equal(parsed.graphs.length,desc.rootCount??1);assert.equal(parsed.graphs[0].parent,desc.parent)
  const m=parsed.graphs.map(g=>measure(g.spec));assert.equal(m.reduce((n,x)=>n+x.records,0),desc.records);assert.equal(Math.max(...m.map(x=>x.depth)),desc.depth)
  if(desc.rootCount!>1)assert.equal(await sha256(canonicalJson(parsed.graphs.map(g=>[g.parent,g.spec.name]))),desc.rootsDigest)
  if(e.scope==='site-scoped'){assert.equal(e.runtimeAdapter,'descriptor-only-unmounted');await assert.rejects(()=>loadGraphBlueprint(e.id,EMPTY_MATRIX_DRAFT,'site-scoped',()=>true),/adapter/)}
 }
 assert.equal(EMPTY_MATRIX_DRAFT.records.length,0)
})
test('site generation and feature extensions validate as their own ordered protected subset, not a full-catalog draft',async t=>{
 const generation=graphBlueprintDescriptors('protected').filter(d=>d.family==='site-generation-v1').sort((a,b)=>(a.batch??0)-(b.batch??0))
 const delta=graphBlueprintDescriptors('protected').filter(d=>d.family==='site-feature-extension-v1').sort((a,b)=>(a.batch??0)-(b.batch??0))
 if(!generation.length&&!delta.length){t.skip('Site catalog not yet admitted');return}
 assert.equal(generation.length,24);assert.equal(delta.length,6)
 let draft=structuredClone(EMPTY_MATRIX_DRAFT)
 for(const row of [...generation,...delta]){const loaded=await loadGraphBlueprint(row.id,draft,'protected',()=>true);const next=applyMatrixCommand(draft,loaded.command);assert.equal(next.created,row.records);draft=next.draft}
 assert.equal(draft.records.length,[...generation,...delta].reduce((n,d)=>n+d.records,0));assert(validateMatrixDraft(draft))
 const management=graphBlueprintDescriptors('protected').find(d=>d.family==='catalog-lifecycle-v1');assert(management);const cmd=await loadGraphBlueprint(management.id,EMPTY_MATRIX_DRAFT,'protected',()=>true);assert.equal(applyMatrixCommand(EMPTY_MATRIX_DRAFT,cmd.command).created,74);assert.equal(EMPTY_MATRIX_DRAFT.records.length,0)
})
