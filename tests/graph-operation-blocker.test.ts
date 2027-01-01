import assert from 'node:assert/strict'
import {test} from 'node:test'
import {safeGraphOperationBlocker} from '../src/graphOperationBlocker'
test('exact reviewed blockers survive scheduling; arbitrary exception text never does',()=>{
 const msg='Stale graph or creation path collision.'
 assert.equal(safeGraphOperationBlocker(new Error(msg)),msg)
 assert.equal(safeGraphOperationBlocker(new Error(msg+' private text')),null)
 assert.equal(safeGraphOperationBlocker({message:msg}),null)
 assert.equal(safeGraphOperationBlocker(new Error('unexpected provider response')),null)
})
