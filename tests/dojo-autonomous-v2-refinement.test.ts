import {test} from 'node:test'
import assert from 'node:assert/strict'
import {MATRIX_SEED} from '../src/matrixGraphSeed'
import {DOJO_AUTONOMOUS_V2_ROOT,dojoAutonomousV2Contracts} from '../src/graphs/dojo-autonomous-v2'
import {dojoAutonomousV2RefinementContracts,dojoAutonomousV2RefinementParentAppend} from '../src/graphs/dojo-autonomous-v2-refinement'

test('high-risk autonomous operations gain meaningful depth without altering base contracts or introducing cycles',()=>{
 const base=new Map(dojoAutonomousV2Contracts.map(r=>[r[0],r]))
 const extension=new Map(dojoAutonomousV2RefinementContracts.map(r=>[r[0],r]))
 const all=new Map([...base,...extension]),external=new Map(MATRIX_SEED.map(r=>[r[0],r]))
 assert.equal(extension.size,217)
 assert.equal(Object.keys(dojoAutonomousV2RefinementParentAppend).length,27)
 for(const [id,children] of Object.entries(dojoAutonomousV2RefinementParentAppend)){
  assert(base.has(id));assert.equal(base.get(id)![3].length,0)
  assert.equal(children.length,1);assert(extension.has(children[0]))
 }
 for(const r of extension.values()){
  assert(!base.has(r[0]));assert.equal(r[2],'protected');assert.equal(r[4],null)
  assert(r[6]&&r[7].length&&r[8].length&&r[9].length)
  for(const dep of r[5]){
   const target=all.get(dep)??external.get(dep)
   assert(target,dep);assert.equal(target[2],'protected')
  }
 }
 const visited=new Set<string>(),active=new Set<string>()
 let terminals=0,newTerminals=0,max=0
 const childrenOf=(id:string)=>[...all.get(id)![3],...(dojoAutonomousV2RefinementParentAppend[id]??[])]
 const walk=(id:string,depth:number)=>{
  assert(!visited.has(id),id);visited.add(id);max=Math.max(max,depth)
  const r=all.get(id)!;assert(r,id);const children=childrenOf(id)
  if(!children.length){terminals++;if(extension.has(id)){newTerminals++;assert(depth===11||depth===12);assert.equal(r[8].length,1);assert(r[5].length>0);assert(r[6].startsWith('Planned atomic operation:'))}else assert.equal(depth,7)}
  for(const child of children)walk(child,depth+1)
 }
 walk(DOJO_AUTONOMOUS_V2_ROOT,0);assert.equal(visited.size,408)
 assert.equal(terminals,167);assert.equal(newTerminals,114);assert.equal(max,12)
 const done=new Set<string>()
 const check=(id:string)=>{if(done.has(id))return;assert(!active.has(id),'cycle '+id);active.add(id)
  for(const dep of [...childrenOf(id),...all.get(id)![5]])if(all.has(dep))check(dep)
  active.delete(id);done.add(id)}
 check(DOJO_AUTONOMOUS_V2_ROOT);assert.equal(done.size,all.size)
})
