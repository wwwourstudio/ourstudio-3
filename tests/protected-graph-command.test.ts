import {test} from 'node:test'
import assert from 'node:assert/strict'
import {protectedGraphCommand} from '../src/protectedGraphCommand'
import type {DepNode} from '../src/dependencyMap'
const node=(id:string):DepNode=>({id,label:id,sublabel:'',kind:'leaf',status:'ok',ownStatus:'ok',issues:[],issueCount:0,errorCount:0,warningCount:0,children:[]})
test('protected architecture Compile/Fix routes to fail-closed executable qualification, source keeps exact compiler',()=>{
 for(const id of ['site-root','design-26','matrix-v5-code-bridge-v1','matrix-v5-atomic-leaf-policy-v1','axiom-image20-v1-abc','axiom-audio-v1-abc','matrix-video-v2-01-01','matrix-native-compute-v1-root']){
  assert.equal(protectedGraphCommand('audit',id,node(id)),'Compile executable graph '+id)
  assert.equal(protectedGraphCommand('repair',id,node(id)),'Check executable graph '+id)
 }
 for(const id of ['source-module:src/App.tsx','source-region:src/App.tsx:1']){
  assert.equal(protectedGraphCommand('audit',id,node(id)),'Compile source scope: '+id)
  assert.equal(protectedGraphCommand('repair',id,node(id)),'Fix source scope: '+id)
 }
 assert.equal(protectedGraphCommand('repair','fault-node',undefined,'fault-node'),'Repair broken leaf')
})
