import {createHash} from 'node:crypto'
import {sourceWorkerBinding} from './dojoSourceRunner.ts'
import {planUnresolvedImport} from './dojoImportRepair.ts'
import type {ProtectedSourcePort} from './protectedGitSource.ts'
import type {SourcePromotionPort} from './sourcePromotion.ts'
import {readImportRepairJobResult,readImportRepairQualification,validImportRepairJobRequest,type ImportRepairJobRequest,type ImportRepairJobResult} from '../dojoImportRepairContract.ts'
import type {SourceRepairProgress} from './adminWorkQueue.ts'
import {readSystemProposal} from '../protectedSystemProject.ts'
const active=new WeakSet<ProtectedSourcePort>()
const sha=(text:string)=>createHash('sha256').update(text).digest('hex')
type Outcome={ok:true;result:ImportRepairJobResult}|{ok:false;reason:string}
const stop=(reason:string):Outcome=>({ok:false,reason})
/** A single explicit owner job. The only external write port is the existing
 * independently checked non-force branch + PR adapter. Never merge/deploy. */
export async function runImportRepairJob(port:ProtectedSourcePort,promotion:SourcePromotionPort,owner:string,request:ImportRepairJobRequest,recheck:()=>Promise<boolean>,begin?:(binding:{dojoId:string;neoId:string})=>SourceRepairProgress):Promise<Outcome>{
 if(!validImportRepairJobRequest(request)||active.has(port))return stop('One explicit scoped repair job is required.')
 active.add(port);let pushAttempted=false,progress:SourceRepairProgress|undefined;const fail=(reason:string):Outcome=>{try{progress?.fail(reason)}catch{}return stop(reason)}
 try{
  if(begin)progress=begin(await sourceWorkerBinding(owner));
  if(!await recheck()||!await promotion.canPush(owner,request.revision)||!await recheck())return fail('Current enrolled device and exact repository-write grant required. No write attempted.')
  const project=port.project(),file=port.file(request.revision,request.path);if(!file||project.tree!==request.tree||project.revision!==request.revision)return fail('Pinned source changed; refresh before requesting a repair.')
  const planned=await planUnresolvedImport(port,owner,{action:'repair-import',question:request.question,revision:request.revision,tree:request.tree,path:request.path},neoId=>progress?.dispatch(neoId));if(!planned.ok)return fail(planned.reason)
  progress?.record({kind:'neo-source-leaf',digest:planned.result.result.id,detail:'Compiler confirmed unresolved import at line '+planned.result.evidence.line+'; '+planned.result.change.before+' → '+planned.result.change.after,workerId:planned.result.result.neoId})
  if(!await recheck()||!await promotion.canPush(owner,request.revision)||!await recheck())return fail('Access or repository grant changed before staging. No write attempted.')
  const repair=planned.result,proposal=readSystemProposal(port.stage(owner,repair.change,repair.result),repair.change),staged=proposal&&port.readStaged?.(owner,proposal.id)
  if(!proposal||!staged||staged.receipt.id!==proposal.id||staged.neoReceipt?.id!==repair.result.id||proposal.candidateSha256!==repair.result.afterSha256||sha(staged.candidate)!==proposal.candidateSha256||JSON.stringify(staged.change)!==JSON.stringify(repair.change))return fail('Exact staged repair does not match Neo receipt. No branch write attempted.')
  progress?.record({kind:'staged-source',digest:proposal.id,detail:'Exact staged candidate SHA-256 '+proposal.candidateSha256})
  if(!await recheck()||!await promotion.canPush(owner,request.revision)||!await recheck())return fail('Private proposal staged; access changed before qualification. No branch write attempted.')
  const q=await promotion.qualify(owner,proposal.id)
  if(!readImportRepairQualification(q,proposal))return fail('Whole-project typecheck, tests or build did not qualify. No branch write attempted.')
  progress?.record({kind:'compiler-checks',digest:q.id,detail:'Typecheck, tests and build passed. Candidate commit '+q.commit})
  if(!await recheck()||!await promotion.canPush(owner,request.revision)||!await recheck())return fail('Verified candidate retained privately; access changed before push. No branch write attempted.')
  pushAttempted=true;const push=await promotion.push(owner,q.id,true,recheck)
  if(!push)return fail('Candidate branch or pull request write not confirmed. Do not retry automatically; inspect exact branch readback first.')
  const result:ImportRepairJobResult={schema:'ourstudio.dojo-import-repair-job.v1',repair,proposal,qualification:q,push,status:'candidate-branch-verified',mainChanged:false}
  if(!readImportRepairJobResult(result,project,file))return fail('Candidate branch receipt did not qualify. Do not retry automatically; inspect exact branch readback first.');progress?.record({kind:'candidate-branch',digest:sha(JSON.stringify(push)),detail:'Verified '+push.branch+' · '+push.commit+(push.pullRequestUrl?' · '+push.pullRequestUrl:' · disposable fixture')+'. Main unchanged.'});return {ok:true,result}
 }catch{return fail(pushAttempted?'Candidate branch write outcome unconfirmed. Inspect exact branch before retrying.':'Scoped repair job failed before branch write.')}finally{active.delete(port)}
}
