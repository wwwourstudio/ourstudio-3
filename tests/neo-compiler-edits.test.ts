import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtempSync,mkdirSync,realpathSync,writeFileSync,readFileSync,rmSync,symlinkSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {bindCompilerEditGraph,verifyCompilerEditGraph} from '../src/server/neoCompilerEdits'
import {qualifyNeoCompilerAction,qualifyLocalCompilerActionCandidate} from '../src/server/neoCompilerActionQualification'
import {validSourceDiagnostics} from '../src/ownerSourceDiagnostics'
import {runLocalNoEmit,type ExactSourceManifest} from '../src/server/localSourceDiagnostics'
const revision='a'.repeat(40),tree='b'.repeat(40),blob=(s:string|Buffer)=>{const b=Buffer.from(s);return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')}
const item=(path:string,text:string)=>({path,text,blob:blob(text)})
const root=resolve('/tmp/neo-compiler-fixture'),range=(line:number,start:number,end:number)=>({start:{line,character:start},end:{line,character:end}})
const uri=(path:string)=>pathToFileURL(join(root,path)).href
const action=(changes:any)=>({title:'Compiler generated source repair',kind:'quickfix',diagnostics:[{code:2304,severity:1,source:'ts'}],edit:{changes}})
test('Neo compiler graph writes additions and multi-file edits, independently reconstructed and bound to immutable source',()=>{
 const snapshot={revision,tree,files:[item('src/A.ts','export const a = missing();\n'),item('src/B.ts','export const b = 2;\n')]}
 const input=action({[uri('src/A.ts')]:[{range:range(0,0,0),newText:'import { missing } from "./B";\n'}],[uri('src/B.ts')]:[{range:range(0,13,14),newText:'missing'},{range:range(0,17,18),newText:'() => 2'}]})
 const p=bindCompilerEditGraph(root,snapshot,input,2304);assert(p);assert(verifyCompilerEditGraph(snapshot,p));assert.equal(p.leaves.length,2);assert(p.leaves[0].candidate.startsWith('import { missing }'));assert.equal(p.leaves[1].candidate,'export const missing = () => 2;\n')
 assert(!verifyCompilerEditGraph({...snapshot,tree:'c'.repeat(40)},p));p.leaves[1].candidate+='// hidden';assert(!verifyCompilerEditGraph(snapshot,p))
})
test('refuse hidden commands, writes outside root, invalid spans, overlap, untracked files, forged blobs and surrogate splitting',()=>{
 const s={revision,tree,files:[item('src/A.ts','const x = "😀";\n')]}
 const valid=action({[uri('src/A.ts')]:[{range:range(0,0,5),newText:'let'}]});assert(bindCompilerEditGraph(root,s,valid,2304))
 for(const a of [{...valid,command:{command:'run'}},action({['file:///etc/passwd']:[{range:range(0,0,0),newText:'x'}]}),action({[uri('src/NotTracked.ts')]:[{range:range(0,0,0),newText:'x'}]}),action({[uri('src/A.ts')]:[{range:range(0,0,4),newText:'x'},{range:range(0,2,5),newText:'y'}]}),action({[uri('src/A.ts')]:[{range:range(0,12,12),newText:'x'}]}),action({[uri('src/A.ts')]:[{range:range(100,0,0),newText:'x'}]})])assert.equal(bindCompilerEditGraph(root,s,a,2304),null)
 assert.equal(bindCompilerEditGraph(root,{...s,files:[{...s.files[0],blob:'f'.repeat(40)}]},valid,2304),null)
})
test('actual M1 native compiler generates a new tracked import and independent noEmit accepts the isolated candidate',{skip:process.platform!=='darwin'||process.arch!=='arm64'},async()=>{
 const temp=realpathSync(mkdtempSync(join(tmpdir(),'neo-lsp-actual-'))),deps=realpathSync(resolve('node_modules')),source=join(temp,'original'),candidate=join(temp,'candidate')
 const texts={'src/A.ts':'export const answer = helper();\n','src/B.ts':'export function helper(){ return 42 }\n','tsconfig.json':'{"compilerOptions":{"strict":true,"noEmit":true,"types":[],"module":"esnext","moduleResolution":"bundler"},"include":["src"]}'}
 const write=(dir:string,files:Record<string,string>)=>{mkdirSync(join(dir,'src'),{recursive:true});for(const [k,v] of Object.entries(files))writeFileSync(join(dir,k),v);symlinkSync(deps,join(dir,'node_modules'))}
 try{write(source,texts);const m:ExactSourceManifest={revision,tree,files:Object.entries(texts).map(([path,text])=>({path,sha:blob(text),mode:'100644'}))}
 const compiler=realpathSync(join(deps,'typescript/bin/tsc')),signal=new AbortController().signal
 const baseline=await runLocalNoEmit(source,deps,compiler,signal);assert(baseline?.stdout.includes('error TS2304'))
 const receipt=await qualifyNeoCompilerAction(source,deps,m,{path:'src/A.ts',code:2304,line:1,column:23},signal);assert(receipt);assert.equal(receipt.plan.leaves.length,1);assert.match(receipt.plan.leaves[0].candidate,/import \{ helper \} from ["']\.\/B["']/)
 write(candidate,{...texts,'src/A.ts':receipt.plan.leaves[0].candidate});const check=await runLocalNoEmit(candidate,deps,compiler,signal);assert.equal(check?.code,0);assert.equal(readFileSync(join(source,'src/A.ts'),'utf8'),texts['src/A.ts'])
 const preview=await qualifyLocalCompilerActionCandidate(source,deps,m,{path:'src/A.ts',code:2304,line:1,column:23},signal);assert(preview);assert.equal(preview.status,'whole-project-typechecked-not-published');assert.match(preview.addition,/import \{ helper \}/);assert.equal(readFileSync(join(source,'src/A.ts'),'utf8'),texts['src/A.ts'])
 const diagnostic={schema:'ourstudio.owner-source-diagnostics.v1',revision,tree,files:m.files.length,status:'diagnostics',total:1,diagnostics:[{path:'src/A.ts',line:1,column:23,code:2304,repair:'review'}],compiler:'typescript-noemit',outputDigest:'d'.repeat(64),sourceChanged:false,compilerProposal:preview}
 assert(validSourceDiagnostics(diagnostic));assert(!validSourceDiagnostics({...diagnostic,compilerProposal:{...preview,status:'published'}}));assert(!validSourceDiagnostics({...diagnostic,compilerProposal:{...preview,path:'src/B.ts'}}))
 assert.equal(await qualifyNeoCompilerAction(source,deps,m,{path:'src/A.ts',code:2304,line:1,column:24},signal),null)
 }finally{rmSync(temp,{recursive:true,force:true})}
})
