import test from 'node:test'
import assert from 'node:assert/strict'
import {admitGraphExecutionClosure} from '../src/graphExecutionAdmission'
import {EMPTY_MATRIX_DRAFT} from '../src/matrixGraphDraft'
import {DIAGNOSTIC_REPAIR_TARGET,DIAGNOSTIC_REPAIR_OPERATION,validDiagnosticRepairIntent} from '../src/diagnosticRepairOperationDescriptor'
import {parseGraphOperationRequest} from '../src/graphOperationCatalog'
const input={schema:'ourstudio.compiler-import-repair.v1',revision:'a'.repeat(40),tree:'b'.repeat(40),outputDigest:'c'.repeat(64),scope:'source-dir:.',diagnostic:{path:'src/Example.ts',line:1,column:14,code:2307,repair:'relative-import'}}
test('exact diagnostic graph operation admits only protected pinned compiler identity, never caller-provided code or compile authority',()=>{assert(validDiagnosticRepairIntent(input));assert.deepEqual(parseGraphOperationRequest('Run graph operation: '+JSON.stringify({leaf:DIAGNOSTIC_REPAIR_TARGET,input})),{kind:'graph-operation-run',leaf:DIAGNOSTIC_REPAIR_TARGET,input});const a=admitGraphExecutionClosure(EMPTY_MATRIX_DRAFT,DIAGNOSTIC_REPAIR_TARGET,new Map([[DIAGNOSTIC_REPAIR_TARGET,input]]));assert(a.admitted);assert.equal(a.operations[0].id,DIAGNOSTIC_REPAIR_OPERATION);assert.deepEqual(a.requiredIds,[DIAGNOSTIC_REPAIR_TARGET]);for(const x of [{...input,compile:true},{...input,code:'arbitrary'},{...input,diagnostic:{...input.diagnostic,code:2304}},{...input,scope:'other'},{...input,outputDigest:'forged'}]){assert(!validDiagnosticRepairIntent(x));assert(!admitGraphExecutionClosure(EMPTY_MATRIX_DRAFT,DIAGNOSTIC_REPAIR_TARGET,new Map([[DIAGNOSTIC_REPAIR_TARGET,x]])).admitted)}})

test('explicit source compile command accepts exact digest only',()=>{assert.deepEqual(parseGraphOperationRequest('Compile source candidate: '+'a'.repeat(64)),{kind:'graph-operation-compile-source',digest:'a'.repeat(64)});assert.equal(parseGraphOperationRequest('Compile source candidate: unknown')?.kind,'graph-operation-invalid')})
