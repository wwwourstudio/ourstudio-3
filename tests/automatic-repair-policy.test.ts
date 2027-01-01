import assert from 'node:assert/strict'
import {test} from 'node:test'
import {AUTOMATIC_REPAIR_ROOT,automaticRepairRows,automaticRepairContract} from '../src/graphs/automatic-repair-v1'
import {MATRIX_SEED} from '../src/matrixGraphSeed'
import {EMPTY_MATRIX_DRAFT,validateMatrixDraft} from '../src/matrixGraphDraft'
import {graphOperationFor} from '../src/graphOperationCatalog'
import {admitGraphExecutionClosure} from '../src/graphExecutionAdmission'
import {quietAutomaticRepair,isQuietAutomaticRepairMessage,automaticRepairMessage} from '../src/automaticRepairPresentation'
import type {NeoDagExecution} from '../src/neoDagPresentation'

test('automatic repair extends existing Neo repair branch without converting the qualified repair leaf into a compound target',()=>{
 const by=new Map(MATRIX_SEED.map(r=>[r[0],r]))
 assert.deepEqual(by.get('design-353')?.[3],['design-354','design-355','design-356','design-357','design-358','design-359','design-360',AUTOMATIC_REPAIR_ROOT])
 assert.deepEqual(by.get('design-358')?.[3],[]);assert(graphOperationFor('design-358'))
 assert.equal(automaticRepairRows.length,109);assert(validateMatrixDraft(EMPTY_MATRIX_DRAFT));let count=0,terminals=0
 function walk(id:string,depth:number){const row=by.get(id)!;count++;const c=automaticRepairContract(id);assert(c?.purpose&&c.inputs.length&&c.outputs.length&&c.checks.length);assert(row[5].every(ref=>by.has(ref)))
  if(!row[3].length){terminals++;assert.equal(depth,7);assert.equal(graphOperationFor(id),undefined);assert.equal(c.inputs.length,1);assert.equal(c.outputs.length,1);assert.equal(c.checks.length,1)}
  for(const child of row[3])walk(child,depth+1)
 }
 walk(AUTOMATIC_REPAIR_ROOT,0);assert.equal(count,109);assert.equal(terminals,36)
 const a=admitGraphExecutionClosure(EMPTY_MATRIX_DRAFT,AUTOMATIC_REPAIR_ROOT,new Map());assert(!a.admitted)
 assert.equal(a.issues.filter(i=>i.id.startsWith(AUTOMATIC_REPAIR_ROOT)&&i.reason==='unbound-leaf').length,36)
})
const observed:NeoDagExecution={scope:{projectId:'fixture-project',baseVersion:1,ownerScope:'fixture-owner',pageId:'fixture-page',siteDigest:'fixture-site',dojoInstanceId:'fixture-dojo',siteNeoInstanceId:'fixture-neo'},planDigest:'fixture-plan',mode:'repair',complete:true,requirementsComplete:true,escalations:[],fixedNodeIds:['leaf-a'],nodes:[{nodeId:'leaf-a',status:'verified'},{nodeId:'root',status:'reused'}],workerStarts:1,peakObservedWorkers:1,reused:1,beforeDigest:'fixture-before',afterDigest:'fixture-after',resultVersion:2,receiptRetention:'digests-only'},marker={requestedNodeIds:['leaf-a']}
test('routine automatic success is collapsed; failures, incomplete selected leaves and explicit manual actions remain visible',()=>{
 assert(quietAutomaticRepair(observed,marker));assert(isQuietAutomaticRepairMessage({prompt:'',reply:'Verified repair',automaticRepair:marker,neoDagExecution:observed}))
 assert(!isQuietAutomaticRepairMessage({prompt:'Fix',reply:'Manual repair',neoDagExecution:observed}))
 assert(!isQuietAutomaticRepairMessage({prompt:'',reply:'Manual stress',neoDagExecution:observed}))
 assert(!quietAutomaticRepair({...observed,complete:false},marker))
 assert(!quietAutomaticRepair({...observed,requirementsComplete:false},marker))
 assert(!quietAutomaticRepair({...observed,nodes:[{nodeId:'leaf-a',status:'failed'}]},marker))
 assert(!quietAutomaticRepair(observed,{requestedNodeIds:['leaf-a','leaf-b']}))
 assert(!quietAutomaticRepair(observed,{requestedNodeIds:[]}))
 const failed={...observed,fixedNodeIds:[],complete:false}
 assert.match(automaticRepairMessage(failed,marker,'No checks passed'),/needs attention.*1 unresolved dependency/)
 assert.equal(automaticRepairMessage(observed,marker,'Exact retained receipt detail'),'Exact retained receipt detail')
})
