import assert from 'node:assert/strict'
import {test} from 'node:test'
import {MATRIX_SEED} from '../src/matrixGraphSeed'
import {buildMatrixGraph,isMatrixPlan} from '../src/matrixGraph'
import type {DepNode} from '../src/dependencyMap'
function mock(id:string,children:DepNode[]=[],error=false):DepNode{return {id,label:id,sublabel:id,kind:'group',status:'ok',ownStatus:'ok',issues:error?[{id:id+'-err',severity:'error',code:'TEST',message:'Observed failure',fixLabel:'Inspect'}]:[],issueCount:0,errorCount:0,warningCount:0,children}}
test('Matrix maps all named records once, validates references and acyclic prerequisite edges',()=>{
 const rows=new Map(MATRIX_SEED.map(r=>[r[0],r]));assert.equal(rows.size,MATRIX_SEED.length);assert.equal(rows.get('site-root')?.[1],'Matrix')
 assert.deepEqual(rows.get('site-root')?.[3].map(id=>rows.get(id)?.[1]),['Super Admin','Admin'])
 const seen=new Set<string>();const active=new Set<string>();let depth=0
 function visit(id:string,d:number){assert(!seen.has(id),'duplicate containment '+id);seen.add(id);depth=Math.max(depth,d);const row=rows.get(id)!;assert(row);assert.equal(new Set(row[3].map(i=>rows.get(i)?.[1])).size,row[3].length);row[3].forEach(c=>visit(c,d+1))}
 visit('site-root',0);assert.equal(seen.size,rows.size);assert(depth>=10)
 const done=new Set<string>();function check(id:string){assert(!active.has(id),'cycle '+id);if(done.has(id))return;active.add(id);const row=rows.get(id)!;assert(row);for(const dep of [...row[3],...row[5],...(row[4]?[row[4]]:[])]){assert(rows.has(dep));check(dep)}active.delete(id);done.add(id)}
 for(const id of rows.keys())check(id)
})
test('Actual graph attachments roll failures upward; planned components do not invent results',()=>{
 const source=mock('actual-source-files',Array.from({length:10000},(_,i)=>mock('actual-source-'+i,[],i===9999)))
 const root=buildMatrixGraph({rendered:[mock('actual-home')],modules:source,agents:[mock('dojo-execution-map'),mock('neo-execution-map')],tasks:mock('actual-queue'),conversation:mock('actual-conversation'),candidates:[]})
 assert.equal(root.errorCount,1);assert.equal(root.children[0].errorCount,1);assert.equal(root.children[1].errorCount,0)
 let count=0,observed=0;const seen=new Set<string>();function walk(n:DepNode){assert(!seen.has(n.id));seen.add(n.id);if(isMatrixPlan(n))count++;if(n.id==='actual-source-9999')observed++;n.children.forEach(walk)}walk(root);assert.equal(count,MATRIX_SEED.length-1);assert.equal(observed,1)
})

