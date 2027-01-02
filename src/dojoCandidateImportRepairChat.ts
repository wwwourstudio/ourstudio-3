import type {User} from 'firebase/auth'
import type {Site} from './builderData'
import type {SourceModuleGraph} from './sourceModuleGraph'
import type {StoredLeafCandidate} from './ownerDojoTranscript'
import type {SourceLeafEvent} from './runDojoSourceLeafPlan'
import {checkOwnerAdminGraphAccess} from './firebaseOwnerAdminGraph'
/** Existing owner-local compiler deliberately rate-limits requests. One retry waits the full cooldown; cancellation is honored. */
function compilerCooldown(signal:AbortSignal){return new Promise<void>((resolve,reject)=>{if(signal.aborted){reject(Error('Candidate repair cancelled.'));return}const done=()=>{signal.removeEventListener('abort',cancel);resolve()},timer=setTimeout(done,10100),cancel=()=>{clearTimeout(timer);signal.removeEventListener('abort',cancel);reject(Error('Candidate repair cancelled.'))};signal.addEventListener('abort',cancel,{once:true})})}
export async function executeCandidateImportRepairChat(digest:string,user:User,site:Site,graph:SourceModuleGraph,current:()=>boolean,signal:AbortSignal,options:{onLeafEvent?:(e:SourceLeafEvent)=>void;onLeafCandidate?:(r:StoredLeafCandidate)=>void}){
 if(!current()||signal.aborted||!await checkOwnerAdminGraphAccess(user)||!current())throw Error('Protected repair scope unavailable.')
 const [m,guard,port,storeModule,archiveModule]=await Promise.all([import('./runCandidateImportRepair'),import('./graphExecutionAdmission'),import('./ownerSourceCiClient'),import('./matrixGraphDraftStore'),import('./ownerDojoTranscript')]),store=await storeModule.openMatrixDraftStore(user.uid,current,true);let archive:Awaited<ReturnType<typeof archiveModule.openOwnerDojoTranscript>>|undefined
 try{archive=await archiveModule.openOwnerDojoTranscript(user.uid,current);const r=await m.repairGraphBoundFailedCandidate(digest,{owner:user.uid,site,graph,current,signal,readDraft:store.read,archive,admit:guard.admitGraphExecutionClosure,qualify:(c,s)=>port.qualifyOwnerSourceLeaves(user,c,s),waitBeforeCompile:()=>compilerCooldown(signal),onEvent:e=>{if(current())options.onLeafEvent?.(e)}});if(!current()||signal.aborted)throw Error('Candidate repair scope changed.');options.onLeafCandidate?.(r);return r}finally{archive?.close();store.close()}
}
export function candidateImportRepairMessage(r:StoredLeafCandidate){return 'Neo repaired one exact candidate-local import and reassembled the previously reviewed source ranges. '+(r.receipt?.status==='clean'?'The exact repaired candidate passed confined whole-project TypeScript noEmit.':'Compiler diagnostics remain. Automatic repair stopped after one attempt; release blocked.')+' Original failed candidate retained; repair receipt '+r.candidateRepairLink?.receiptDigest+'. Main and public release are unchanged.'}

// Exact read-only observations used before source recipe admission. Caller must
// supply the authorized owner-local diagnostic and encrypted history ports.
import {canonicalJson,sha256} from './releaseProtocol'
import {validDiagnosticBindingRecord,reusableBindingContract} from './matrixGraphCommands'
import {readBrowserSourceSnapshot,readBrowserSourceFile,gitSourceBlob} from './browserSystemSource'
import {admitGraphExecutionClosure,type ReusableGraphOperation} from './graphExecutionAdmission'
import {matrixDraftRows,matrixScope,validateMatrixDraft} from './matrixGraphDraft'
import {compileGraphBoundSourceCandidate} from './graphBoundSourceCompileAdmission'
import {diagnosticRepairIntentFromReceipt,DIAGNOSTIC_REPAIR_TARGET} from './diagnosticRepairOperationDescriptor'
import {CANDIDATE_REPAIR_INPUT,CANDIDATE_REPAIR_TARGET} from './candidateRepairOperationDescriptor'
import {assertCandidateRepairGraphAdmission} from './candidateRepairGraphAdmission'
import {independentlyBindCandidateImport} from './runCandidateImportRepair'
import {assertCurrentCandidateRepairLineage} from './candidateRepairLink'
import {bindSourceDiagnosticRepair,type OwnerSourceDiagnostics,type SourceDiagnostic} from './ownerSourceDiagnostics'
import {ownerCiImportTargets} from './ownerCiImport'
import {sourceFunctionById} from './sourceModuleGraph'
import {leafCandidateIdentity,validLeafCompileReceipt} from './dojoSourceLeafPlan'
const MATCH='ourstudio.source-recipe-descriptor-match.v1',COMPARE='ourstudio.source-candidate-identity-compare.v1'
export const SELECT_BASELINE_RECIPE='ourstudio.select-baseline-import-recipe.v1' as const,SELECT_CANDIDATE_RECIPE='ourstudio.select-candidate-import-recipe.v1' as const
type MatchSchema=typeof MATCH|typeof SELECT_BASELINE_RECIPE|typeof SELECT_CANDIDATE_RECIPE
type MatchTarget=typeof DIAGNOSTIC_REPAIR_TARGET|typeof CANDIDATE_REPAIR_TARGET
type ObserverPin={schema:string;leaf:string;matrixRevision:number;matrixDigest:string;sourceRevision:string;sourceTree:string}
export type SourceRecipeMatchInput=ObserverPin&{schema:MatchSchema;target:MatchTarget;outputDigest:string;diagnostic:SourceDiagnostic;scope:string}|ObserverPin&{schema:MatchSchema;target:typeof CANDIDATE_REPAIR_TARGET;outputDigest:string;diagnostic:SourceDiagnostic;candidateDigest:string}
type CompareInput=ObserverPin&{schema:typeof COMPARE;candidateDigests:string[]}
export type SourceRecipeObservationScope=Omit<Parameters<typeof compileGraphBoundSourceCandidate>[1],'archive'|'qualify'|'signal'>&{
 archive:{loadCandidateByDigest:(digest:string)=>Promise<StoredLeafCandidate|null>}
 // This is an authenticated native receipt reader, never user-supplied receipt JSON.
 readTrustedBaselineDiagnostic?:(signal:AbortSignal)=>Promise<OwnerSourceDiagnostics>
}
const digest64=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v),digest40=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v)
const exactKey=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_:-]{1,128}$/.test(v)
function validPin(v:unknown,schema:string):v is ObserverPin{
 if(!v||typeof v!=='object'||Array.isArray(v))return false
 const x=v as ObserverPin
 return x.schema===schema&&exactKey(x.leaf)&&Number.isSafeInteger(x.matrixRevision)&&x.matrixRevision>=0&&digest64(x.matrixDigest)&&digest40(x.sourceRevision)&&digest40(x.sourceTree)
}
function matchInput(v:unknown):v is SourceRecipeMatchInput{
 if(!validPin(v,MATCH))return false
 const x=v as SourceRecipeMatchInput,d=x.diagnostic,keys=Object.keys(x).sort().join(',')
 if(!digest64(x.outputDigest)||!d||Object.keys(d).sort().join(',')!=='code,column,line,path,repair'||d.code!==2307||d.repair!=='relative-import'||typeof d.path!=='string'||!Number.isSafeInteger(d.line)||d.line<1||!Number.isSafeInteger(d.column)||d.column<1)return false
 return x.target===DIAGNOSTIC_REPAIR_TARGET&&keys==='diagnostic,leaf,matrixDigest,matrixRevision,outputDigest,schema,scope,sourceRevision,sourceTree,target'&&'scope' in x&&typeof x.scope==='string'||x.target===CANDIDATE_REPAIR_TARGET&&keys==='candidateDigest,diagnostic,leaf,matrixDigest,matrixRevision,outputDigest,schema,sourceRevision,sourceTree,target'&&'candidateDigest' in x&&digest64(x.candidateDigest)
}
function compareInput(v:unknown):v is CompareInput{
 if(!validPin(v,COMPARE)||Object.keys(v).sort().join(',')!=='candidateDigests,leaf,matrixDigest,matrixRevision,schema,sourceRevision,sourceTree')return false
 const x=v as CompareInput
 return Array.isArray(x.candidateDigests)&&x.candidateDigests.length>=2&&x.candidateDigests.length<=48&&x.candidateDigests.every(digest64)&&new Set(x.candidateDigests).size===x.candidateDigests.length
}
const denyEffect=async():Promise<never>=>{throw Error('Observation only. No compile or candidate mutation authorized.')}
export function sourceRecipeObservationKernel(ctx:SourceRecipeObservationScope){
 const ports=ctx.sourcePorts??{snapshot:readBrowserSourceSnapshot,file:readBrowserSourceFile}
 const check=(s:AbortSignal)=>{if(!ctx.owner||!ctx.current()||s.aborted)throw Error('Owner or observation scope changed.')}
 async function pin(v:ObserverPin,s:AbortSignal){
  check(s);const draft=await ctx.readDraft();check(s)
  if(!validateMatrixDraft(draft)||draft.revision!==v.matrixRevision||await sha256(JSON.stringify(draft))!==v.matrixDigest||ctx.graph.revision!==v.sourceRevision||ctx.graph.tree!==v.sourceTree)throw Error('Exact current source or Matrix pin unavailable.')
  const r=draft.records.find(n=>n.id===v.leaf),row=matrixDraftRows(draft).find(n=>n[0]===v.leaf),labels:Record<string,string>={[MATCH]:'Match trusted adapter descriptor',[COMPARE]:'Compare candidate identities',[SELECT_BASELINE_RECIPE]:'Select unique baseline import repair',[SELECT_CANDIDATE_RECIPE]:'Select unique candidate import repair'}
  if(!r||!row||!labels[v.schema]||r.label!=='Executable transition v2 - '+labels[v.schema]||r.requires.length!==(v.schema===MATCH||v.schema===COMPARE?0:1)||row[3].length||row[4]||matrixScope(v.leaf,draft)!=='protected'||r.checks.filter(c=>c.startsWith('operation:')).join()!=='operation:'+v.schema)throw Error('Exact atomic observer declaration unavailable.');const contract=reusableBindingContract(v.schema),predecessor=draft.records.find(n=>n.id===r.requires[0]),predOp=predecessor?.checks.filter(x=>x.startsWith('operation:')).map(x=>x.slice(10)).join();if(!contract||JSON.stringify(r.inputs)!==JSON.stringify([contract.inputSchema])||JSON.stringify(r.outputs)!==JSON.stringify([contract.outputSchema])||!r.checks.includes('verifier:'+contract.verifierId)||!validDiagnosticBindingRecord(r,v.schema,predecessor,predOp))throw Error('Exact typed diagnostic observer contract unavailable.')
  const snap=await ports.snapshot(s);check(s);if(snap.revision!==v.sourceRevision||snap.tree!==v.sourceTree)throw Error('Exact current source snapshot differs.')
  return {draft,snap}
 }
 const result=async(v:ObserverPin)=>({schema:v.schema.replace('.v1','-result.v1'),ownerScope:await sha256(ctx.owner),leaf:v.leaf,matrixRevision:v.matrixRevision,matrixDigest:v.matrixDigest,sourceRevision:v.sourceRevision,sourceTree:v.sourceTree,targetQualified:false,targetExecuted:false,sourceChanged:false,graphChanged:false,dispatchAuthorized:false,compileAuthorized:false,publishAuthorized:false})
 async function match(v:SourceRecipeMatchInput,s:AbortSignal){
  const {draft,snap}=await pin(v,s);let input:unknown,evidenceDigest:string
  if(v.target===DIAGNOSTIC_REPAIR_TARGET&&'scope' in v){
   const r=await ctx.readTrustedBaselineDiagnostic?.(s);check(s)
   if(!r||r.revision!==v.sourceRevision||r.tree!==v.sourceTree||r.outputDigest!==v.outputDigest||canonicalJson(r.diagnostics)!==canonicalJson([v.diagnostic]))throw Error('Exact authenticated baseline diagnostic unavailable.')
   const typed=diagnosticRepairIntentFromReceipt(r,v.scope);if(!typed||!r.proposal)throw Error('Unique baseline compiler import recipe unavailable.')
   const p=r.proposal,targets=snap.files.filter(f=>ownerCiImportTargets(p.path,p.proof.after).includes(f.path))
   if(targets.length!==1||targets[0].path!==p.proof.targetPath||targets[0].blob!==p.proof.targetBlob)throw Error('Baseline import target absent or ambiguous.')
   const [file,target]=await Promise.all([ports.file(snap,p.path,s),ports.file(snap,p.proof.targetPath,s)])
   if(file.path!==p.path||file.revision!==snap.revision||file.tree!==snap.tree||file.blob!==p.blob||await gitSourceBlob(file.text)!==file.blob||target.path!==p.proof.targetPath||target.revision!==snap.revision||target.tree!==snap.tree||target.blob!==p.proof.targetBlob||await gitSourceBlob(target.text)!==target.blob)throw Error('Exact baseline repair source bytes unavailable.')
   const edit=await bindSourceDiagnosticRepair(r,v.scope,file),range=edit&&sourceFunctionById(ctx.graph,edit.id)
   if(!edit||!range||range.path!==file.path||range.blob!==file.blob||await sha256(file.text.slice(range.start,range.end))!==range.sha256)throw Error('Exact current audited repair range did not verify.')
   input=typed;evidenceDigest=await sha256(canonicalJson([typed,p,edit.id,await sha256(edit.code)]))
  }else if(v.target===CANDIDATE_REPAIR_TARGET&&'candidateDigest' in v){
   const scope={...ctx,signal:s,archive:{...ctx.archive,saveCandidate:denyEffect},qualify:denyEffect}
   await assertCandidateRepairGraphAdmission(draft,v.candidateDigest,admitGraphExecutionClosure)
   const r=await compileGraphBoundSourceCandidate(v.candidateDigest,scope),receipt=r.receipt
   if(!receipt||receipt.status!=='diagnostics'||r.candidateRepairLink||receipt.outputDigest!==v.outputDigest||canonicalJson(receipt.diagnostics)!==canonicalJson([v.diagnostic]))throw Error('Exact failed current candidate receipt unavailable.')
   const edit=await independentlyBindCandidateImport(r,scope);input={schema:CANDIDATE_REPAIR_INPUT,failedCandidateDigest:v.candidateDigest}
   evidenceDigest=await sha256(canonicalJson([v.candidateDigest,receipt,r.assemblyBinding?.receiptDigest??r.binding?.receiptDigest,edit.edit.id,await sha256(edit.replacement)]))
  }else throw Error('Exact diagnostic origin and fixed recipe target required.')
  const a=admitGraphExecutionClosure(draft,v.target,new Map([[v.target,input]])),descriptor=a.operations[0]
  if(!a.admitted||a.requiredIds.length!==1||a.operations.length!==1||descriptor.leaf!==v.target)throw Error('Exact trusted repair descriptor not admitted.')
  await pin(v,s)
  return {...await result(v),target:v.target,outputDigest:v.outputDigest,evidenceDigest,recipeInput:input,descriptor:{leaf:descriptor.leaf,operationId:descriptor.id,inputSchema:descriptor.inputSchema,outputSchema:descriptor.outputSchema,verifierId:descriptor.verifierId},status:'matched-candidate-recipe-not-dispatched'}
 }
 async function compare(v:CompareInput,s:AbortSignal){
  const {draft,snap}=await pin(v,s),identities=[]
  for(const digest of [...v.candidateDigests].sort()){
   check(s);const r=await ctx.archive.loadCandidateByDigest(digest),b=r?.binding
   if(!r||!b||r.assemblyBinding||r.candidate.edits.length!==1||b.candidateDigest!==digest||await sha256(leafCandidateIdentity(r.candidate))!==digest||b.matrixRevision!==v.matrixRevision||b.matrixDigest!==v.matrixDigest||b.sourceRevision!==v.sourceRevision||b.sourceTree!==v.sourceTree)throw Error('Exact current atomic candidate identity unavailable.')
   await import('./runGraphBoundSourceLeafOperation').then(m=>m.assertSourceLeafGraphBoundCandidateCurrent(r,{...ctx,signal:s,expectedMatrixRevision:v.matrixRevision}))
   if(r.repairBinding){const repair=r.repairBinding,a=admitGraphExecutionClosure(draft,DIAGNOSTIC_REPAIR_TARGET,new Map([[DIAGNOSTIC_REPAIR_TARGET,repair.intent]]));if(!a.admitted||a.operations.length!==1||!await import('./diagnosticRepairGraphReceipt').then(m=>m.verifyDiagnosticRepairGraphBinding(ctx.owner,r,repair)))throw Error('Exact candidate diagnostic binding unavailable.')}
   if(r.candidateRepairLink){await assertCandidateRepairGraphAdmission(draft,r.candidateRepairLink.originalCompiler.candidateDigest,admitGraphExecutionClosure);await assertCurrentCandidateRepairLineage(ctx.owner,r,ctx.archive)}
   const e=r.candidate.edits[0],f=await ports.file(snap,e.path,s)
   if(f.path!==e.path||f.revision!==snap.revision||f.tree!==snap.tree||f.blob!==e.blob||await gitSourceBlob(f.text)!==e.blob||f.text.slice(e.start,e.end)!==r.before[e.id])throw Error('Exact immutable candidate before bytes differ.')
   if(r.receipt&&(!validLeafCompileReceipt(r.receipt)||r.receipt.candidateDigest!==digest||r.receipt.revision!==v.sourceRevision||r.receipt.tree!==v.sourceTree))throw Error('Archived compiler evidence differs from candidate.')
   identities.push({candidateDigest:digest,graphReceiptDigest:b.receiptDigest,sourcePath:e.path,sourceLeaf:e.id,sourceBlob:e.blob,range:[e.start,e.end],beforeSha256:e.beforeSha256,compilerOutputDigest:r.receipt?.outputDigest??null})
  }
  await pin(v,s)
  return {...await result(v),identities,compatibleIdentity:true,rangeDisjointnessChecked:false,assemblyAuthorized:false,status:'same-current-owner-matrix-source-identity-only'}
 }
 const operations:ReusableGraphOperation[]=[
 {id:MATCH,inputSchema:MATCH,outputSchema:MATCH.replace('.v1','-result.v1'),verifierId:MATCH.replace('.v1','-verifier.v1'),validateInput:matchInput,execute:async(v,s)=>{if(!matchInput(v))throw Error('Exact diagnostic recipe input required.');return match(v,s)},verify:async(v,out,s)=>{try{return matchInput(v)&&canonicalJson(out)===canonicalJson(await match(v,s))}catch{return false}}},
 {id:COMPARE,inputSchema:COMPARE,outputSchema:COMPARE.replace('.v1','-result.v1'),verifierId:COMPARE.replace('.v1','-verifier.v1'),validateInput:compareInput,execute:async(v,s)=>{if(!compareInput(v))throw Error('Exact candidate identity set required.');return compare(v,s)},verify:async(v,out,s)=>{try{return compareInput(v)&&canonicalJson(out)===canonicalJson(await compare(v,s))}catch{return false}}}
 ];return {match,compare,operations}
}
export function sourceRecipeObservationOperations(ctx:SourceRecipeObservationScope){return sourceRecipeObservationKernel(ctx).operations}
