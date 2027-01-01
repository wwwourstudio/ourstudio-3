import {test} from 'node:test'
import assert from 'node:assert/strict'
import {MATRIX_SEED} from '../src/matrixGraphSeed'
import {DOJO_AUTONOMOUS_V2_ROOT,dojoAutonomousV2Contracts} from '../src/graphs/dojo-autonomous-v2'

test('autonomous unfamiliar request graph has exact scoped contract closure and deep atomic terminals',()=>{
 const rows=dojoAutonomousV2Contracts,byId=new Map(rows.map(r=>[r[0],r])),seed=new Map(MATRIX_SEED.map(r=>[r[0],r]))
 assert.equal(byId.size,191)
 const root=byId.get(DOJO_AUTONOMOUS_V2_ROOT)!
 assert.equal(root[3].length,10)
 const visited=new Set<string>(),terminalIds=new Set<string>(),labels=new Set<string>()
 const walk=(id:string,depth:number)=>{
  const r=byId.get(id)!
  assert(r,id);assert(!visited.has(id),id);visited.add(id)
  assert.equal(r[2],'protected');assert.equal(r[4],null)
  assert(r[6].length>0&&r[7].length&&r[8].length&&r[9].length,id)
  assert(!labels.has(r[1]),r[1]);labels.add(r[1])
  for(const req of r[5]){
   const target=byId.get(req)??seed.get(req)
   assert(target,req);assert.equal(target[2],'protected');assert.notEqual(req,id)
  }
  if(!r[3].length){terminalIds.add(id);assert.equal(depth,7);assert.equal(r[8].length,1);assert(r[6].startsWith('Planned atomic operation:'));assert(r[5].length>0)}
  for(const c of r[3])walk(c,depth+1)
 }
 walk(DOJO_AUTONOMOUS_V2_ROOT,0);assert.equal(visited.size,rows.length);assert.equal(terminalIds.size,80)
 const active=new Set<string>(),done=new Set<string>()
 const walkDeps=(id:string)=>{
  if(done.has(id))return;assert(!active.has(id),'cycle '+id);active.add(id)
  const r=byId.get(id)!
  for(const dep of [...r[3],...r[5]])if(byId.has(dep))walkDeps(dep)
  active.delete(id);done.add(id)
 }
 walkDeps(DOJO_AUTONOMOUS_V2_ROOT);assert.equal(done.size,rows.length)
})
