import test from 'node:test'
import assert from 'node:assert/strict'
import {buildDependencyMap, buildDojoRuntimeDiagnostic} from '../src/dependencyMap'
import {original} from '../src/builderData'
import {projectMapTodo} from '../src/mapTodo'

test('to-do is exact direct issues, never aggregate ancestors or duplicate rows; current clear leaves separate',()=>{
 const tree=buildDependencyMap(original,{signedIn:true,emailVerified:false,cloudStatus:'error'})
 const todo=projectMapTodo(tree)
 assert.equal(todo.errors,tree.errorCount)
 assert.equal(todo.warnings,tree.warningCount)
 assert.equal(todo.open.length,Object.values(tree.nodeMap).filter(n=>n.issues.length>0).length)
 assert.equal(new Set(todo.open.map(x=>x.nodeId)).size,todo.open.length)
 assert(todo.open.every(x=>tree.nodeMap[x.nodeId].issues.length>0))
 assert(!todo.open.some(x=>x.nodeId==='site-root'))
 assert(todo.open.some(x=>x.nodeId==='leaf-account-session'&&x.state==='warning'&&x.path.includes('Account & Auth')))
 assert(todo.open.some(x=>x.nodeId==='leaf-responsive-layout'&&x.state==='error'))
 const firstWarning=todo.open.findIndex(x=>x.state==='warning')
 assert(firstWarning>0&&todo.open.slice(0,firstWarning).every(x=>x.state==='error'))
 assert(todo.clear.every(x=>tree.nodeMap[x.nodeId].children.length===0&&tree.nodeMap[x.nodeId].status==='ok'&&!tree.nodeMap[x.nodeId].issues.length))
 assert(!todo.clear.some(x=>todo.open.some(o=>o.nodeId===x.nodeId)))
})
test('actual cloud sync checking is neutral, scoped to current account node, never persists',()=>{
 const syncing=buildDependencyMap(original,{signedIn:true,emailVerified:true,cloudStatus:'syncing'})
 const observed=projectMapTodo(syncing,'leaf-account-session')
 const row=observed.open.find(x=>x.nodeId==='leaf-account-session')
 assert.equal(row?.state,'checking');assert.equal(row?.checking,true)
 assert.equal(row?.warnings,0);assert.equal(row?.errors,0)
 const synced=projectMapTodo(buildDependencyMap(original,{signedIn:true,emailVerified:true,cloudStatus:'synced'}))
 assert(!synced.open.some(x=>x.nodeId==='leaf-account-session'))
 assert(synced.clear.some(x=>x.nodeId==='leaf-account-session'))
 assert(!projectMapTodo(syncing,'unknown-id').open.some(x=>x.checking))
 const failed=projectMapTodo(buildDependencyMap(original,{signedIn:true,emailVerified:true,cloudStatus:'syncing',cloudFailureReason:'Still checking previous failure'}),'leaf-account-session')
 assert.equal(failed.open.find(x=>x.nodeId==='leaf-account-session')?.state,'warning')
})
test('isolated Dojo diagnostic shows only actual unavailable runtime and no made-up verified leaves',()=>{
 const todo=projectMapTodo(buildDojoRuntimeDiagnostic())
 assert.deepEqual(todo.open.map(x=>[x.nodeId,x.state]),[['leaf-dojo-runtime','error']])
 assert.equal(todo.clear.length,0)
})
