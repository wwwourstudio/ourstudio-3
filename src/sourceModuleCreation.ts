/** Additive candidate-only protocol. Not accepted by v1/v2 leaf endpoints. */
import {validLeafCandidate,type ExactLeafEdit} from './dojoSourceLeafPlan'
import {gitHash,SYSTEM_PROJECT_REPO} from './protectedSystemProject'

const schema='ourstudio.source-module-creation.v1' as const
const hex=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v)
const keys=(v:unknown,k:string):boolean=>Boolean(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===k)
const enc=new TextEncoder()
export type NewModuleCandidate={
 schema:typeof schema;repository:typeof SYSTEM_PROJECT_REPO;ownerScope:string;revision:string;tree:string
 importer:ExactLeafEdit
 creation:{path:string;content:string;sha256:string;blob:string;mode:'100644';expected:'absent'}
}
export type NewModuleReview={ownerScope:string;revision:string;tree:string;path:string;importerId:string;candidateDigest:string}
/** Narrow first slice: one explicitly reviewed direct child of src/components.
 * No new directory, configuration, declaration file or sensitive name. */
export {newModulePath} from './sourceModuleCreationPath'
import {newModulePath} from './sourceModuleCreationPath'
import {validComponentModelIntent,type ComponentModelIntent} from './componentModelSynthesis'
export function validNewModuleCandidate(raw:unknown):raw is NewModuleCandidate{
 if(!keys(raw,'creation,importer,ownerScope,repository,revision,schema,tree'))return false
 const c=raw as NewModuleCandidate,f=c.creation
 if(c.schema!==schema||c.repository!==SYSTEM_PROJECT_REPO||!hex(c.ownerScope)||!gitHash(c.revision)||!gitHash(c.tree)||!keys(f,'blob,content,expected,mode,path,sha256')||!newModulePath(f.path)||f.mode!=='100644'||f.expected!=='absent'||!gitHash(f.blob)||!hex(f.sha256)||typeof f.content!=='string'||!f.content.trim()||enc.encode(f.content).length>16000||f.content.includes('\0')||f.content.charCodeAt(0)===0xfeff||new TextDecoder('utf-8',{fatal:true}).decode(enc.encode(f.content))!==f.content)return false
 if(!validLeafCandidate({schema:'ourstudio.source-leaf-candidate.v2',repository:c.repository,ownerScope:c.ownerScope,revision:c.revision,tree:c.tree,edits:[c.importer]})||c.importer.path.toLowerCase()===f.path.toLowerCase()||!/^src\/components\/[A-Za-z0-9_-]+\.tsx?$/.test(c.importer.path)||/(?:secret|credential|private|token|auth|security|password|provider|publish|account|key)/i.test(c.importer.path.slice(15))||!c.importer.id.startsWith('source-region:')||new TextDecoder('utf-8',{fatal:true}).decode(enc.encode(c.importer.replacement))!==c.importer.replacement)return false
 return enc.encode(JSON.stringify(c)).length<=60000
}
export const newModuleIdentity=(c:NewModuleCandidate)=>JSON.stringify([c.schema,c.repository,c.ownerScope,c.revision,c.tree,[c.importer.id,c.importer.path,c.importer.blob,c.importer.start,c.importer.end,c.importer.beforeSha256,c.importer.replacement],[c.creation.path,c.creation.expected,c.creation.mode,c.creation.sha256,c.creation.blob,c.creation.content]])
export type NewModuleCompileReceipt={schema:'ourstudio.source-module-creation-compile.v1';revision:string;tree:string;candidateDigest:string;manifestDigest:string;createdPath:string;createdBlob:string;importerPath:string;importerBlob:string;status:'clean'|'diagnostics';total:number;diagnostics:{path:string;line:number;column:number;code:number;repair:'relative-import'|'review'}[];outputDigest:string;sourceChanged:false;publishAuthorized:false}
export type NewModuleIntent={path:string;content:string;importer:{id:string;code:string}}
export function parseNewModuleCommand(text:string):{kind:'prepare';intent:NewModuleIntent}|{kind:'compile';digest:string}|{kind:'synthesize';intent:ComponentModelIntent}|{kind:'invalid'}|null{
 const s=text.trim().replace(/^dojo[,!:]\s*/i,'')
 const typed=s.match(/^synthesize component module:\s*([\s\S]+)$/i)
 if(typed){if(enc.encode(typed[1]).length>20000)return {kind:'invalid'};try{const intent:unknown=JSON.parse(typed[1]);return validComponentModelIntent(intent)?{kind:'synthesize',intent}:{kind:'invalid'}}catch{return {kind:'invalid'}}}
 if(/^synthesize component module\b/i.test(s))return {kind:'invalid'}
 const compile=s.match(/^compile source module:\s*([a-f0-9]{64})$/i)
 if(compile)return {kind:'compile',digest:compile[1].toLowerCase()}
 if(/^compile source module\b/i.test(s))return {kind:'invalid'}
 const match=s.match(/^create source module:\s*([\s\S]+)$/i)
 if(!match)return /^create source module\b/i.test(s)?{kind:'invalid'}:null
 try{const x=JSON.parse(match[1]) as NewModuleIntent
 if(!keys(x,'content,importer,path')||!newModulePath(x.path)||typeof x.content!=='string'||!x.content.trim()||enc.encode(x.content).length>16000||!keys(x.importer,'code,id')||typeof x.importer.id!=='string'||!/^source-region:src\/components\/[A-Za-z0-9_-]+\.tsx?:[0-9]+$/.test(x.importer.id)||typeof x.importer.code!=='string'||x.importer.code.length>16000||enc.encode(JSON.stringify(x)).length>45000)return {kind:'invalid'}
 return {kind:'prepare',intent:x}
 }catch{return {kind:'invalid'}}
}
export function validNewModuleReceipt(x:unknown,c:NewModuleCandidate,digest:string):x is NewModuleCompileReceipt{
 if(!x||typeof x!=='object')return false
 const r=x as NewModuleCompileReceipt
 return r.schema==='ourstudio.source-module-creation-compile.v1'&&r.revision===c.revision&&r.tree===c.tree&&r.candidateDigest===digest&&hex(r.manifestDigest)&&r.createdPath===c.creation.path&&r.createdBlob===c.creation.blob&&r.importerPath===c.importer.path&&gitHash(r.importerBlob)&&hex(r.outputDigest)&&r.sourceChanged===false&&r.publishAuthorized===false&&Number.isSafeInteger(r.total)&&r.total>=0&&r.total<=10000&&r.status===(r.total===0?'clean':'diagnostics')&&Array.isArray(r.diagnostics)&&r.diagnostics.length===Math.min(12,r.total)&&r.diagnostics.every(d=>d&&typeof d.path==='string'&&Number.isSafeInteger(d.line)&&Number.isSafeInteger(d.column)&&Number.isSafeInteger(d.code)&&['relative-import','review'].includes(d.repair))
}

import {parseGraphOperationRequest} from './graphOperationCatalog'
export const parseModuleOrGraphOperationCommand=(text:string)=>parseGraphOperationRequest(text)??parseNewModuleCommand(text)
