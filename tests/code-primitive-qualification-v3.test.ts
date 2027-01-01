import {test} from 'node:test'
import assert from 'node:assert/strict'
import {MATRIX_SEED} from '../src/matrixGraphSeed'
import {CODE_PRIMITIVE_QUALIFICATION_V3_ROOT,codePrimitiveQualificationV3Contracts} from '../src/graphs/code-primitive-qualification-v3'
import {dojoAutonomousV2Contracts} from '../src/graphs/dojo-autonomous-v2'
import {dojoAutonomousV2RefinementContracts,dojoAutonomousV2RefinementParentAppend} from '../src/graphs/dojo-autonomous-v2-refinement'

test('primitive qualification graph is atomic, deep, explicitly planned and references genuine prerequisite terminals',()=>{
 const rows=codePrimitiveQualificationV3Contracts
 const indexed=new Map(rows.map(r=>[r[0],r]))
 const existing=new Map([...MATRIX_SEED,...dojoAutonomousV2Contracts,...dojoAutonomousV2RefinementContracts].map(r=>[r[0],r]))
 assert.equal(rows.length,211);assert.equal(indexed.size,211)
 const root=indexed.get(CODE_PRIMITIVE_QUALIFICATION_V3_ROOT)!
 assert.equal(root[3].length,10)
 const visited=new Set<string>(),labels=new Set<string>()
 let terminalCount=0,externalRefs=new Set<string>()
 const walk=(id:string,depth:number)=>{
  const r=indexed.get(id)!;assert(r,id);assert(!visited.has(id),id);visited.add(id)
  assert.equal(r[2],'protected');assert.equal(r[4],null)
  assert(!labels.has(r[1]),r[1]);labels.add(r[1])
  assert(r[6]&&r[7].length&&r[8].length&&r[9].length)
  if(!r[3].length){
   terminalCount++;assert.equal(depth,7);assert.equal(r[8].length,1)
   assert(r[6].startsWith('Planned atomic operation:'));assert(r[5].length>0)
  }
  for(const dep of r[5]){
   const target=indexed.get(dep)??existing.get(dep);assert(target,dep);assert.equal(target[2],'protected');assert.notEqual(dep,id)
   if(!indexed.has(dep)){
    externalRefs.add(dep);assert.equal(target[3].length,0,dep);assert.equal(dojoAutonomousV2RefinementParentAppend[dep],undefined,dep)
   }
  }
  for(const child of r[3])walk(child,depth+1)
 }
 walk(CODE_PRIMITIVE_QUALIFICATION_V3_ROOT,0);assert.equal(visited.size,211);assert.equal(terminalCount,100);assert.equal(externalRefs.size,73)
 const visiting=new Set<string>(),done=new Set<string>()
 const check=(id:string)=>{
  if(done.has(id))return;assert(!visiting.has(id),'cycle '+id);visiting.add(id)
  const r=indexed.get(id)!
  for(const dep of [...r[3],...r[5]])if(indexed.has(dep))check(dep)
  visiting.delete(id);done.add(id)
 }
 check(CODE_PRIMITIVE_QUALIFICATION_V3_ROOT);assert.equal(done.size,211)
 assert(rows.some(r=>r[1]==='Validate bounded font query'&&r[9].includes('src/sourceStyleSynthesis.ts validates exact keys, src/components/*.tsx, aria-label/data-el, safe selector, integer 10–48 px, excludes sensitive path names')))
 assert(rows.some(r=>r[1]==='Expose primitive gap verdict'&&r[9].some(c=>c.includes('Unknown general source editing remains blocked'))))
})
