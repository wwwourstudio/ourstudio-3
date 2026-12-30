import assert from 'node:assert/strict'
import {test} from 'node:test'
import {addedAdminTask} from '../src/adminTaskSelection'
import type {QueueView} from '../src/server/adminWorkQueue'
const view=(nodes:unknown[])=>({root:'root',nodes}) as QueueView
test('focus exact newly appended nested graph task; do not choose a root sibling or ambiguous label',()=>{
 const before=view([{id:'root',label:'OurStudio',children:['scope','other']},{id:'scope',label:'Training',children:[]},{id:'other',label:'Train recipe',children:[]}])
 const after=view([{id:'root',label:'OurStudio',children:['scope','other']},{id:'scope',label:'Training',children:['task']},{id:'other',label:'Train recipe',children:[]},{id:'task',label:'Train recipe',children:['leaf']},{id:'leaf',label:'Verify',children:[],status:'planned'}])
 const added=addedAdminTask(before,after,'Train recipe')
 assert.deepEqual(added?.path,['root','scope','task']);assert.equal(added?.plannedLeaves,1)
 assert.equal(addedAdminTask(after,after,'Train recipe'),null)
 assert.equal(addedAdminTask(before,view([...after.nodes,{id:'second',label:'Train recipe',children:[]}]),'Train recipe'),null)
})
