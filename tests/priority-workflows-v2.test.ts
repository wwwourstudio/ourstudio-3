import {test} from 'node:test'
import assert from 'node:assert/strict'
import {MATRIX_SEED} from '../src/matrixGraphSeed'
import {PRIORITY_WORKFLOW_ROOTS,priorityWorkflowRows} from '../src/graphs/priority-workflows-v2'
import {mainPromotionRecoveryContracts} from '../src/graphs/main-promotion-recovery-v1'
import {canonicalMatrixContract} from '../src/graphs/canonicalContracts'
import {EMPTY_MATRIX_DRAFT,validateMatrixDraft} from '../src/matrixGraphDraft'
import {admitGraphExecutionClosure} from '../src/graphExecutionAdmission'

test('priority Axiom workflows are actual additive nested protected graph records with atomic planned contracts',()=>{
  assert(validateMatrixDraft(EMPTY_MATRIX_DRAFT),'all old and new graph edges must be acyclic and valid')
  const all=new Map(MATRIX_SEED.map(row=>[row[0],row]))
  assert.equal(all.size,MATRIX_SEED.length)
  const root=all.get('matrix-v5-10000')!
  // The release-recovery priority root is deliberately extended by a separate canonical module.
  const priorityIds=[...priorityWorkflowRows,...mainPromotionRecoveryContracts].map(r=>r[0])
  const ids=new Set(priorityIds)
  assert.equal(ids.size,priorityIds.length)
  const visited=new Set<string>()
  for(const id of PRIORITY_WORKFLOW_ROOTS){
    assert(root[3].includes(id),'root must be visible under existing Axiom planner')
    let leaves=0,min=Infinity,max=0;const within=new Set<string>()
    function walk(node:string,depth:number){
      assert(ids.has(node),'new child must resolve as exact canonical record')
      assert(!within.has(node)&&!visited.has(node),'duplicate canonical child identity')
      within.add(node);visited.add(node)
      const row=all.get(node)!
      assert.equal(row[2],'protected')
      const contract=canonicalMatrixContract(node)
      assert(contract?.purpose&&contract.inputs.length&&contract.outputs.length&&contract.checks.length,node)
      assert(row[5].every(dep=>all.has(dep)),node+' unresolved prerequisite')
      if(!row[3].length){leaves++;min=Math.min(min,depth);max=Math.max(max,depth)}
      row[3].forEach(child=>walk(child,depth+1))
    }
    walk(id,0)
    assert(leaves>0&&min>=7&&max<=26,JSON.stringify({id,leaves,min,max}))
    const admission=admitGraphExecutionClosure(EMPTY_MATRIX_DRAFT,id,new Map())
    assert.equal(admission.admitted,false,'planned workflow cannot impersonate a qualified executable operation')
    assert(admission.issues.some(issue=>issue.reason==='unbound-leaf'))
  }
  assert.equal(visited.size,priorityIds.length,'every original and recovery graph record is reachable exactly once')
})
