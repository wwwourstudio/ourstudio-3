import {test} from 'node:test'
import assert from 'node:assert/strict'
import {EMPTY_MATRIX_DRAFT,parseMatrixGraphCommand,validateMatrixDraft,applyMatrixCommand,inspectMatrixDraftGraph,resolveMatrixNode,matrixDraftRows} from '../src/matrixGraphDraft'
import {buildMatrixGraph} from '../src/matrixGraph'
let index=0;const ids=()=> 'matrix-draft-00000000-0000-0000-0000-'+String(++index).padStart(12,'0')
const apply=(draft:typeof EMPTY_MATRIX_DRAFT,prompt:string)=>{const c=parseMatrixGraphCommand(prompt);assert(c&&c.kind!=='invalid');return applyMatrixCommand(draft,c,ids)}
test('Dojo proposes nested planned records; graph views share the owner draft records',()=>{
 assert(validateMatrixDraft(EMPTY_MATRIX_DRAFT))
 const p=apply(EMPTY_MATRIX_DRAFT,'Create graph: '+JSON.stringify({parent:'Matrix / Super Admin / Axiom / Matrix / Graph routing',graph:{name:'Revision conflict recovery',purpose:'Handle a concurrent draft revision',children:[{name:'Compare expected revision',inputs:['expected'],outputs:['match'],checks:['Reject stale writes']},{name:'Resolve duplicate request',children:[{name:'Check request identifier'}]}]}}))
 assert.equal(p.created,4);assert.equal(p.draft.revision,1);assert(validateMatrixDraft(p.draft));assert.equal(resolveMatrixNode(p.draft,'Revision conflict recovery'),p.id)
 const g=buildMatrixGraph({rendered:[],modules:null,agents:[],tasks:null,conversation:null,candidates:[]},p.draft);const flat=(n:typeof g):typeof g[]=>[n,...n.children.flatMap(flat)];const record=flat(g).find(n=>n.id===p.id)!;assert(record);assert.equal(record.children.length,2);assert.equal(record.matrixContract?.purpose,'Handle a concurrent draft revision')
 const edited=apply(p.draft,'Edit node: '+JSON.stringify({target:p.id,patch:{label:'Concurrent revision recovery',purpose:'Reconcile a conflicting write'}}));assert.equal(edited.draft.revision,2);assert.equal(resolveMatrixNode(edited.draft,'Concurrent revision recovery'),p.id)
 const check=inspectMatrixDraftGraph(edited.draft,p.id);assert.equal(check.branches,2);assert.equal(check.leaves,2)
})
test('Invalid duplicate, cross-scope, cycles and root mutations are rejected',()=>{
 assert.throws(()=>apply(EMPTY_MATRIX_DRAFT,'Add branch Matrix under Axiom'))
 assert.throws(()=>apply(EMPTY_MATRIX_DRAFT,'Add branch Third under site-root'))
 assert.throws(()=>apply(EMPTY_MATRIX_DRAFT,'Create graph: '+JSON.stringify({parent:'design-v2-10266',graph:{name:'Cross scope',requires:['design-179']}})))
 assert.throws(()=>apply(EMPTY_MATRIX_DRAFT,'Create graph: '+JSON.stringify({parent:'design-179',graph:{name:'Cycle',requires:['design-179']}})))
 assert.throws(()=>apply(EMPTY_MATRIX_DRAFT,'Edit node: '+JSON.stringify({target:'design-1',patch:{label:'Other'}})))
 const patched=apply(EMPTY_MATRIX_DRAFT,'Edit node: '+JSON.stringify({target:'matrix-v4-19',patch:{purpose:'Author graph records',inputs:['Owner request'],outputs:['Draft'],checks:['Validate schema']}}));assert.equal(patched.draft.overrides.length,1);assert.equal(patched.draft.records.length,0);assert.equal(matrixDraftRows(patched.draft).length,matrixDraftRows(EMPTY_MATRIX_DRAFT).length)
})


test('bulk graph creation atomically adds branches to all seven exact Tooling parents in one revision',()=>{
 const parents=Array.from({length:7},(_,i)=>'design-'+(164+i)),graphs=parents.map((parent,i)=>({parent,graph:{name:'Scoped execution '+i,purpose:'Use existing authorized tooling contract',inputs:['Pinned owner scope'],outputs:['Read-only verified receipt'],checks:['No new grant'],children:[{name:'Validate existing tool',checks:['No source publication']}]}}));const prompt='Create graphs: '+JSON.stringify({graphs});const c=parseMatrixGraphCommand(prompt);assert(c?.kind==='create-many');const result=applyMatrixCommand(EMPTY_MATRIX_DRAFT,c,ids);assert.equal(result.created,14);assert.equal(result.draft.revision,1);assert.equal(result.rootIds?.length,7);assert.equal(result.id,result.rootIds![0]);assert(validateMatrixDraft(result.draft));assert.deepEqual(result.rootIds?.map(id=>result.draft.records.find(r=>r.id===id)?.parent),parents);assert.equal(EMPTY_MATRIX_DRAFT.records.length,0)
 const invalid=[...graphs.slice(0,6),{...graphs[6],parent:'site-root'}];const original=structuredClone(result.draft);assert.throws(()=>applyMatrixCommand(result.draft,parseMatrixGraphCommand('Create graphs: '+JSON.stringify({graphs:invalid}))!,ids));assert.deepEqual(result.draft,original)
 const alias=[{parent:'design-164',graph:{name:'First'}},{parent:'GitHub connection',graph:{name:'Second'}}];assert.throws(()=>applyMatrixCommand(EMPTY_MATRIX_DRAFT,parseMatrixGraphCommand('Create graphs: '+JSON.stringify({graphs:alias}))!,ids),/distinct exact/)
 const cycle=[...graphs.slice(0,6),{parent:'design-170',graph:{name:'Cycle',requires:['design-170']}}];assert.throws(()=>applyMatrixCommand(EMPTY_MATRIX_DRAFT,parseMatrixGraphCommand('Create graphs: '+JSON.stringify({graphs:cycle}))!,ids));assert.equal(EMPTY_MATRIX_DRAFT.revision,0)
})
test('bulk graph commands share 200-record and 50-request budgets even when direct command bypasses parse',()=>{
 const wide=Array.from({length:199},(_,i)=>({name:'Leaf '+i}));const command={graphs:[{parent:'design-164',graph:{name:'Root',children:wide}}]};const good=parseMatrixGraphCommand('Create graphs: '+JSON.stringify(command));assert.equal(good?.kind,'create-many');assert.equal(applyMatrixCommand(EMPTY_MATRIX_DRAFT,good!,ids).created,200)
 const tooLarge={graphs:[...command.graphs,{parent:'design-165',graph:{name:'Excess',children:[]}}]};assert.equal(parseMatrixGraphCommand('Create graphs: '+JSON.stringify(tooLarge))?.kind,'invalid');assert.throws(()=>applyMatrixCommand(EMPTY_MATRIX_DRAFT,{kind:'create-many',graphs:tooLarge.graphs.map(g=>({parent:g.parent,spec:g.graph}))},ids),/oversized/)
 const tooMany={graphs:Array.from({length:51},(_,i)=>({parent:'design-'+i,graph:{name:'One'}}))};assert.equal(parseMatrixGraphCommand('Create graphs: '+JSON.stringify(tooMany))?.kind,'invalid');assert.throws(()=>applyMatrixCommand(EMPTY_MATRIX_DRAFT,{kind:'create-many',graphs:tooMany.graphs.map(g=>({parent:g.parent,spec:g.graph}))},ids))
})
