import assert from 'node:assert/strict'
import test from 'node:test'
import {queueExecutionStatuses} from '../src/queueExecutionStatus'
import type {QueueNode} from '../src/server/adminWorkQueue'
const row=(id:string,fields:Partial<QueueNode>={}):QueueNode=>({id,label:id,children:[],dependsOn:[],historical:null,status:'planned',workerId:'Neo-'+id,receipt:null,...fields})
const receipt={kind:'graph-structure' as const,digest:'a'.repeat(64),nodes:5,checks:4}
test('imported planned nodes are never complete; real checked task receipts alone count',()=>{
 const nodes=[row('root',{historical:'L',children:['a','b','c']}),row('a',{historical:'L'}),row('b',{historical:'C'}),row('c',{historical:'W'}),row('verified',{status:'verified',receipt}),row('no-proof',{status:'verified'}),row('malformed',{status:'verified',receipt:{...receipt,digest:'not-a-receipt'}}),row('dispatch',{status:'working',sourceDispatchedAt:'2026-12-30T00:00:00.000Z'}),row('blocked',{status:'blocked'}),row('error',{status:'error'})]
 const states=queueExecutionStatuses(nodes)
 for(const id of ['root','a','b','c','no-proof','malformed'])assert.equal(states.get(id),'planned')
 assert.equal(states.get('verified'),'verified');assert.equal(states.get('dispatch'),'working');assert.equal(states.get('blocked'),'blocked');assert.equal(states.get('error'),'error')
})
test('verified aggregate needs actual child proof, not bare claimed status or a cycle',()=>{
 const states=queueExecutionStatuses([row('a',{status:'verified',children:['proof']}),row('b',{status:'verified',children:['missing']}),row('proof',{status:'verified',receipt}),row('missing',{status:'verified'}),row('cycle',{status:'verified',children:['cycle']}),row('planned',{children:['proof']})])
 assert.equal(states.get('a'),'verified');assert.equal(states.get('b'),'planned');assert.equal(states.get('cycle'),'planned');assert.equal(states.get('planned'),'planned')
})
