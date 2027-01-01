import test from 'node:test'
import assert from 'node:assert/strict'
import {validCandidateRepairIntent,CANDIDATE_REPAIR_TARGET,CANDIDATE_REPAIR_OPERATION} from '../src/candidateRepairOperationDescriptor'
import {admitGraphExecutionClosure} from '../src/graphExecutionAdmission'
import {EMPTY_MATRIX_DRAFT} from '../src/matrixGraphDraft'
import {parseGraphOperationRequest} from '../src/graphOperationCatalog'
import {translatedCandidateEdits} from '../src/candidateImportRepairContract'
import type {LeafCandidate} from '../src/dojoSourceLeafPlan'
const d='a'.repeat(64),input={schema:'ourstudio.candidate-relative-repair-input.v1',failedCandidateDigest:d}
test('candidate repair graph admission requires exact prior failed digest; never arbitrary source, compile controls or provider input',()=>{assert(validCandidateRepairIntent(input));const a=admitGraphExecutionClosure(EMPTY_MATRIX_DRAFT,CANDIDATE_REPAIR_TARGET,new Map([[CANDIDATE_REPAIR_TARGET,input]]));assert(a.admitted);assert.deepEqual(a.requiredIds,[CANDIDATE_REPAIR_TARGET]);assert.equal(a.operations[0].id,CANDIDATE_REPAIR_OPERATION);assert.deepEqual(parseGraphOperationRequest('Fix source candidate: '+d),{kind:'graph-operation-repair-source',digest:d});for(const x of [{...input,code:'arbitrary'},{...input,provider:'outside'},{...input,failedCandidateDigest:'bad'}])assert(!validCandidateRepairIntent(x))})
test('candidate coordinate mapping includes preceding UTF-16 length deltas and never baseline offsets blindly',()=>{const edits=[{id:'one',path:'src/X.ts',start:2,end:5,replacement:'longer'},{id:'two',path:'src/X.ts',start:9,end:14,replacement:'😀'}] as LeafCandidate['edits'];assert.deepEqual(translatedCandidateEdits({edits} as LeafCandidate,'src/X.ts').map(x=>[x.start,x.end]),[[2,8],[12,14]])})
