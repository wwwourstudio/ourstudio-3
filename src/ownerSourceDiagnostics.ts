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
