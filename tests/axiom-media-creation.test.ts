import assert from 'node:assert/strict'
import {test} from 'node:test'
import {MATRIX_SEED} from '../src/matrixGraphSeed'
import {buildMatrixGraph,isMatrixPlan,matrixPlanLabel} from '../src/matrixGraph'
import {EMPTY_MATRIX_DRAFT,validateMatrixDraft,parseMatrixGraphCommand,applyMatrixCommand} from '../src/matrixGraphDraft'
import {canonicalMatrixContract} from '../src/graphs/canonicalContracts'
import type {DepNode} from '../src/dependencyMap'

test('Axiom exposes separate deep image, video and audio instruction graphs with truthful planned state',()=>{
 assert(validateMatrixDraft(EMPTY_MATRIX_DRAFT))
 const root=buildMatrixGraph({rendered:[],modules:null,agents:[],tasks:null,conversation:null,candidates:[]})
 const axiom=root.children.find(n=>n.id==='design-1')!.children.find(n=>n.id==='design-2')!
 const expectations=[['Image Creation (Axiom)',402,36,20],['Video Creation (Axiom)',1227,63,29],['Audio Creation (Axiom)',281,33,20]] as const
 for(const [label,count,leaves,depth] of expectations){
  const branch=axiom.children.find(n=>n.label===label)!
  assert(branch,label)
  let seen=0,ends=0
  function walk(node:DepNode,d:number){
   seen++
   assert(isMatrixPlan(node),node.id)
   assert.equal(matrixPlanLabel(node),'Planned')
   const contract=canonicalMatrixContract(node.id)
   assert(contract?.purpose&&contract.inputs.length&&contract.outputs.length&&contract.checks.length,node.id)
   assert.deepEqual(node.matrixContract,contract)
   if(!node.children.length){ends++;assert.equal(d,depth,node.id)}
   for(const child of node.children)walk(child,d+1)
  }
  walk(branch,0);assert.equal(seen,count);assert.equal(ends,leaves)
 }
 assert.equal(new Set(MATRIX_SEED.map(row=>row[0])).size,MATRIX_SEED.length)
})
test('video reaches actual Matrix limit and refuses a depth-33 addition',()=>{
 const root=buildMatrixGraph({rendered:[],modules:null,agents:[],tasks:null,conversation:null,candidates:[]})
 const video=root.children[0].children.find(n=>n.id==='design-2')!.children.find(n=>n.label==='Video Creation (Axiom)')!
 let leaf=video,depth=3
 while(leaf.children.length){leaf=leaf.children[0];depth++}
 assert.equal(depth,32)
 const command=parseMatrixGraphCommand('Create graph: '+JSON.stringify({parent:leaf.id,graph:{name:'Too deep'}}))
 assert(command&&command.kind!=='invalid')
 assert.throws(()=>applyMatrixCommand(EMPTY_MATRIX_DRAFT,command,()=> 'matrix-draft-00000000-0000-0000-0000-000000000001'))
})
