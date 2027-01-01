import {API,ScriptKind} from 'typescript/sync'
import {SyntaxKind,type Node,type JsxAttribute} from 'typescript/ast'
import {transformSync} from 'esbuild'
import {basename,join,resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fontTokenDelta,validSourceStyleQuery,type SourceStyleQuery,type SourceStyleReceipt} from '../sourceStyleSynthesis.ts'
import type {ExactSourceManifest} from './localSourceDiagnostics.ts'
const sha=(s:string)=>createHash('sha256').update(s).digest('hex')
const blob=(s:string)=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex')
function locate(text:string,q:SourceStyleQuery){
 if(text.split(q.attribute+'="'+q.value+'"').length!==2)return null
 const api=new API();try{transformSync(text,{loader:'tsx',sourcefile:q.path,sourcemap:false});const lease=api.createSourceFile(resolve(q.path),text,{scriptKind:ScriptKind.TSX});try{
 const file=lease.sourceFile,matches:{openingStart:number;openingEnd:number;classStart:number;classEnd:number;before:string}[]=[]
 function walk(n:Node){
 if(n.kind===SyntaxKind.JsxOpeningElement||n.kind===SyntaxKind.JsxSelfClosingElement){
 const opening=n as Node&{tagName:Node;attributes:{properties:readonly Node[]}}
 const attrs=opening.attributes.properties
 if(/^[a-z][a-z0-9]*$/.test(opening.tagName.getText(file))&&attrs.every(a=>a.kind===SyntaxKind.JsxAttribute)){
 const prop=(name:string)=>attrs.filter(a=>(a as JsxAttribute).name.getText(file)===name) as JsxAttribute[]
 const sels=prop(q.attribute),classes=prop('className'),s=sels[0],c=classes[0]
 if(sels.length===1&&classes.length===1&&s.initializer?.kind===SyntaxKind.StringLiteral&&s.initializer.text===q.value&&c.initializer?.kind===SyntaxKind.StringLiteral&&c.getText(file)==='className="'+c.initializer.text+'"')matches.push({openingStart:n.getStart(file),openingEnd:n.end,classStart:c.getStart(file),classEnd:c.end,before:c.initializer.text})
 }
 }for(const child of n.childrenIter())walk(child)
 }walk(file);return matches.length===1?matches[0]:null
 }finally{lease.dispose()}}catch{return null}finally{api.close()}
}
export function deriveSourceStyle(text:string,q:SourceStyleQuery,owner:string):SourceStyleReceipt|null{
 if(!validSourceStyleQuery(q)||text.length>512000||!owner)return null
 const hit=locate(text,q),after=hit&&fontTokenDelta(hit.before,q.fontSize);if(!hit||!after)return null
 const candidate=text.slice(0,hit.classStart)+'className="'+after+'"'+text.slice(hit.classEnd),again=locate(candidate,q)
 if(!again||again.before!==after||again.openingStart!==hit.openingStart||again.classStart!==hit.classStart)return null
 return {schema:'ourstudio.source-style-synthesis.v1',query:q,ownerScope:sha(owner),blob:blob(text),...hit,after,sourceSha256:sha(text),candidateSha256:sha(candidate),sourceChanged:false}
}
export function createLocalSourceStyleSynthesizer(root:string,deps:string,readManifest:()=>Promise<ExactSourceManifest|null>,owner:string,refresh?:typeof import('./localSourceDiagnostics.ts').materializeCanonicalSource){
 return async(q:SourceStyleQuery,signal:AbortSignal)=>{if(!validSourceStyleQuery(q)||signal.aborted)return null
 const {verifyExactLocalSource,materializeCanonicalSource}=await import('./localSourceDiagnostics.ts');const m=await readManifest();if(!m||m.revision!==q.revision||m.tree!==q.tree||signal.aborted)return null
 let snapshot:{root:string;close:()=>void}|null=null
 try{if(basename(root)!==m.revision){snapshot=await (refresh??materializeCanonicalSource)(m,deps,signal);if(!snapshot)return null}
 const source=snapshot?.root??root,f=m.files.find(x=>x.path===q.path);if(!f||!verifyExactLocalSource(source,m))return null
 const bytes=readFileSync(join(source,q.path)),text=bytes.toString('utf8');if(bytes.length>512000||!Buffer.from(text).equals(bytes))return null
 const result=deriveSourceStyle(text,q,owner);if(!result||result.blob!==f.sha||signal.aborted||!verifyExactLocalSource(source,m))return null
 const again=await readManifest();return !signal.aborted&&again?.revision===m.revision&&again.tree===m.tree?result:null
 }finally{snapshot?.close()}}
}
