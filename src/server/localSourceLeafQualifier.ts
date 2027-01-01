import {createHash} from 'node:crypto'
import {join,dirname} from 'node:path'
import {readFileSync,writeFileSync,realpathSync,lstatSync} from 'node:fs'
import {validLeafCandidate,leafCandidateIdentity,validLeafCompileReceipt,type LeafCandidate,type LeafCompileReceipt} from '../dojoSourceLeafPlan.ts'
import {materializeCanonicalSource,verifyExactLocalSource,parseSourceCompilerOutput,runLocalNoEmit,type ExactSourceManifest} from './localSourceDiagnostics.ts'
import {buildExactSourceModuleGraph} from './sourceModuleGraphReader.ts'
import {sourceFunctionById} from '../sourceModuleGraph.ts'
import {sourceSizeIssueForText} from './sourceSizePolicy.mjs'
const sha=(s:string)=>createHash('sha256').update(s).digest('hex')
const blob=(b:Buffer)=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
/** No live writes, Git pushes, command selection or candidate execution.
 * Compile the exact graph-edited candidate in the existing confined Mac compiler. */
export function createLocalSourceLeafQualifier(deps:string,readManifest:()=>Promise<ExactSourceManifest|null>,materialize=materializeCanonicalSource){
 return async(candidate:LeafCandidate,signal:AbortSignal):Promise<LeafCompileReceipt|null>=>{
  if(process.platform!=='darwin'||!validLeafCandidate(candidate)||signal.aborted)return null
  const manifest=await readManifest();if(!manifest||manifest.revision!==candidate.revision||manifest.tree!==candidate.tree||signal.aborted)return null
  const temp=await materialize(manifest,deps,signal);if(!temp)return null
  try{
   if(!verifyExactLocalSource(temp.root,manifest))return null
   const graph=buildExactSourceModuleGraph(temp.root,manifest,signal);if(!graph)return null
   for(const edit of candidate.edits){const exact=sourceFunctionById(graph,edit.id);if(!exact||exact.path!==edit.path||exact.blob!==edit.blob||exact.start!==edit.start||exact.end!==edit.end||exact.sha256!==edit.beforeSha256)return null}
   const lock=readFileSync(join(temp.root,'package-lock.json'));if(!lock.equals(readFileSync(join(dirname(deps),'package-lock.json'))))return null
   const pkg=JSON.parse(lock.toString('utf8')),compiler=JSON.parse(readFileSync(join(deps,'typescript/package.json'),'utf8')),tsc=realpathSync(join(deps,'typescript/bin/tsc'))
   if(pkg.packages?.['node_modules/typescript']?.version!==compiler.version||compiler.bin?.tsc!=='./bin/tsc'||!tsc.startsWith(realpathSync(deps)+'/')||!lstatSync(tsc).isFile())return null
   const changed=new Map<string,string>()
   for(const path of new Set(candidate.edits.map(e=>e.path))){
    const source=manifest.files.find(f=>f.path===path);if(!source)return null
    const bytes=readFileSync(join(temp.root,path)),text=bytes.toString('utf8');if(blob(bytes)!==source.sha||!Buffer.from(text).equals(bytes))return null
    let out=text
    for(const edit of candidate.edits.filter(e=>e.path===path).sort((a,b)=>b.start-a.start)){if(edit.blob!==source.sha||edit.end>text.length||sha(text.slice(edit.start,edit.end))!==edit.beforeSha256||text.slice(edit.start,edit.end)===edit.replacement)return null;out=out.slice(0,edit.start)+edit.replacement+out.slice(edit.end)}
    const sizeIssue=sourceSizeIssueForText(path,text,out);if(sizeIssue){console.warn('SOURCE SIZE ERROR '+sizeIssue);return null}
    const after=Buffer.from(out);if(after.length>512000)return null
    writeFileSync(join(temp.root,path),after);changed.set(path,blob(after))
   }
   const candidateManifest={...manifest,files:manifest.files.map(f=>changed.has(f.path)?{...f,sha:changed.get(f.path)!}:f)}
   if(!verifyExactLocalSource(temp.root,candidateManifest)||signal.aborted)return null
   const result=await runLocalNoEmit(temp.root,deps,tsc,signal);if(!result||signal.aborted||!verifyExactLocalSource(temp.root,candidateManifest))return null
   const parsed=parseSourceCompilerOutput(result.code,result.stdout,result.stderr),current=await readManifest();if(!parsed||!current||current.revision!==manifest.revision||current.tree!==manifest.tree||signal.aborted)return null
   const receipt:LeafCompileReceipt={schema:'ourstudio.source-leaf-compile.v1',revision:manifest.revision,tree:manifest.tree,candidateDigest:sha(leafCandidateIdentity(candidate)),...parsed,outputDigest:sha(result.stdout+'\0'+result.stderr),sourceChanged:false}
   return validLeafCompileReceipt(receipt)?receipt:null
  }catch{return null}finally{temp.close()}
 }
}
