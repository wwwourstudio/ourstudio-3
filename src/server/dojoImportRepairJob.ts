import {createHash} from 'node:crypto'
import {planUnresolvedImport} from './dojoImportRepair.ts'
import type {ProtectedSourcePort} from './protectedGitSource.ts'
import type {SourcePromotionPort} from './sourcePromotion.ts'
import {readImportRepairJobResult,readImportRepairQualification,validImportRepairJobRequest,type ImportRepairJobRequest,type ImportRepairJobResult} from '../dojoImportRepairContract.ts'
import {readSystemProposal} from '../protectedSystemProject.ts'
const active=new WeakSet<ProtectedSourcePort>()
const sha=(text:string)=>createHash('sha256').update(text).digest('hex')
type Outcome={ok:true;result:ImportRepairJobResult}|{ok:false;reason:string}
const stop=(reason:string):Outcome=>({ok:false,reason})
/** A single explicit owner job. The only external write port is the existing
 * independently checked non-force branch + PR adapter. Never merge/deploy. */
export async function runImportRepairJob(port:ProtectedSourcePort,promotion:SourcePromotionPort,owner:string,request:ImportRepairJobRequest,recheck:()=>Promise<boolean>):Promise<Outcome>{
 if(!validImportRepairJobRequest(request)||active.has(port))return stop('One explicit scoped repair job is required.')
 active.add(port);let pushAttempted=false
 try{
  if(!await recheck()||!await promotion.canPush(owner,request.revision)||!await recheck())return stop('Current enrolled device and exact repository-write grant required. No write attempted.')
  const project=port.project(),file=port.file(request.revision,request.path);if(!file||project.tree!==request.tree||project.revision!==request.revision)return stop('Pinned source changed; refresh before requesting a repair.')
  const planned=await planUnresolvedImport(port,owner,{action:'repair-import',question:request.question,revision:request.revision,tree:request.tree,path:request.path});if(!planned.ok)return stop(planned.reason)
  if(!await recheck()||!await promotion.canPush(owner,request.revision)||!await recheck())return stop('Access or repository grant changed before staging. No write attempted.')
  const repair=planned.result,proposal=readSystemProposal(port.stage(owner,repair.change,repair.result),repair.change),staged=proposal&&port.readStaged?.(owner,proposal.id)
  if(!proposal||!staged||staged.receipt.id!==proposal.id||staged.neoReceipt?.id!==repair.result.id||proposal.candidateSha256!==repair.result.afterSha256||sha(staged.candidate)!==proposal.candidateSha256||JSON.stringify(staged.change)!==JSON.stringify(repair.change))return stop('Exact staged repair does not match Neo receipt. No branch write attempted.')
  if(!await recheck()||!await promotion.canPush(owner,request.revision)||!await recheck())return stop('Private proposal staged; access changed before qualification. No branch write attempted.')
  const q=await promotion.qualify(owner,proposal.id)
  if(!readImportRepairQualification(q,proposal))return stop('Whole-project typecheck, tests or build did not qualify. No branch write attempted.')
  if(!await recheck()||!await promotion.canPush(owner,request.revision)||!await recheck())return stop('Verified candidate retained privately; access changed before push. No branch write attempted.')
  pushAttempted=true;const push=await promotion.push(owner,q.id,true,recheck)
  if(!push)return stop('Candidate branch or pull request write not confirmed. Do not retry automatically; inspect exact branch readback first.')
  const result:ImportRepairJobResult={schema:'ourstudio.dojo-import-repair-job.v1',repair,proposal,qualification:q,push,status:'candidate-branch-verified',mainChanged:false}
  return readImportRepairJobResult(result,project,file)?{ok:true,result}:stop('Candidate branch receipt did not qualify. Do not retry automatically; inspect exact branch readback first.')
 }catch{return stop(pushAttempted?'Candidate branch write outcome unconfirmed. Inspect exact branch before retrying.':'Scoped repair job failed before branch write.')}finally{active.delete(port)}
}
