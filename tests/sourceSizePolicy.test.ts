import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createSourceSizeMeter,isMeasuredSource,sourceSizeIssue,overTarget,validateSourceSizeInventory,sourceSizeIssueForText} from '../src/server/sourceSizePolicy.mjs'

const code=(n:number)=>Array.from({length:n},(_,i)=>'const value'+i+' = '+i+';').join('\n')+'\n'
test('source-size policy prevents new oversized files and catches compressed code',()=>{
 const meter=createSourceSizeMeter()
 try{
  const size=(text:string)=>meter.measure('src/example.ts',text)
  const n300=size(code(300)),n301=size(code(301)),n500=size(code(500)),n501=size(code(501))
  assert.equal(n300.physical,300);assert.equal(n500.physical,500)
  assert.equal(overTarget(n300),false);assert.equal(overTarget(n301),true)
  assert.equal(sourceSizeIssue('src/example.ts',undefined,n500),null)
  assert.match(sourceSizeIssue('src/example.ts',undefined,n501)!,/maximum 500/)
  const compressed=size(code(501).replace(/\n/g,''))
  assert.equal(compressed.physical,1);assert.ok(compressed.logical>=501)
  assert.match(sourceSizeIssue('src/example.ts',undefined,compressed)!,/maximum 500/)
  const css=meter.measure('src/example.css','a{color:red;}'.repeat(501))
  assert.match(sourceSizeIssue('src/example.css',undefined,css)!,/maximum 500/)
 }finally{meter.close()}
})
test('legacy debt can remain unchanged, but an edit must genuinely shrink',()=>{
 const meter=createSourceSizeMeter()
 try{
  const path='src/example.ts',size=(text:string)=>meter.measure(path,text),n600=size(code(600)),n599=size(code(599)),n601=size(code(601))
  assert.equal(sourceSizeIssue(path,n600,n600),null)
  assert.equal(sourceSizeIssue(path,n600,n599),null)
  assert.match(sourceSizeIssue(path,n600,n601)!,/must never grow/)
  assert.match(sourceSizeIssue(path,n600,size(code(600).replace('value0','renamed')))!,/must reduce/)
  const compressed=size(code(600).replace(/\n/g,''))
  assert.match(sourceSizeIssue(path,n600,compressed)!,/must reduce/)
  // A second revision cannot regrow to a formerly accepted cap.
  assert.match(sourceSizeIssue(path,n599,n600)!,/must never grow/)
  assert.equal(sourceSizeIssue(path,n600,size(code(499))),null)
  assert.match(sourceSizeIssue('src/copy.ts',undefined,n599)!,/maximum 500/)
  assert.equal(validateSourceSizeInventory({[path]:n599},{[path]:n600}).errors.length,0)
  assert.equal(validateSourceSizeInventory({[path]:n600},{[path]:n599}).errors.length,1)
  assert.match(sourceSizeIssueForText(path,code(600),code(601))!,/must never grow/)
  assert.equal(sourceSizeIssueForText(path,code(600),code(599)),null)
  assert.match(sourceSizeIssueForText(path,code(600),code(600).replace('value0','newValue'))!,/must reduce/)
 }finally{meter.close()}
})
test('explicit data/lock exceptions never exempt similarly named source or renamed paths',()=>{
 assert.equal(isMeasuredSource('src/matrixGraphSeed.ts'),true)
 assert.equal(isMeasuredSource('src/generated/matrixGraphSeed.ts'),true)
 assert.equal(isMeasuredSource('src/matrixGraphSeed2.ts'),true)
 assert.equal(isMeasuredSource('package-lock.json'),false)
 assert.equal(isMeasuredSource('fixtures/code.ts'),true)
 assert.equal(isMeasuredSource('firestore.rules'),true)
 assert.equal(isMeasuredSource('.github/workflows/verify.yml'),true)
})

test('canonical data is qualified by actual AST, never file name alone',()=>{
 const meter=createSourceSizeMeter()
 try{
  const path='src/graphs/axiom-foundation.ts'
  const source="import type {MatrixSeedRow} from './matrix-seed-types'\nexport const rows: readonly MatrixSeedRow[] = [\n"+Array.from({length:200},(_,i)=>'["id'+i+'","Label","protected",[],null,[]],').join('\n')+"\n]\n"
  const actual=meter.measure(path,source)
  assert.equal(actual.dataOnly,true);assert.equal(actual.logical,200)
  assert.equal(sourceSizeIssue(path,undefined,actual),null)
  const malicious=meter.measure(path,source+"\nconsole.log('unexpected')\n")
  assert.equal(malicious.dataOnly,false)
  assert.match(sourceSizeIssue(path,undefined,malicious)!,/only exact static Matrix row literals/)
  const call=meter.measure(path,source.replace('"Label"','String("Label")'))
  assert.equal(call.dataOnly,false)
  assert.match(sourceSizeIssue(path,undefined,call)!,/only exact static Matrix row literals/)
 }finally{meter.close()}
})

test('contextual TS/TSX token measurement cannot hide code through strings, JSX apostrophes, regexes, templates or comments',()=>{
 const meter=createSourceSizeMeter()
 try{
  const ts='src/context.ts',tsx='src/context.tsx'
  const literal=`const quoted = "};{;"; const regex = /[{};']+/; const template = \`literal };{; \${{x:1}.x}\`; /* ' };{; */`
  const tiny=meter.measure(ts,literal)
  assert.ok(tiny.logical<25,'literal punctuation is not executable structure')
  const large=Array.from({length:501},(_,i)=>`const x${i} = ${i};`).join('')
  const mixed=meter.measure(ts,literal+large)
  assert.equal(mixed.physical,1);assert.match(sourceSizeIssue(ts,undefined,mixed)!,/maximum 500/)
  const withJsx=meter.measure(tsx,`const view = <p>It's safe; aren't these words?</p>; `+large)
  assert.equal(withJsx.physical,1);assert.match(sourceSizeIssue(tsx,undefined,withJsx)!,/maximum 500/)
  const templateBody=Array.from({length:260},(_,i)=>'\${(()=>{return '+i+'})()}').join('')
  const bounded=meter.measure(ts,'const v=`'+templateBody+'`;')
  assert.match(sourceSizeIssue(ts,undefined,bounded)!,/maximum 500/)
  const compressed=meter.measure(ts,'const f=()=>{'+large+'};')
  assert.match(sourceSizeIssue(ts,undefined,compressed)!,/maximum 500/)
  const old=meter.measure(ts,literal+large+'const extra = 1;')
  assert.equal(sourceSizeIssue(ts,old,mixed),null)
  assert.match(sourceSizeIssue(ts,mixed,old)!,/must never grow/)
 }finally{meter.close()}
})
