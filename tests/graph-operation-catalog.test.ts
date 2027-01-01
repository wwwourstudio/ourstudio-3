import test from 'node:test'
import assert from 'node:assert/strict'
import {parseGraphOperationRequest,requireGraphOperationInput,graphOperationListMessage} from '../src/graphOperationCatalog'
import {parseModuleOrGraphOperationCommand} from '../src/sourceModuleCreation'
const goal={schema:'ourstudio.component-model-goal.v1',name:'ReleaseSummaryCard',heading:'Release summary',rows:[{kind:'count',id:'issues',label:'Issues',field:'count',fallback:'Unknown'}]}
const input={importerId:'source-region:src/components/Existing.ts:0',goal}
test('natural bounded operation request leads to clarification, unrelated intent not captured',()=>{
 assert.equal(parseGraphOperationRequest('I want to build a release summary card')?.kind,'graph-operation-help')
 assert.equal(parseGraphOperationRequest('Create a video from this image'),null)
 assert.equal(parseGraphOperationRequest('Hello'),null)
 assert.match(graphOperationListMessage(),/candidate-only/)
})
test('exact graph operation only accepts its reviewed typed input and existing command remains',()=>{
 const request=parseGraphOperationRequest('Run graph operation: '+JSON.stringify({leaf:'design-26',input}));assert.equal(request?.kind,'graph-operation-run');assert.deepEqual(parseGraphOperationRequest('I confirm this component view model: '+JSON.stringify(input)),request);assert.equal(parseGraphOperationRequest('I confirm this component view model: {}')?.kind,'graph-operation-invalid')
 const result=requireGraphOperationInput('design-26',input);assert.equal(result.descriptor.project,'system:ourstudio');assert.deepEqual(result.intent,{goal,importerId:input.importerId})
 assert.throws(()=>requireGraphOperationInput('design-27',input),/no qualified operation/)
 assert.throws(()=>requireGraphOperationInput('design-26',{...input,owner:'someone'}),/typed input/)
 assert.throws(()=>requireGraphOperationInput('design-26',{...input,importerId:'source-region:src/components/AccountSettings.tsx:0'}),/typed input/)
 assert.equal(parseModuleOrGraphOperationCommand('Synthesize component module: '+JSON.stringify(input))?.kind,'synthesize')
 assert.equal(parseGraphOperationRequest('Run graph operation: {"leaf":"design-26","input":{},"repository":"outside"}')?.kind,'graph-operation-invalid')
})
