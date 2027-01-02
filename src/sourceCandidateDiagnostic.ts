import {leafCandidateIdentity,validLeafCandidate,validLeafCompileReceipt,type LeafCandidate,type LeafCompileReceipt} from './dojoSourceLeafPlan'
import {browserSourcePath,readBrowserSourceSnapshotAt,readBrowserSourceFile} from './browserSystemSource'
import {sha256} from './releaseProtocol'

export type CandidateDiagnosticSelection={candidate:LeafCandidate;receipt:LeafCompileReceipt;index:number}
export type CandidateDiagnosticExcerpt={path:string;revision:string;tree:string;digest:string;code:number;line:number;column:number;lines:{number:number;text:string}[]}
/** Verify the recorded compiler receipt against the exact candidate, then reconstruct
 * only the requested historical file from its immutable public Git base. */
export async function readCandidateDiagnostic(ownerUid:string,selection:CandidateDiagnosticSelection,signal:AbortSignal,fetcher:typeof fetch=fetch):Promise<CandidateDiagnosticExcerpt>{
 const {candidate,receipt,index}=selection
 if(!ownerUid||!validLeafCandidate(candidate)||!validLeafCompileReceipt(receipt)||receipt.status!=='diagnostics'||!Number.isSafeInteger(index)||index<0||index>=receipt.diagnostics.length||receipt.revision!==candidate.revision||receipt.tree!==candidate.tree||receipt.candidateDigest!==await sha256(leafCandidateIdentity(candidate))||candidate.schema==='ourstudio.source-leaf-candidate.v2'&&candidate.ownerScope!==await sha256(ownerUid))throw Error('Exact candidate diagnostic receipt is unavailable.')
 const diagnostic=receipt.diagnostics[index]
 if(!browserSourcePath(diagnostic.path)||diagnostic.line<1||diagnostic.column<1||signal.aborted)throw Error('Diagnostic file or position is unavailable.')
 const snapshot=await readBrowserSourceSnapshotAt(candidate.revision,candidate.tree,signal,fetcher)
 const file=await readBrowserSourceFile(snapshot,diagnostic.path,signal,fetcher)
 let text=file.text
 for(const edit of candidate.edits.filter(e=>e.path===file.path).sort((a,b)=>b.start-a.start)){
  if(edit.blob!==file.blob||edit.end>file.text.length||await sha256(file.text.slice(edit.start,edit.end))!==edit.beforeSha256)throw Error('Historical candidate source range does not match its receipt.')
  text=text.slice(0,edit.start)+edit.replacement+text.slice(edit.end)
 }
 const lines=text.split(/\r\n|\n|\r/),line=diagnostic.line
 if(signal.aborted||line>lines.length||diagnostic.column>lines[line-1].length+1)throw Error('The reported position could not be verified against this candidate.')
 const start=Math.max(0,line-8),end=Math.min(lines.length,line+7)
 return {path:file.path,revision:candidate.revision,tree:candidate.tree,digest:receipt.candidateDigest,code:diagnostic.code,line,column:diagnostic.column,lines:lines.slice(start,end).map((text,i)=>({number:start+i+1,text}))}
}

/** Exact owner-local diagnostic identity observation. It reads existing compiler
 * evidence, never reruns the compiler, guesses a baseline AST range or qualifies a repair. */
import type {User} from 'firebase/auth'
import type {StoredLeafCandidate} from './ownerDojoTranscript'
import {canonicalJson} from './releaseProtocol'
import {gitHash} from './protectedSystemProject'
import {sourceDiagnosticPath} from './ownerSourceDiagnostics'
import {sourceFunctionById,validSourceModuleGraph,type SourceModuleGraph} from './sourceModuleGraph'
import {validateMatrixDraft,type MatrixDraft} from './matrixGraphDraft'
export const CANDIDATE_DIAGNOSTIC_OBSERVATION='ourstudio.candidate-diagnostic-observation.v1' as const
export type CandidateDiagnosticObservationInput={schema:typeof CANDIDATE_DIAGNOSTIC_OBSERVATION;candidateDigest:string;compilerOutputDigest:string;graphReceiptDigest:string;matrixRevision:number;matrixDigest:string;sourceRevision:string;sourceTree:string;index:number}
export type CandidateDiagnosticObservation={schema:'ourstudio.candidate-diagnostic-observation-result.v1';ownerScope:string;matrixRevision:number;matrixDigest:string;sourceRevision:string;sourceTree:string;candidateDigest:string;graphReceiptDigest:string;compilerOutputDigest:string;compiler:'typescript-noemit';diagnosticId:string;index:number;code:number;path:string;line:number;column:number;repair:'relative-import'|'review';origin:'candidate-relative';sourceModuleId:string;sourceBlob:string;fingerprint:string;targetQualified:false;repairAuthorized:false;sourceChanged:false;publishAuthorized:false}
const observationHex=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
export function validCandidateDiagnosticObservationInput(raw:unknown):raw is CandidateDiagnosticObservationInput{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).sort().join(',')!=='candidateDigest,compilerOutputDigest,graphReceiptDigest,index,matrixDigest,matrixRevision,schema,sourceRevision,sourceTree')return false
 const r=raw as CandidateDiagnosticObservationInput;return r.schema===CANDIDATE_DIAGNOSTIC_OBSERVATION&&[r.candidateDigest,r.compilerOutputDigest,r.graphReceiptDigest,r.matrixDigest].every(observationHex)&&gitHash(r.sourceRevision)&&gitHash(r.sourceTree)&&Number.isSafeInteger(r.matrixRevision)&&r.matrixRevision>=0&&Number.isSafeInteger(r.index)&&r.index>=0&&r.index<12
}
type DiagnosticObservationPort={owner:string;current:()=>boolean;signal:AbortSignal;readDraft:()=>Promise<MatrixDraft>;readGraph:()=>SourceModuleGraph|null;readCandidate:(digest:string)=>Promise<StoredLeafCandidate|null>}
async function exactDiagnosticObservation(input:CandidateDiagnosticObservationInput,ctx:DiagnosticObservationPort):Promise<CandidateDiagnosticObservation>{
 const check=()=>{if(!ctx.owner||!ctx.current()||ctx.signal.aborted)throw Error('Owner diagnostic observation scope changed.')};check();if(!validCandidateDiagnosticObservationInput(input))throw Error('Exact diagnostic identity input required.')
 const draft=await ctx.readDraft(),graph=ctx.readGraph(),record=await ctx.readCandidate(input.candidateDigest);check()
 if(!validateMatrixDraft(draft)||draft.revision!==input.matrixRevision||await sha256(JSON.stringify(draft))!==input.matrixDigest||!graph||!graph.complete||!validSourceModuleGraph(graph)||graph.revision!==input.sourceRevision||graph.tree!==input.sourceTree||!record)throw Error('Current Matrix or source pin, or exact archived candidate unavailable.')
 const {candidate:c,receipt:r}=record,b=record.assemblyBinding??record.binding,ownerScope=await sha256(ctx.owner)
 if(!validLeafCandidate(c)||c.schema==='ourstudio.source-leaf-candidate.v2'&&c.ownerScope!==ownerScope||!r||!validLeafCompileReceipt(r)||r.status!=='diagnostics'||r.candidateDigest!==input.candidateDigest||r.outputDigest!==input.compilerOutputDigest||await sha256(leafCandidateIdentity(c))!==input.candidateDigest||r.revision!==input.sourceRevision||r.tree!==input.sourceTree||c.revision!==r.revision||c.tree!==r.tree||!b||b.ownerScope!==ownerScope||b.matrixRevision!==input.matrixRevision||b.matrixDigest!==input.matrixDigest||b.sourceRevision!==input.sourceRevision||b.sourceTree!==input.sourceTree||b.candidateDigest!==input.candidateDigest||b.receiptDigest!==input.graphReceiptDigest)throw Error('Exact current candidate compiler and graph receipt required.')
 if(record.assemblyBinding?!await import('./sourceAssemblyReceipt').then(m=>m.verifySourceAssemblyBinding(ctx.owner,record,record.assemblyBinding!)):!await import('./sourceLeafGraphOperationReceipt').then(m=>m.verifySourceLeafGraphBinding(ctx.owner,record,record.binding)))throw Error('Independent archived worker and graph receipt verification failed.')
 if(record.repairBinding&&!await import('./diagnosticRepairGraphReceipt').then(m=>m.verifyDiagnosticRepairGraphBinding(ctx.owner,record,record.repairBinding!)))throw Error('Archived diagnostic repair lineage differs.')
 if(record.candidateRepairLink)await import('./candidateRepairLink').then(m=>m.assertCurrentCandidateRepairLineage(ctx.owner,record,{loadCandidateByDigest:ctx.readCandidate}))
 for(const edit of c.edits){const f=sourceFunctionById(graph,edit.id);if(!f||f.path!==edit.path||f.blob!==edit.blob||f.start!==edit.start||f.end!==edit.end||f.sha256!==edit.beforeSha256||await sha256(record.before[edit.id]??'')!==edit.beforeSha256)throw Error('Candidate does not match exact audited source range.')}
 const d=r.diagnostics[input.index],file=d?graph.files.find(f=>f.path===d.path):null
 if(!d||Object.keys(d).sort().join(',')!=='code,column,line,path,repair'||!sourceDiagnosticPath(d.path)||!file||!gitHash(file.blob)||![d.line,d.column,d.code].every(v=>Number.isSafeInteger(v)&&v>0&&v<=1_000_000)||!['review','relative-import'].includes(d.repair)||d.repair==='relative-import'&&d.code!==2307)throw Error('Exact diagnostic index and tracked file unavailable.')
 const body:Omit<CandidateDiagnosticObservation,'fingerprint'>={schema:'ourstudio.candidate-diagnostic-observation-result.v1',ownerScope,matrixRevision:draft.revision,matrixDigest:input.matrixDigest,sourceRevision:graph.revision,sourceTree:graph.tree,candidateDigest:r.candidateDigest,graphReceiptDigest:b.receiptDigest,compilerOutputDigest:r.outputDigest,compiler:'typescript-noemit',diagnosticId:'candidate-diagnostics:'+r.candidateDigest+'/diagnostic/'+input.index,index:input.index,code:d.code,path:d.path,line:d.line,column:d.column,repair:d.repair,origin:'candidate-relative',sourceModuleId:'source-module:'+d.path,sourceBlob:file.blob,targetQualified:false,repairAuthorized:false,sourceChanged:false,publishAuthorized:false}
 check();return {...body,fingerprint:await sha256(canonicalJson(body))}
}
/** Verify against a fresh independent archive/Matrix/source observation; never
 * treat a self-consistent supplied result or digest as evidence. */
export async function verifyCandidateDiagnosticObservation(input:CandidateDiagnosticObservationInput,result:unknown,ctx:DiagnosticObservationPort){try{return canonicalJson(await exactDiagnosticObservation(input,ctx))===canonicalJson(result)&&ctx.current()&&!ctx.signal.aborted}catch{return false}}
export async function observeCandidateDiagnosticIdentity(input:CandidateDiagnosticObservationInput,ctx:DiagnosticObservationPort){const first=await exactDiagnosticObservation(input,ctx);if(!await verifyCandidateDiagnosticObservation(input,first,ctx))throw Error('Diagnostic receipt changed during independent readback.');return first}
/** Protected owner's real browser archive and Matrix read-only ports. The graph
 * originates from the current trusted source audit; input cannot provide a graph. */
export async function observeOwnerCandidateDiagnostic(user:User,input:CandidateDiagnosticObservationInput,readGraph:()=>SourceModuleGraph|null,current:()=>boolean,signal:AbortSignal){
 const [{checkOwnerAdminGraphAccess},{openOwnerDojoTranscript},{openMatrixDraftStore}]=await Promise.all([import('./firebaseOwnerAdminGraph'),import('./ownerDojoTranscript'),import('./matrixGraphDraftStore')]),alive=()=>current()&&!signal.aborted&&user.emailVerified
 if(!alive()||!await checkOwnerAdminGraphAccess(user)||!alive())throw Error('Super Admin diagnostic observation scope unavailable.')
 const archive=await openOwnerDojoTranscript(user.uid,alive,true);let matrix:Awaited<ReturnType<typeof openMatrixDraftStore>>|undefined
 try{matrix=await openMatrixDraftStore(user.uid,alive,true);const result=await observeCandidateDiagnosticIdentity(input,{owner:user.uid,current:alive,signal,readDraft:matrix.read,readGraph,readCandidate:archive.loadCandidateByDigest});if(!alive()||!await checkOwnerAdminGraphAccess(user)||!alive())throw Error('Owner diagnostic observation authorization changed.');return result}finally{matrix?.close();archive.close()}
}

import type {VerifiedAuthoredOperation} from './graphOperationDagPlan'
import type {OwnerSourceDiagnostics,SourceDiagnostic} from './ownerSourceDiagnostics'
import type {SourceRecipeObservationScope} from './dojoCandidateImportRepairChat'
import {DIAGNOSTIC_TRANSITION_OPERATIONS,diagnosticLabels} from './matrixGraphCommands'
export {DIAGNOSTIC_TRANSITION_OPERATIONS,diagnosticLabels} from './matrixGraphCommands'
export type TransitionStage=keyof typeof DIAGNOSTIC_TRANSITION_OPERATIONS
export type TransitionId=typeof DIAGNOSTIC_TRANSITION_OPERATIONS[TransitionStage]
export type DiagnosticSelection={schema:typeof DIAGNOSTIC_TRANSITION_OPERATIONS.normalize;leaf:string;matrixRevision:number;matrixDigest:string;sourceRevision:string;sourceTree:string;outputDigest:string;index:number}&({origin:'baseline'}|{origin:'archived-candidate';candidateDigest:string;graphReceiptDigest:string})
export type NextTransition={schema:TransitionId;leaf:string;priorLeaf:string;priorReceipt:string}
export type DiagnosticIdentity={diagnosticId:string;sourceModuleId:string;sourceBlob:string;diagnostic:SourceDiagnostic;candidateDigest:string|null;graphReceiptDigest:string|null;origin:'baseline'|'archived-candidate';compiler:'typescript-noemit'}
export type RangeObservation={status:'exact-audited-range';id:string;blob:string;start:number;end:number;beforeSha256:string;coordinate:'baseline'|'candidate-replacement'}|{status:'unresolved-range';reason:'position-boundary-or-no-contiguous-native-range'}
export type TransitionResult={schema:string;leaf:string;ownerScope:string;matrixRevision:number;matrixDigest:string;sourceRevision:string;sourceTree:string;selection:DiagnosticSelection;identity:DiagnosticIdentity;stage:TransitionStage;priorReceipt:string|null;range:RangeObservation|null;fingerprint:string|null;recipe:unknown;targetQualified:false;targetExecuted:false;sourceChanged:false;dispatchAuthorized:false;compileAuthorized:false;publishAuthorized:false}
export type TransitionPorts=SourceRecipeObservationScope&{readGraph:()=>SourceModuleGraph|null;readPrior:(leaf:string,digest:string)=>Promise<VerifiedAuthoredOperation|null>;readTrustedBaselineDiagnostic?:(signal:AbortSignal)=>Promise<OwnerSourceDiagnostics>}
const transitionId=(x:unknown):x is string=>typeof x==='string'&&/^matrix-draft-[a-f0-9-]{36}$/.test(x)
export const transitionHash=(x:unknown)=>sha256(JSON.stringify(x))
export function validDiagnosticTransitionSelection(v:unknown):v is DiagnosticSelection{
 if(!v||typeof v!=='object'||Array.isArray(v))return false;const x=v as DiagnosticSelection,k=Object.keys(x).sort().join(',');return x.schema===DIAGNOSTIC_TRANSITION_OPERATIONS.normalize&&transitionId(x.leaf)&&Number.isSafeInteger(x.matrixRevision)&&x.matrixRevision>=0&&observationHex(x.matrixDigest)&&gitHash(x.sourceRevision)&&gitHash(x.sourceTree)&&observationHex(x.outputDigest)&&Number.isSafeInteger(x.index)&&x.index>=0&&x.index<12&&(x.origin==='baseline'&&k==='index,leaf,matrixDigest,matrixRevision,origin,outputDigest,schema,sourceRevision,sourceTree'||x.origin==='archived-candidate'&&k==='candidateDigest,graphReceiptDigest,index,leaf,matrixDigest,matrixRevision,origin,outputDigest,schema,sourceRevision,sourceTree'&&observationHex(x.candidateDigest)&&observationHex(x.graphReceiptDigest))
}
export function validNextTransition(v:unknown,stage:TransitionStage):v is NextTransition{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).sort().join(',')!=='leaf,priorLeaf,priorReceipt,schema')return false;const x=v as NextTransition;return x.schema===DIAGNOSTIC_TRANSITION_OPERATIONS[stage]&&transitionId(x.leaf)&&transitionId(x.priorLeaf)&&x.leaf!==x.priorLeaf&&observationHex(x.priorReceipt)}
export const stageBefore=(stage:TransitionStage):TransitionStage=>stage==='origin'?'normalize':stage==='range'?'origin':stage==='fingerprint'?'range':'fingerprint'
