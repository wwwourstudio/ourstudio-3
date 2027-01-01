import {test} from 'node:test'
import assert from 'node:assert/strict'
import {EMPTY_MATRIX_DRAFT,validateMatrixDraft} from '../src/matrixGraphDraft'
import {buildMatrixGraph,matrixPlanLabel} from '../src/matrixGraph'
import type {DepNode} from '../src/dependencyMap'
import {canonicalMatrixContract} from '../src/graphs/canonicalContracts'
import {MATRIX_SEED} from '../src/matrixGraphSeed'

test('home and native runtime planned instruction graphs retain exact depth, placement and contracts',()=>{
 assert(validateMatrixDraft(EMPTY_MATRIX_DRAFT))
 const root=buildMatrixGraph({rendered:[],modules:null,agents:[],tasks:null,conversation:null,candidates:[]})
 const rows=new Map(MATRIX_SEED.map(r=>[r[0],r]))
 function find(n:DepNode,id:string):DepNode|undefined{return n.id===id?n:n.children.map(c=>find(c,id)).find(Boolean)}
 const expectations=[
  ['design-3','matrix-v5-home-v1',377,184,7,8],
  ['design-648','matrix-native-compute-v1-root',465,54,20,28],
  ['matrix-v5-10000','matrix-v5-code-bridge-v1',270,130,8,9],
 ] as const
 for(const [parent,id,count,leaves,min,max] of expectations){
  assert(rows.get(parent)?.[3].includes(id))
  let seen=0,ends=0,low=Infinity,high=0
  function walk(n:DepNode,d:number){
   seen++;assert.equal(matrixPlanLabel(n),'Planned')
   const c=canonicalMatrixContract(n.id);assert(c?.purpose&&c.inputs.length&&c.outputs.length&&c.checks.length,n.id)
   assert.deepEqual(n.matrixContract,c)
   if(!n.children.length){ends++;low=Math.min(low,d);high=Math.max(high,d)}
   n.children.forEach(child=>walk(child,d+1))
  }
  walk(find(root,id)!,0)
  assert.deepEqual([seen,ends,low,high],[count,leaves,min,max])
 }
})
