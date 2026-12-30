import {allowedSystemSource,gitHash,validSourceChange,type SourceChange,type SystemFile,type SourceFile,type SystemProject} from './protectedSystemProject.ts'
import {readDojoSourceReceipt,type DojoSourceReceipt} from './dojoSourceContract.ts'
export type ImportRepairRequest={action:'repair-import';question:string;revision:string;tree:string;path:string}
export type ImportRepairEvidence={compiler:'esbuild-module-resolution';diagnostic:string;line:number;column:number;target:SystemFile;resolution:'verified-tracked-module'}
export type ImportRepairResult={schema:'ourstudio.dojo-import-repair.v1';change:SourceChange;evidence:ImportRepairEvidence;result:DojoSourceReceipt}
const keys=(x:unknown,k:string)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k
export function validImportRepairRequest(x:unknown):x is ImportRepairRequest{
 if(!keys(x,'action,path,question,revision,tree'))return false
 const r=x as ImportRepairRequest
 return r.action==='repair-import'&&typeof r.question==='string'&&r.question.length<=80&&/^(?:please\s+)?fix\s+(?:(?:the\s+|this\s+)?unresolved\s+import|this)[.!?]?$/i.test(r.question.trim())&&gitHash(r.revision)&&gitHash(r.tree)&&allowedSystemSource(r.path)&&/\.tsx?$/.test(r.path)
}
export function readImportRepairResult(x:unknown,project:SystemProject,file:SourceFile):ImportRepairResult|null{
 if(!keys(x,'change,evidence,result,schema'))return null;const r=x as ImportRepairResult,e=r.evidence,c=r.change
 if(r.schema!=='ourstudio.dojo-import-repair.v1'||!validSourceChange(c)||c.revision!==project.revision||c.tree!==project.tree||c.path!==file.path||c.blob!==file.blob||!keys(e,'column,compiler,diagnostic,line,resolution,target')||e.compiler!=='esbuild-module-resolution'||e.resolution!=='verified-tracked-module'||!Number.isSafeInteger(e.line)||e.line<1||!Number.isSafeInteger(e.column)||e.column<0||!keys(e.target,'blob,path')||!allowedSystemSource(e.target.path)||!/\.tsx?$/.test(e.target.path)||!gitHash(e.target.blob)||e.target.path===c.path||!project.files.some(f=>f.path===e.target.path&&f.blob===e.target.blob)||!/^(?:'[^'\r\n]+'|"[^"\r\n]+")$/.test(c.before)||e.diagnostic!=='Could not resolve '+JSON.stringify(c.before.slice(1,-1))||!readDojoSourceReceipt(r.result,c))return null
 return r
}

import {readSystemProposal,type SourceProposal} from './protectedSystemProject.ts'
import type {SourceQualification,SourcePushReceipt} from './server/sourcePromotion.ts'
export type ImportRepairJobRequest=Omit<ImportRepairRequest,'action'>&{action:'repair-import-job';explicit:true}
export type ImportRepairJobResult={schema:'ourstudio.dojo-import-repair-job.v1';repair:ImportRepairResult;proposal:SourceProposal;qualification:SourceQualification;push:SourcePushReceipt;status:'candidate-branch-verified';mainChanged:false}
const sha=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
export function validImportRepairJobRequest(x:unknown):x is ImportRepairJobRequest{
 if(!keys(x,'action,explicit,path,question,revision,tree'))return false;const r=x as ImportRepairJobRequest
 return r.action==='repair-import-job'&&r.explicit===true&&validImportRepairRequest({action:'repair-import',question:r.question,revision:r.revision,tree:r.tree,path:r.path})
}
export function readImportRepairQualification(q:unknown,proposal:SourceProposal):q is SourceQualification{
 if(!q||typeof q!=='object')return false;const x=q as SourceQualification
 return x.schema==='ourstudio.source-qualification.v1'&&x.proposalId===proposal.id&&sha(x.id)&&x.base===proposal.revision&&x.path===proposal.path&&x.candidateSha256===proposal.candidateSha256&&gitHash(x.commit)&&x.commit!==x.base&&gitHash(x.tree)&&sha(x.bundleSha256)&&x.status==='verified-not-pushed'&&x.branch==='dojo/source-'+proposal.id.slice(0,32)&&Array.isArray(x.checks)&&x.checks.map(c=>c.name).join(',')==='typecheck,tests,build'&&x.checks.every(c=>c.passed===true&&sha(c.outputSha256))
}
export function readImportRepairJobResult(x:unknown,project:SystemProject,file:SourceFile):ImportRepairJobResult|null{
 if(!keys(x,'mainChanged,proposal,push,qualification,repair,schema,status'))return null
 const j=x as ImportRepairJobResult,r=readImportRepairResult(j.repair,project,file),proposal=r&&readSystemProposal(j.proposal,r.change),q=j.qualification,p=j.push
 if(j.schema!=='ourstudio.dojo-import-repair-job.v1'||j.status!=='candidate-branch-verified'||j.mainChanged!==false||!r||!proposal||proposal.candidateSha256!==r.result.afterSha256||!readImportRepairQualification(q,proposal)||!p||p.repository!==project.repository||p.branch!==q.branch||p.base!==q.base||p.commit!==q.commit||!(project.mode==='fixture'?p.status==='fixture-branch-pushed-no-pr'&&p.pullRequestUrl===null:p.status==='branch-pushed-pr-opened'&&typeof p.pullRequestUrl==='string'&&/^https:\/\/github\.com\/wwwourstudio\/ourstudio-3\/pull\/[1-9][0-9]*$/.test(p.pullRequestUrl)))return null
 return j
}
