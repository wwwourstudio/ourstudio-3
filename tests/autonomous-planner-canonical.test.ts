import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {MATRIX_SEED} from '../src/matrixGraphSeed'
import {extensionRows,extensionParentAppend} from '../src/graphs/canonical-extensions'
import {AUTONOMOUS_PLANNER_ROOT,autonomousPlannerRows,canonicalMatrixContract} from '../src/graphs/autonomous-planner-v1'
import {EMPTY_MATRIX_DRAFT,applyMatrixCommand,matrixScope,parseMatrixGraphCommand,validateMatrixDraft,resolveMatrixNode} from '../src/matrixGraphDraft'
import {buildMatrixGraph,matrixPlanLabel} from '../src/matrixGraph'
import type {DepNode} from '../src/dependencyMap'
const digest=(x:unknown)=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const attachment={rendered:[],modules:null,agents:[],tasks:null,conversation:null,candidates:[]}
const find=(node:DepNode,id:string):DepNode|undefined=>node.id===id?node:node.children.map(c=>find(c,id)).find(Boolean)
test('old ordered seed is exact; only one existing parent edge and 105 new stable planned records',()=>{
 assert.equal(MATRIX_SEED.length,2673+extensionRows.length)
 const old=MATRIX_SEED.slice(0,2568).map(row=>{const additions=[...(extensionParentAppend[row[0]]??[]),...(row[0]==='matrix-v5-189'?[AUTONOMOUS_PLANNER_ROOT]:[])];return additions.length?[...row.slice(0,3),row[3].filter(id=>!additions.includes(id)),...row.slice(4)]:row})
 assert.equal(digest(old),'2bf82832a86bdad12a09e991aa978012a2949ab300d8b958ef110cc68addee84')
 assert.deepEqual(MATRIX_SEED.slice(2568,2673).map(row=>row[0]===AUTONOMOUS_PLANNER_ROOT?[...row.slice(0,3),row[3].filter(id=>!(extensionParentAppend[row[0]]??[]).includes(id)),...row.slice(4)]:row),autonomousPlannerRows)
 const parent=MATRIX_SEED.find(r=>r[0]==='matrix-v5-189')!
 assert.equal(parent[3].at(-1),AUTONOMOUS_PLANNER_ROOT)
 const tree=buildMatrixGraph(attachment),root=find(tree,AUTONOMOUS_PLANNER_ROOT)!
 assert.equal(root.label,'Autonomous natural-language graph authoring (Axiom)')
 let count=0,terminals=0
 const walk=(n:DepNode,d:number):unknown=>{
  count++;assert(n.matrixContract);assert.equal(matrixPlanLabel(n),'Planned');assert.equal(matrixScope(n.id,EMPTY_MATRIX_DRAFT),'protected')
  if(!n.children.length){terminals++;assert.equal(d,7)}
  for(const dep of n.requirementIds??[])assert.equal(matrixScope(dep,EMPTY_MATRIX_DRAFT),'protected')
  const c=n.matrixContract!
  return [n.id===AUTONOMOUS_PLANNER_ROOT?n.label.replace(/ \(Axiom\)$/,''):n.label,c.purpose,c.inputs,c.outputs,c.checks,n.requirementIds??[],n.children.filter(child=>!(extensionParentAppend[n.id]??[]).includes(child.id)).map(child=>walk(child,d+1))]
 }
 assert.equal(digest(walk(root,1)),'df657572a631e1a2d831648f3876a93ce60ceb4fa7f865e5da93dcff655d6ea2')
 assert.equal(count,105);assert.equal(terminals,39);assert(validateMatrixDraft(EMPTY_MATRIX_DRAFT))
})
test('canonical contracts project as private copies; partial owner overrides preserve the remaining fields',()=>{
 const defaultContract=canonicalMatrixContract(AUTONOMOUS_PLANNER_ROOT)!
 const first=find(buildMatrixGraph(attachment),AUTONOMOUS_PLANNER_ROOT)!
 first.matrixContract!.inputs.push('private local mutation')
 assert.deepEqual(find(buildMatrixGraph(attachment),AUTONOMOUS_PLANNER_ROOT)!.matrixContract,defaultContract)
 const old=applyMatrixCommand(EMPTY_MATRIX_DRAFT,parseMatrixGraphCommand('Add branch Other owner draft under matrix-v5-189')!).draft
 assert(validateMatrixDraft(old))
 const patch=applyMatrixCommand(old,parseMatrixGraphCommand('Edit node: '+JSON.stringify({target:AUTONOMOUS_PLANNER_ROOT,patch:{label:'Reviewed autonomous planner'}}))!).draft
 assert.equal(patch.records.length,1);assert.deepEqual(find(buildMatrixGraph(attachment,patch),AUTONOMOUS_PLANNER_ROOT)!.matrixContract,defaultContract)
 assert.equal(find(buildMatrixGraph(attachment,patch),AUTONOMOUS_PLANNER_ROOT)!.label,'Reviewed autonomous planner')
 assert.throws(()=>applyMatrixCommand(EMPTY_MATRIX_DRAFT,parseMatrixGraphCommand('Add branch Autonomous natural-language graph authoring (Axiom) under matrix-v5-189')!))
 assert.throws(()=>applyMatrixCommand(EMPTY_MATRIX_DRAFT,parseMatrixGraphCommand('Create graph: '+JSON.stringify({parent:'design-v2-10266',graph:{name:'Cross scope',requires:[AUTONOMOUS_PLANNER_ROOT]}}))!))
})

test('existing private planner with original label survives canonical addition unchanged, both exact IDs resolve',()=>{
 const id='matrix-draft-12345678-1234-4000-8000-123456789abc'
 const child='matrix-draft-12345678-1234-4000-8000-123456789abd'
 const legacy={schema:'ourstudio.matrix-draft.v1' as const,revision:9,overrides:[],records:[
  {id,parent:'matrix-v5-189',label:'Autonomous natural-language graph authoring',purpose:'Private owner plan',inputs:['Private input'],outputs:['Private output'],checks:['Private check'],requires:[]},
  {id:child,parent:id,label:'Private custom leaf',purpose:'Retain owner-specific content',inputs:[],outputs:[],checks:[],requires:[]},
 ]}
 const before=structuredClone(legacy);assert(validateMatrixDraft(legacy))
 const projected=buildMatrixGraph(attachment,legacy);assert.deepEqual(legacy,before)
 assert.equal(find(projected,id)!.matrixContract!.purpose,'Private owner plan')
 assert.equal(find(projected,id)!.children[0].id,child)
 assert.equal(find(projected,AUTONOMOUS_PLANNER_ROOT)!.label,'Autonomous natural-language graph authoring (Axiom)')
 assert.equal(resolveMatrixNode(legacy,'Autonomous natural-language graph authoring'),id)
 assert.equal(resolveMatrixNode(legacy,'Autonomous natural-language graph authoring (Axiom)'),AUTONOMOUS_PLANNER_ROOT)
 assert.equal(resolveMatrixNode(legacy,id),id);assert.equal(resolveMatrixNode(legacy,AUTONOMOUS_PLANNER_ROOT),AUTONOMOUS_PLANNER_ROOT)
})
