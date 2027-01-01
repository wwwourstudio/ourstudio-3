import {readBrowserSourceSnapshot,readBrowserSourceFile,gitSourceBlob} from './browserSystemSource'
import {compileGraphBoundSourceCandidate} from './graphBoundSourceCompileAdmission'
import {bindSourceLabelRequest,validSourceLabelRequest,type SourceLabelRequest} from './dojoSourceLabelRequest'
import {ownerCiClassRecipe,ownerCiStaticRecipe,ownerCiRequestIdentity} from './ownerSourceCi'
import {applyScopedSourceChange,type SourceFile} from './protectedSystemProject'
import {canonicalJson,sha256} from './releaseProtocol'
import type {OwnerCiRun} from './server/githubOwnerCi'

/** Deliberately bounded bridge. Existing CI accepts inert literals, not arbitrary source code.
 * Require equality of the *entire* independently reconstructed file, not just the changed token. */
export function exactGraphHandoffRecipe(file:SourceFile,after:string):SourceLabelRequest|null{
 if(file.text===after||new TextEncoder().encode(after).length>512000)return null
 let a=0,b=0;while(a<file.text.length&&a<after.length&&file.text[a]===after[a])a++
 while(b<file.text.length-a&&b<after.length-a&&file.text[file.text.length-1-b]===after[after.length-1-b])b++
 const end=file.text.length-b,delta=after.length-file.text.length,found:SourceLabelRequest[]=[]
 const test=(start:number,old:string,left:string,right:string,kind?:'className')=>{
  if(start+left.length>a||start+left.length+old.length<end)return
  const value=after.slice(start+left.length,start+left.length+old.length+delta)
  if(after.slice(start,start+left.length)!==left||after.slice(start+left.length+value.length,start+left.length+value.length+right.length)!==right)return
  const request={path:file.path,before:old,after:value,...(kind?{kind}:{})}
  if(!validSourceLabelRequest(request))return
  const bound=bindSourceLabelRequest(file,request);if(bound&&applyScopedSourceChange(file.text,bound)===after)found.push(request)
 }
 for(const m of file.text.matchAll(/>([^<>\r\n]{1,100})</g))test(m.index,m[1],'>','<')
 for(const m of file.text.matchAll(/(aria-label|title|className)="([^"\r\n]{1,220})"/g))test(m.index,m[2],m[1]+'="','"',m[1]==='className'?'className':undefined)
 return found.length===1?found[0]:null
}
type Scope=Parameters<typeof compileGraphBoundSourceCandidate>[1]
export type GraphSourceHandoffReview={schema:'ourstudio.graph-source-handoff.v1';ownerScope:string;candidateDigest:string;graphReceiptDigest:string;compilerOutputDigest:string;matrixRevision:number;matrixDigest:string;sourceRevision:string;sourceTree:string;sourceBlob:string;afterFileDigest:string;request:SourceLabelRequest;requestId:string;productionAuthorized:false;reviewDigest:string}
type HandoffScope=Omit<Scope,'qualify'>
const ensure=(ctx:HandoffScope)=>{if(!ctx.current()||ctx.signal.aborted)throw Error('Owner or review scope changed. No branch requested.')}
export async function reviewGraphSourceHandoff(digest:string,ctx:HandoffScope):Promise<GraphSourceHandoffReview>{
 ensure(ctx);const stored=await ctx.archive.loadCandidateByDigest(digest)
 if(!stored?.binding||stored.assemblyBinding||stored.repairBinding||stored.candidateRepairLink||stored.candidate.edits.length!==1||stored.receipt?.status!=='clean'||stored.receipt.candidateDigest!==digest)throw Error('One current graph-bound source leaf with a clean compiler receipt required.')
 const record=await compileGraphBoundSourceCandidate(digest,{...ctx,qualify:async()=>{throw Error('Clean archived compiler evidence disappeared.')}})
 const b=record.binding!,r=record.receipt!,e=record.candidate.edits[0]
 if(r.status!=='clean'||r.outputDigest!==stored.receipt.outputDigest||b.receiptDigest!==stored.binding.receiptDigest)throw Error('The compiler or graph receipt changed.')
 const ports=ctx.sourcePorts??{snapshot:readBrowserSourceSnapshot,file:readBrowserSourceFile},snap=await ports.snapshot(ctx.signal),file=await ports.file(snap,e.path,ctx.signal)
 if(snap.revision!==b.sourceRevision||snap.tree!==b.sourceTree||file.revision!==snap.revision||file.tree!==snap.tree||file.path!==e.path||file.blob!==e.blob||await gitSourceBlob(file.text)!==e.blob||file.text.slice(e.start,e.end)!==record.before[e.id])throw Error('Exact reviewed source changed.')
 const after=file.text.slice(0,e.start)+e.replacement+file.text.slice(e.end),request=exactGraphHandoffRecipe(file,after)
 if(!request)throw Error('No qualified GitHub CI recipe can reproduce this entire source replacement. Arbitrary source leaf publication remains unavailable.')
 const latest=await ctx.readDraft();if(latest.revision!==b.matrixRevision||await sha256(JSON.stringify(latest))!==b.matrixDigest)throw Error('Matrix changed during handoff review.');ensure(ctx)
 const requestId=await sha256(ownerCiRequestIdentity({recipe:request.kind==='className'?ownerCiClassRecipe:ownerCiStaticRecipe,label:request,base:b.sourceRevision,candidateBranch:true}))
 const body={schema:'ourstudio.graph-source-handoff.v1' as const,ownerScope:b.ownerScope,candidateDigest:digest,graphReceiptDigest:b.receiptDigest,compilerOutputDigest:r.outputDigest,matrixRevision:b.matrixRevision,matrixDigest:b.matrixDigest,sourceRevision:b.sourceRevision,sourceTree:b.sourceTree,sourceBlob:e.blob,afterFileDigest:await sha256(after),request,requestId,productionAuthorized:false as const}
 ensure(ctx);return {...body,reviewDigest:await sha256(canonicalJson(body))}
}
export async function confirmGraphSourceHandoff(review:GraphSourceHandoffReview,ctx:HandoffScope,dispatch:(review:GraphSourceHandoffReview)=>Promise<OwnerCiRun|null>){
 const fresh=await reviewGraphSourceHandoff(review.candidateDigest,ctx)
 if(canonicalJson(fresh)!==canonicalJson(review))throw Error('Exact owner-reviewed handoff changed. No branch requested.')
 ensure(ctx);const run=await dispatch(fresh);ensure(ctx)
 if(!run||run.requestId!==fresh.requestId||run.base!==fresh.sourceRevision||run.candidateBranch!==true||canonicalJson(run.label)!==canonicalJson(fresh.request))throw Error('Candidate branch request not confirmed. Check existing progress; do not retry automatically.')
 return run
}
