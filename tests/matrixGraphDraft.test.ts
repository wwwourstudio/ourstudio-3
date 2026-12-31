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

