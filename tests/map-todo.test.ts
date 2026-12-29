import test from 'node:test'
import assert from 'node:assert/strict'
import {buildDependencyMap, buildDojoRuntimeDiagnostic} from '../src/dependencyMap'
import {original} from '../src/builderData'
import {projectMapTodo} from '../src/mapTodo'

test('to-do is exact direct issues, never aggregate ancestors or duplicate rows; current clear leaves separate',()=>{
 const tree=buildDependencyMap(original,{signedIn:true,emailVerified:false,cloudStatus:'error'})
 const todo=projectMapTodo(tree)
 assert(todo.errors<=tree.errorCount);assert(todo.assumptions>=0)
 assert(todo.warnings<=tree.warningCount)
 assert.equal(todo.open.length+todo.automatic.length,Object.values(tree.nodeMap).filter(n=>n.issues.length>0).length)
 assert.equal(new Set(todo.open.map(x=>x.nodeId)).size,todo.open.length)
 assert(todo.open.every(x=>tree.nodeMap[x.nodeId].issues.length>0))
 assert(!todo.open.some(x=>x.nodeId==='site-root'))
 assert(todo.open.some(x=>x.nodeId==='leaf-account-session'&&x.state==='warning'&&x.path.includes('Account & Auth')))
 assert(todo.automatic.some(x=>x.nodeId==='leaf-responsive-layout'))
 const firstWarning=todo.open.findIndex(x=>x.state==='warning')
 assert(firstWarning>0&&todo.open.slice(0,firstWarning).every(x=>x.state!=='warning'))
 assert(todo.clear.every(x=>tree.nodeMap[x.nodeId].children.length===0&&tree.nodeMap[x.nodeId].status==='ok'&&!tree.nodeMap[x.nodeId].issues.length))
 assert(!todo.clear.some(x=>todo.open.some(o=>o.nodeId===x.nodeId)))
})
test('actual cloud sync checking is neutral, scoped to current account node, never persists',()=>{
 const syncing=buildDependencyMap(original,{signedIn:true,emailVerified:true,cloudStatus:'syncing'})
 const observed=projectMapTodo(syncing,'leaf-account-session')
 const row=observed.automatic.find(x=>x.nodeId==='leaf-account-session')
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

test('missing owner URL is an assumption, measured errors separate, routine checks stay internal',()=>{
 const site={...structuredClone(original),footerSocialLinks:[{platform:'instagram' as const,url:''}],styles:{...original.styles,'hero-title':{fontSize:'999px'}}}
 const graph=buildDependencyMap(site),todo=projectMapTodo(graph,null,{site,automaticRepairEnabled:true})
 const social=todo.open.find(r=>r.nodeId==='leaf-footer-social-instagram');assert.equal(social?.state,'assumption');assert.equal(social?.errors,0);assert.equal(social?.assumptions,1)
 const font=Object.values(graph.nodeMap).find(n=>n.issues.some(i=>i.code==='FONT_SIZE_BOUNDS'))!;assert(todo.automatic.some(r=>r.nodeId===font.id));assert(!todo.open.some(r=>r.nodeId===font.id))
 const blocked=projectMapTodo(graph,null,{site,automaticRepairEnabled:true,automaticRepairBlocked:[font.id],responsiveUnavailable:true});assert(blocked.open.some(r=>r.nodeId===font.id&&r.state===font.ownStatus));assert(blocked.open.some(r=>r.nodeId==='leaf-responsive-layout'&&r.state==='error'))
})
