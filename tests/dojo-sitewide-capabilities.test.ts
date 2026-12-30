import test from 'node:test'
import assert from 'node:assert/strict'
import {DOJO_OPERATIONS,dojoStatus,readDojoStatus,unavailableOperation} from '../src/dojoCapabilities'
import {DOJO_ENDPOINT_LEAVES,endpointCapabilityGraph} from '../src/dojoCapabilityGraph'
test('every legacy intelligence endpoint declares exact missing model dependency and local path',()=>{
 const graph=endpointCapabilityGraph()
 assert.deepEqual(Object.keys(DOJO_ENDPOINT_LEAVES).sort(),Object.keys(DOJO_OPERATIONS).sort())
 assert.equal(graph.interface,'Dojo');assert.equal(graph.alternateModel,false)
 assert.equal(graph.specialistHeads.length,4)
 for(const op of Object.keys(DOJO_OPERATIONS) as (keyof typeof DOJO_OPERATIONS)[]){
   const r=unavailableOperation(op)
   assert.equal(r.dependencyId,DOJO_ENDPOINT_LEAVES[op].missing);assert.match(r.error,/No alternate model/)
   assert.equal(r.productionAuthorized,false);assert.equal(r.execution,'none')
 }
 const status=dojoStatus();status.capabilityGraph.operations[0].dependencies[0].state='qualified' as any
 assert.equal(readDojoStatus(status),null)
})
