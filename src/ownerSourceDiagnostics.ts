import {gitHash} from './protectedSystemProject.ts'
import {validSourceModuleGraph,type SourceModuleGraph} from './sourceModuleGraph.ts'
import {ownerCiImportPath,validOwnerCiImportProof,type OwnerCiImportProof} from './ownerCiImport.ts'
export type SourceDiagnostic={path:string;line:number;column:number;code:number;repair:'relative-import'|'review'}
export type DiagnosticRepairProposal={path:string;blob:string;proof:OwnerCiImportProof;neoReceiptId:string;candidateSha256:string;status:'module-verified-not-published'}
export type CompilerGeneratedProposal={kind:'compiler-generated-import';path:string;blob:string;title:string;addition:string;start:number;candidateSha256:string;graphId:string;compilerSha256:string;status:'whole-project-typechecked-not-published'}
export type OwnerSourceDiagnostics={schema:'ourstudio.owner-source-diagnostics.v1';revision:string;tree:string;files:number;status:'clean'|'diagnostics';total:number;diagnostics:SourceDiagnostic[];compiler:'typescript-noemit';outputDigest:string;sourceChanged:false;proposal?:DiagnosticRepairProposal;compilerProposal?:CompilerGeneratedProposal;moduleGraph?:SourceModuleGraph}
export const sourceDiagnosticPath=(path:unknown):path is string=>typeof path==='string'&&path.length<=220&&/^(?:(?:src|tests|tools|scripts)\/(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(?:tsx?|mjs|js)|(?:server(?:\.render-staging)?|vite\.config)\.ts)$/.test(path)&&!path.split('/').some(p=>/^(?:\.\.?|secrets?|credentials?|private[-_]keys?)$/i.test(p))
const integer=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max
export function validSourceDiagnostics(x:unknown):x is OwnerSourceDiagnostics{
 if(!x||typeof x!=='object'||Array.isArray(x))return false;const r=x as OwnerSourceDiagnostics
 return Object.keys(r).sort().join(',')===('compiler,'+(r.compilerProposal===undefined?'':'compilerProposal,')+'diagnostics,files,'+(r.moduleGraph===undefined?'':'moduleGraph,')+'outputDigest,'+(r.proposal===undefined?'':'proposal,')+'revision,schema,sourceChanged,status,total,tree')&&r.schema==='ourstudio.owner-source-diagnostics.v1'&&gitHash(r.revision)&&gitHash(r.tree)&&integer(r.files,1,3000)&&['clean','diagnostics'].includes(r.status)&&integer(r.total,0,10000)&&Array.isArray(r.diagnostics)&&r.diagnostics.length===Math.min(r.total,12)&&r.diagnostics.every(d=>d&&Object.keys(d).sort().join(',')==='code,column,line,path,repair'&&sourceDiagnosticPath(d.path)&&integer(d.line,1,1_000_000)&&integer(d.column,1,1_000_000)&&integer(d.code,1,99999)&&(d.repair==='review'||d.repair==='relative-import'&&d.code===2307&&ownerCiImportPath(d.path)))&&r.status===(r.total===0?'clean':'diagnostics')&&r.compiler==='typescript-noemit'&&/^[a-f0-9]{64}$/.test(r.outputDigest)&&r.sourceChanged===false&&(r.proposal===undefined||validDiagnosticRepairProposal(r.proposal,r))&&(r.compilerProposal===undefined||r.proposal===undefined&&validCompilerGeneratedProposal(r.compilerProposal,r))&&(r.moduleGraph===undefined||validSourceModuleGraph(r.moduleGraph)&&r.moduleGraph.revision===r.revision&&r.moduleGraph.tree===r.tree)
}
export function validDiagnosticRepairProposal(x:unknown,r:Pick<OwnerSourceDiagnostics,'total'|'diagnostics'>):x is DiagnosticRepairProposal{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join(',')!=='blob,candidateSha256,neoReceiptId,path,proof,status')return false;const p=x as DiagnosticRepairProposal;return r.total===1&&r.diagnostics.length===1&&r.diagnostics[0].path===p.path&&r.diagnostics[0].repair==='relative-import'&&ownerCiImportPath(p.path)&&gitHash(p.blob)&&validOwnerCiImportProof(p.proof,p.path)&&/^[a-f0-9]{64}$/.test(p.neoReceiptId)&&/^[a-f0-9]{64}$/.test(p.candidateSha256)&&p.status==='module-verified-not-published'}
export const isOwnerSourceDiagnosticCommand=(s:string)=>/^(?:please\s+)?(?:audit|check|compile|diagnose|fix|repair)\s+(?:(?:the\s+)?(?:ourstudio\s+)?(?:source(?:\s+code)?|code|typescript|compiler)(?:\s+(?:errors|diagnostics))?|ourstudio(?:'s)?\s+code)[.!]?$/i.test(s.trim())


/** One real compiler-produced import statement, not arbitrary source text. */
export function compilerGeneratedImportSpec(title:unknown,addition:unknown):string|null{
 if(typeof title!=='string'||title.length>200||typeof addition!=='string'||addition.length>512)return null
 const t=/^Add import from "(\.\.?\/[A-Za-z0-9_.\/-]+)"$/.exec(title)
 const a=/^import (?:type )?(.+?)\s+from (['"])(\.\.?\/[A-Za-z0-9_.\/-]+)\2;?\s*$/.exec(addition)
 if(!t||!a||t[1]!==a[3])return null
 const clause=a[1].trim(),ident=/^[A-Za-z_$][\w$]*$/
 if(ident.test(clause))return t[1]
 const braces=clause.indexOf('{');if(braces<0||!clause.endsWith('}'))return null
 const prefix=clause.slice(0,braces).trim()
 if(prefix&&(!prefix.endsWith(',')||!ident.test(prefix.slice(0,-1).trim())))return null
 const members=clause.slice(braces+1,-1).trim().replace(/,$/,'').split(',').map(x=>x.trim())
 if(!members.length||members.some(x=>! /^(?:type )?[A-Za-z_$][\w$]*(?: as [A-Za-z_$][\w$]*)?$/.test(x)))return null
 return t[1]
}
export function validCompilerGeneratedProposal(x:unknown,r:Pick<OwnerSourceDiagnostics,'total'|'diagnostics'>):x is CompilerGeneratedProposal{
 if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join(',')!=='addition,blob,candidateSha256,compilerSha256,graphId,kind,path,start,status,title')return false
 const p=x as CompilerGeneratedProposal
 return r.total===1&&r.diagnostics.length===1&&r.diagnostics[0].code===2304&&r.diagnostics[0].path===p.path&&sourceDiagnosticPath(p.path)&&gitHash(p.blob)&&p.kind==='compiler-generated-import'&&compilerGeneratedImportSpec(p.title,p.addition)!==null&&integer(p.start,0,512000)&&[p.candidateSha256,p.graphId,p.compilerSha256].every(h=>/^[a-f0-9]{64}$/.test(h))&&p.status==='whole-project-typechecked-not-published'
}

/** A structured source scope keeps the protected map's selected branch/leaf
 * identity. A graph record or source inventory entry is not write authority. */
export function parseScopedSourceRepair(text:string):string|null{
 const m=/^(?:fix|compile) source scope: (source-(?:dir|module|function|region|regions|region-group):[A-Za-z0-9_./:-]{1,260})$/i.exec(text.trim());return m?.[1]??null
}
export const isSourceRepairScope=(id:string)=>parseScopedSourceRepair('Fix source scope: '+id)===id
export const wantsAutomaticSourceRepair=(text:string)=>Boolean(parseScopedSourceRepair(text)||/^(?:please\s+)?(?:fix|repair|compile)\b/i.test(text.trim())&&isOwnerSourceDiagnosticCommand(text))
const shaText=async(text:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),n=>n.toString(16).padStart(2,'0')).join('')
/** Admit only the exact single-diagnostic recipe already issued by the
 * authenticated local compiler. A separate worker and whole-candidate noEmit
 * still verify it; the plan alone confers no source publication authority. */
export async function bindSourceDiagnosticRepair(receipt:OwnerSourceDiagnostics,scope:string,file:import('./protectedSystemProject').SourceFile):Promise<{id:string;code:string}|null>{
 if(!validSourceDiagnostics(receipt)||receipt.status!=='diagnostics'||receipt.total!==1||!receipt.moduleGraph||!isSourceRepairScope(scope))return null
 const graph=receipt.moduleGraph,d=receipt.diagnostics[0],p=receipt.proposal??receipt.compilerProposal
 if(!p||p.path!==d.path||file.path!==d.path||file.revision!==receipt.revision||file.tree!==receipt.tree||graph.revision!==receipt.revision||graph.tree!==receipt.tree||file.blob!==p.blob)return null
 const module=graph.files.find(f=>f.path===file.path);if(!module||module.blob!==file.blob||!module.regions?.length||module.sourceLength!==file.text.length)return null
 const lines=file.text.split(/\n/);if(d.line>lines.length||d.column>lines[d.line-1].length+1)return null;const diagnosticOffset=lines.slice(0,d.line-1).reduce((n,l)=>n+l.length+1,0)+d.column-1
 const inRange=(a:{start:number;end:number})=>diagnosticOffset>=a.start&&diagnosticOffset<a.end
 let selected=false
 if(scope==='source-module:'+file.path||scope==='source-dir:.'||scope==='source-regions:'+file.path)selected=true
 else if(scope.startsWith('source-dir:')){const prefix=scope.slice(11);selected=Boolean(prefix&&graph.files.some(f=>f.path.startsWith(prefix+'/'))&&file.path.startsWith(prefix+'/'))}
 else if(scope.startsWith('source-function:'))selected=module.functions.some(fn=>fn.id===scope&&inRange(fn))
 else if(scope.startsWith('source-region:'))selected=module.regions.some(r=>scope==='source-region:'+file.path+':'+r.start&&inRange(r))
 else if(scope.startsWith('source-region-group:')){const tail=scope.slice(('source-region-group:'+file.path+':').length),index=Number(tail);selected=scope.startsWith('source-region-group:'+file.path+':')&&String(index)===tail&&Number.isSafeInteger(index)&&index>=0&&index%100===0&&module.regions.slice(index,index+100).some(inRange)}
 if(!selected)return null
 let start:number,end:number,addition:string
 if(receipt.proposal){const proof=receipt.proposal.proof;if(d.code!==2307||!graph.files.some(f=>f.path===proof.targetPath&&f.blob===proof.targetBlob))return null;start=file.text.indexOf(proof.before);if(start<0||file.text.indexOf(proof.before,start+proof.before.length)!==-1)return null;end=start+proof.before.length;addition=proof.after;if(diagnosticOffset<start||diagnosticOffset>=end)return null}
 else if(receipt.compilerProposal){if(d.code!==2304||!compilerGeneratedImportSpec(receipt.compilerProposal.title,receipt.compilerProposal.addition))return null;start=end=receipt.compilerProposal.start;addition=receipt.compilerProposal.addition;if(start>file.text.length)return null}
 else return null
 const full=file.text.slice(0,start)+addition+file.text.slice(end);if(await shaText(full)!==p.candidateSha256)return null
 // Choose one exact native partition range. Insertions on a boundary use the
 // following range (or final range for EOF); do not synthesize extra edits.
 const region=module.regions.find(r=>r.start<=start&&r.end>=end&&(start<r.end||start===file.text.length));if(!region)return null
 const before=file.text.slice(region.start,region.end);if(await shaText(before)!==region.sha256)return null
 const code=before.slice(0,start-region.start)+addition+before.slice(end-region.start)
 return code.length<=16000&&code!==before?{id:'source-region:'+file.path+':'+region.start,code}:null
}

/** Fixed, privacy-minimized source-audit stage; never an exception or provider body. */
const auditFailureLabels={
 'local-runner-pin':'Local runner revision or dependency link could not be verified.',
 'manifest-read':'The current authorized GitHub revision/tree manifest could not be verified.',
 'snapshot-refresh':'A disposable exact current source snapshot could not be materialized.',
 'source-bytes':'Local source files, modes or hashes do not match the exact manifest.',
 'dependency-lock':'The tracked package lock does not match the approved local dependency lock.',
 'compiler-pin':'The installed TypeScript executable or version does not match the approved lock.',
 'compiler-run':'The confined TypeScript compiler did not return an admissible process result.',
 'compiler-readback':'Exact source bytes could not be reverified after the compiler.',
 'compiler-output':'Compiler output or reported source paths could not be independently validated.',
 'repair-observation':'The optional bound diagnostic observation could not be completed.',
 'source-inventory':'The exact source module graph could not be completely verified.',
 'source-readback':'Exact source bytes could not be reverified after inventory.',
 'manifest-readback':'The authorized GitHub revision/tree could not be reverified after the audit.',
 'receipt-validation':'The final exact source audit receipt could not be validated.',
 'stage-unavailable':'The local runner did not provide a recognized failure stage.',
} as const
export type SourceAuditFailureStage=keyof typeof auditFailureLabels
export type SourceAuditFailure={schema:'ourstudio.source-audit-failure.v1';stage:SourceAuditFailureStage;sourceChanged:false}
export function validSourceAuditFailureStage(x:unknown):x is SourceAuditFailureStage{return typeof x==='string'&&Object.prototype.hasOwnProperty.call(auditFailureLabels,x)}
export function sourceAuditFailureMessage(x:unknown):string|null{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join(',')!=='schema,sourceChanged,stage')return null;const r=x as SourceAuditFailure;return r.schema==='ourstudio.source-audit-failure.v1'&&r.sourceChanged===false&&validSourceAuditFailureStage(r.stage)?'Source audit blocked · '+auditFailureLabels[r.stage]+' No source changed.':null}
