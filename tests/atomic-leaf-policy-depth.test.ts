import {test} from 'node:test'
import assert from 'node:assert/strict'
import {atomicLeafPolicyPart1} from '../src/graphs/atomic-leaf-policy-v1-part-1'
import {atomicLeafPolicyPart2} from '../src/graphs/atomic-leaf-policy-v1-part-2'
import {atomicLeafPolicyPart3} from '../src/graphs/atomic-leaf-policy-v1-part-3'
import {atomicLeafPolicyDepthContracts,atomicLeafPolicyDepthParentAppend} from '../src/graphs/atomic-leaf-policy-depth'
import {ATOMIC_LEAF_POLICY_ROOT,atomicLeafPolicyRows,atomicLeafPolicyContract} from '../src/graphs/atomic-leaf-policy-v1'
import {MATRIX_SEED} from '../src/matrixGraphSeed'
import {EMPTY_MATRIX_DRAFT,validateMatrixDraft} from '../src/matrixGraphDraft'
import {admitGraphExecutionClosure} from '../src/graphExecutionAdmission'
import {graphOperationFor} from '../src/graphOperationCatalog'

test('preserve all 57 policy rows and original references; refine every old terminal with distinct atomic checks',()=>{
 const old=[...atomicLeafPolicyPart1,...atomicLeafPolicyPart2,...atomicLeafPolicyPart3],current=new Map(atomicLeafPolicyRows.map(r=>[r[0],r])),all=new Set(MATRIX_SEED.map(r=>r[0]))
 assert.equal(old.length,57);assert.equal(current.size,169);assert.equal(atomicLeafPolicyDepthContracts.length,112)
 assert.deepEqual(atomicLeafPolicyRows.slice(0,old.length).map(r=>r[0]),old.map(r=>r[0]))
 const oldTerminals=old.filter(r=>r[3].length===0);assert.equal(oldTerminals.length,14)
 for(const row of old){
  const exact=current.get(row[0]);assert(exact)
  assert.deepEqual([exact[0],exact[1],exact[2],exact[4],exact[5]],[row[0],row[1],row[2],row[4],row[5]])
  assert.deepEqual(exact[3],row[3].length?row[3]:atomicLeafPolicyDepthParentAppend[row[0]])
  assert.deepEqual(atomicLeafPolicyContract(row[0]),{purpose:row[6],inputs:[...row[7]],outputs:[...row[8]],checks:[...row[9]]})
 }
 assert.deepEqual(Object.keys(atomicLeafPolicyDepthParentAppend),oldTerminals.map(r=>r[0]))
 for(const row of oldTerminals) {
  const branches=current.get(row[0])![3];assert.equal(branches.length,2)
  for(const branch of branches){const ref=current.get(branch)!;assert.equal(ref[3].length,3);assert(ref[3].every(id=>current.get(id)![3].length===0))}
 }
 const leaves=atomicLeafPolicyDepthContracts.filter(r=>!r[3].length);assert.equal(leaves.length,84)
 const operations=new Set<string>()
 for(const r of leaves){assert(r[0].length<=128);assert.equal(r[2],'protected');assert(r[5].every(id=>all.has(id)));assert(r[6].includes('Planned policy check'));assert.equal(r[7].length,1);assert.equal(r[8].length,1);assert.equal(r[9].length,1);assert(!operations.has(r[6]));operations.add(r[6]);assert.equal(graphOperationFor(r[0]),undefined)}
 assert(validateMatrixDraft(EMPTY_MATRIX_DRAFT),'cross-graph prerequisites and containment remain acyclic')
})
test('authored gate remains planned and cannot itself grant executable qualification',()=>{
 const admission=admitGraphExecutionClosure(EMPTY_MATRIX_DRAFT,ATOMIC_LEAF_POLICY_ROOT,new Map())
 assert(!admission.admitted)
 for(const row of atomicLeafPolicyDepthContracts.filter(r=>!r[3].length)){
  assert(admission.requiredIds.includes(row[0]))
  assert(admission.issues.some(i=>i.id===row[0]&&i.reason==='unbound-leaf'))
 }
 assert(!admission.operations.some(op=>atomicLeafPolicyDepthContracts.some(r=>r[0]===op.leaf)))
})
