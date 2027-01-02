import {gitSourceBlob} from './browserSystemSource'
import {sha256} from './releaseProtocol'
import {verifySourceInventoryPage,type SourceInventoryIndex,type SourceInventoryPage,type SourceInventoryPageRequest} from './sourceInventoryPageContract'
import type {SourceFile} from './protectedSystemProject'
/** Optional pre-operation verifier: page digest plus every region's exact original UTF-16 cut and immutable Git blob. */
export async function verifySourceInventoryPageBytes(index:SourceInventoryIndex,request:SourceInventoryPageRequest,page:SourceInventoryPage,file:SourceFile){const exact=await verifySourceInventoryPage(index,request,page),f=index.files.find(x=>x.path===request.path);if(!exact||!f||file.path!==f.path||file.revision!==index.revision||file.tree!==index.tree||file.blob!==f.blob||file.text.length!==f.sourceLength||await gitSourceBlob(file.text)!==f.blob)return false;for(const r of exact.records)if(await sha256(file.text.slice(r.start,r.end))!==r.sha256)return false;return true}

/** The request digest associates an opaque user goal with a reviewed exact
 * source selector. This operation observes evidence only; it never infers
 * replacement code, implementation semantics, or release authority. */
import type {ReusableGraphOperation} from './graphExecutionAdmission'
import {canonicalJson} from './releaseProtocol'
import {readBrowserSourceSnapshot,readBrowserSourceFile} from './browserSystemSource'
import type {AssemblyPorts} from './sourceAssemblyFiles'
import {matrixScope,validateMatrixDraft,type MatrixDraft} from './matrixGraphDraft'
import {validSourceModuleGraph,sourceFunctionById,type SourceModuleGraph} from './sourceModuleGraph'
import {allowedSystemSource} from './protectedSystemProject'
export const SOURCE_TARGET_GROUNDING='ourstudio.source-target-grounding.v1'
const GROUND_RESULT='ourstudio.source-target-grounding-result.v1',GROUND_VERIFIER='ourstudio.source-target-grounding-verifier.v1'
type GroundSelector={kind:'leaf';id:string}|{kind:'symbol';name:string;path:string|null}
export type GroundSourceInput={schema:typeof SOURCE_TARGET_GROUNDING;leaf:string;requestDigest:string;revision:string;tree:string;selector:GroundSelector}
type GroundChoice={id:string;name:string;path:string;kind:string;blob:string;start:number;end:number;sha256:string}
type GroundResult={schema:typeof GROUND_RESULT;leaf:string;ownerScope:string;matrixRevision:number;matrixDigest:string;requestDigest:string;revision:string;tree:string;selectorDigest:string;status:'grounded'|'ambiguous'|'missing';total:number;choices:GroundChoice[];next:'review-qualified-recipe-or-declare-missing-capability'|'select-exact-target';sourceChanged:false;workerStarted:false;compileAuthorized:false;publishAuthorized:false}
type GroundPorts={owner:string;current:()=>boolean;authorize:()=>Promise<boolean>;readDraft:()=>Promise<MatrixDraft>;readGraph:()=>SourceModuleGraph|null;source:AssemblyPorts}
const hexGround=(v:unknown,n=64):v is string=>typeof v==='string'&&v.length===n&&/^[a-f0-9]+$/.test(v)
const groundObject=(v:unknown):v is Record<string,unknown>=>Boolean(v&&typeof v==='object'&&!Array.isArray(v))
const groundPath=(v:unknown):v is string=>typeof v==='string'&&/^src\/.+\.tsx?$/.test(v)&&allowedSystemSource(v)
const groundLeaf=(v:unknown):v is string=>typeof v==='string'&&v.length<=260&&/^source-(?:function|region):src\/[^:\r\n]+\.tsx?:\d+$/.test(v)
export function validGroundSourceInput(v:unknown):v is GroundSourceInput{
 if(!groundObject(v)||Object.keys(v).sort().join(',')!=='leaf,requestDigest,revision,schema,selector,tree'||v.schema!==SOURCE_TARGET_GROUNDING||typeof v.leaf!=='string'||!/^matrix-draft-[a-f0-9-]{36}$/.test(v.leaf)||!hexGround(v.requestDigest)||!hexGround(v.revision,40)||!hexGround(v.tree,40)||!groundObject(v.selector))return false
 const s=v.selector;return s.kind==='leaf'?Object.keys(s).sort().join(',')==='id,kind'&&groundLeaf(s.id):s.kind==='symbol'&&Object.keys(s).sort().join(',')==='kind,name,path'&&typeof s.name==='string'&&s.name.length>0&&s.name.length<=120&&s.name.trim()===s.name&&!/[<>\x00-\x1f]/.test(s.name)&&(s.path===null||groundPath(s.path))
}
function groundChoice(path:string,blob:string,n:{id:string;name:string;kind:string;start:number;end:number;sha256:string}):GroundChoice{return {id:n.id,name:n.name,path,kind:n.kind,blob,start:n.start,end:n.end,sha256:n.sha256}}
function groundEligible(f:SourceModuleGraph['files'][number]){return groundPath(f.path)&&f.syntax==='parsed'&&Boolean(f.regions)}
function groundCandidates(g:SourceModuleGraph,s:GroundSelector){
 const found:GroundChoice[]=[]
 for(const f of g.files){if(!groundEligible(f)||s.kind==='symbol'&&s.path!==null&&s.path!==f.path)continue
  for(const n of f.functions)if(s.kind==='symbol'?n.name===s.name:n.id===s.id)found.push(groundChoice(f.path,f.blob,n))
  if(s.kind==='leaf')for(const r of f.regions??[])if('source-region:'+f.path+':'+r.start===s.id)found.push(groundChoice(f.path,f.blob,{...r,id:s.id,name:r.kind+' @'+r.start}))
 }
 return found.sort((a,b)=>a.id.localeCompare(b.id))
}
/** Independent index traversal, checked against exact function/region IDs. */
function verifyGroundCandidates(g:SourceModuleGraph,s:GroundSelector){
 const ids=s.kind==='leaf'?[s.id]:g.files.flatMap(f=>groundEligible(f)&&(s.path===null||f.path===s.path)?f.functions.filter(n=>n.name===s.name).map(n=>n.id):[])
 return ids.flatMap(id=>{const n=sourceFunctionById(g,id),f=n&&g.files.find(f=>f.path===n.path);return n&&f&&groundEligible(f)?[groundChoice(f.path,f.blob,n)]:[]}).sort((a,b)=>a.id.localeCompare(b.id))
}
async function groundPins(p:GroundPorts,v:GroundSourceInput,s:AbortSignal){
 const check=()=>{if(!p.owner||!p.current()||s.aborted)throw Error('Source target grounding cancelled or owner changed.')};check();if(!await p.authorize())throw Error('Protected owner source authority unavailable.');check()
 const draft=await p.readDraft(),graph=p.readGraph(),row=draft.records.find(r=>r.id===v.leaf)
 if(!validateMatrixDraft(draft)||!row||row.label!=='Unfamiliar source v1 - Ground exact source target'||matrixScope(v.leaf,draft)!=='protected'||draft.records.some(r=>r.parent===v.leaf)||row.requires.length||row.inputs.length!==1||row.inputs[0]!==SOURCE_TARGET_GROUNDING||row.outputs.length!==1||row.outputs[0]!==GROUND_RESULT||row.checks.filter(x=>x.startsWith('operation:')).join()!=='operation:'+SOURCE_TARGET_GROUNDING||!row.checks.includes('verifier:'+GROUND_VERIFIER)||!row.checks.includes('effect:read-only-observation')||!validSourceModuleGraph(graph)||!graph.complete||graph.revision!==v.revision||graph.tree!==v.tree)throw Error('Exact protected target or current full source graph unavailable.')
 const matrixDigest=await sha256(JSON.stringify(draft)),snapshot=await p.source.snapshot(s);check();if(snapshot.revision!==v.revision||snapshot.tree!==v.tree)throw Error('Current source changed; re-audit source.')
 // Every eligible module must still agree with the actual immutable source inventory.
 const listed=new Map(snapshot.files.filter(f=>groundPath(f.path)).map(f=>[f.path,f.blob])),tracked=graph.files.filter(f=>groundPath(f.path)),wanted=v.selector.kind==='symbol'?v.selector.path:v.selector.id.split(':')[1];const relevant=tracked.filter(f=>wanted===null||f.path===wanted);if(tracked.length!==listed.size||tracked.some(f=>listed.get(f.path)!==f.blob)||relevant.some(f=>!groundEligible(f)))throw Error('Writable source inventory differs or relevant AST is unavailable.')
 return {draft,graph,matrixDigest,snapshot,check}
}
async function groundUnique(p:GroundPorts,pin:Awaited<ReturnType<typeof groundPins>>,choice:GroundChoice,s:AbortSignal){
 const f=await p.source.file(pin.snapshot,choice.path,s);pin.check();if(f.revision!==pin.snapshot.revision||f.tree!==pin.snapshot.tree||f.path!==choice.path||f.blob!==choice.blob||await gitSourceBlob(f.text)!==choice.blob||choice.end>f.text.length||await sha256(f.text.slice(choice.start,choice.end))!==choice.sha256)throw Error('Exact selected source bytes or range changed.')
}
async function groundRead(p:GroundPorts,v:GroundSourceInput,s:AbortSignal,verify=false):Promise<GroundResult>{
 const pin=await groundPins(p,v,s),found=verify?verifyGroundCandidates(pin.graph,v.selector):groundCandidates(pin.graph,v.selector)
 if(found.length===1)await groundUnique(p,pin,found[0],s)
 const fresh=await groundPins(p,v,s);if(fresh.matrixDigest!==pin.matrixDigest||canonicalJson(verifyGroundCandidates(fresh.graph,v.selector))!==canonicalJson(found))throw Error('Source target or graph changed during readback.')
 const status=found.length===1?'grounded':found.length?'ambiguous':'missing'
 return {schema:GROUND_RESULT,leaf:v.leaf,ownerScope:await sha256(p.owner),matrixRevision:pin.draft.revision,matrixDigest:pin.matrixDigest,requestDigest:v.requestDigest,revision:v.revision,tree:v.tree,selectorDigest:await sha256(canonicalJson(v.selector)),status,total:found.length,choices:found.slice(0,20),next:status==='grounded'?'review-qualified-recipe-or-declare-missing-capability':'select-exact-target',sourceChanged:false,workerStarted:false,compileAuthorized:false,publishAuthorized:false}
}
export function createSourceTargetGroundingOperation(p:GroundPorts):ReusableGraphOperation{
 return {id:SOURCE_TARGET_GROUNDING,inputSchema:SOURCE_TARGET_GROUNDING,outputSchema:GROUND_RESULT,verifierId:GROUND_VERIFIER,validateInput:validGroundSourceInput,execute:async(v,s)=>{if(!validGroundSourceInput(v))throw Error('Exact reviewed source target selector required.');return groundRead(p,v,s)},verify:async(v,out,s)=>{try{return validGroundSourceInput(v)&&canonicalJson(await groundRead(p,v,s,true))===canonicalJson(out)&&p.current()&&!s.aborted}catch{return false}}}
}
export function ownerSourceTargetGroundingOperation(args:{user:import('firebase/auth').User;current:()=>boolean;readDraft:()=>Promise<MatrixDraft>;readGraph:()=>SourceModuleGraph|null}){
 const current=()=>args.current()&&args.user.emailVerified
 return createSourceTargetGroundingOperation({owner:args.user.uid,current,authorize:()=>import('./firebaseOwnerAdminGraph').then(m=>m.checkOwnerAdminGraphAccess(args.user)),readDraft:args.readDraft,readGraph:args.readGraph,source:{snapshot:readBrowserSourceSnapshot,file:readBrowserSourceFile}})
}
