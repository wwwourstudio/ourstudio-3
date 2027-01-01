import test from 'node:test'
import assert from 'node:assert/strict'
import {EMPTY_MATRIX_DRAFT,applyMatrixCommand,parseMatrixGraphCommand} from '../src/matrixGraphDraft'
import {admitGraphExecutionClosure,graphExecutionBlockers} from '../src/graphExecutionAdmission'
const input={goal:{schema:'ourstudio.component-model-goal.v1',name:'ReleaseSummaryCard',heading:'Release summary',rows:[{kind:'count',id:'issues',label:'Issues',field:'count',fallback:'Unknown'}]},importerId:'source-region:src/components/Existing.ts:0'}
const inputs=new Map([['design-26',input]])
const make=(n:number)=>()=>`matrix-draft-11111111-1111-4111-8111-${String(n++).padStart(12,'0')}`
test('only one typed atomic selected operation is admitted; unsupported IDs and missing typed inputs block',()=>{
 const yes=admitGraphExecutionClosure(EMPTY_MATRIX_DRAFT,'design-26',inputs);assert(yes.admitted);assert.deepEqual(yes.requiredIds,['design-26']);assert.equal(yes.operations[0].verifierId,'axiom.exact-component-model-verifier.v1')
 assert.equal(admitGraphExecutionClosure(EMPTY_MATRIX_DRAFT,'design-26',new Map()).issues[0].reason,'invalid-input')
 assert.equal(admitGraphExecutionClosure(EMPTY_MATRIX_DRAFT,'design-27',inputs).issues[0].reason,'unbound-leaf')
 assert.equal(admitGraphExecutionClosure(EMPTY_MATRIX_DRAFT,'unknown-id',inputs).issues[0].reason,'missing-node')
})
test('branch-as-worker and required planned prerequisites block executable qualification, structural save remains allowed',()=>{
 const child=applyMatrixCommand(EMPTY_MATRIX_DRAFT,parseMatrixGraphCommand('Add leaf Planned suboperation under design-26')!,make(1)),compound=admitGraphExecutionClosure(child.draft,'design-26',inputs)
 assert.equal(compound.admitted,false);assert(compound.issues.some(i=>i.id==='design-26'&&i.reason==='compound-operation'));assert(compound.issues.some(i=>i.id===child.id&&i.reason==='unbound-leaf'))
 const dependent=applyMatrixCommand(EMPTY_MATRIX_DRAFT,parseMatrixGraphCommand('Create graph: '+JSON.stringify({parent:'design-12',graph:{name:'Planned dependent',requires:['design-27']}}))!,make(2)),closure=admitGraphExecutionClosure(dependent.draft,dependent.id,inputs)
 assert(!closure.admitted);assert.deepEqual(closure.requiredIds,[dependent.id,'design-27']);assert(closure.issues.every(i=>i.reason==='unbound-leaf'));assert.match(graphExecutionBlockers(closure),/design-27/)
 const whole=admitGraphExecutionClosure(EMPTY_MATRIX_DRAFT,'design-23',inputs);assert(!whole.admitted);assert(whole.issues.some(i=>i.reason==='unbound-leaf'))
})
