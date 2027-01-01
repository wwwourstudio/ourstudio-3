import {gitHash} from './protectedSystemProject'
import {isSourceRepairScope,validSourceDiagnostics,type OwnerSourceDiagnostics,type SourceDiagnostic} from './ownerSourceDiagnostics'
import {ownerCiImportPath} from './ownerCiImport'
export const DIAGNOSTIC_REPAIR_TARGET='design-358' as const
export const DIAGNOSTIC_REPAIR_OPERATION='axiom.compiler-import-repair-candidate.v1' as const
export const DIAGNOSTIC_REPAIR_INPUT='ourstudio.compiler-import-repair.v1' as const
export type DiagnosticRepairIntent={schema:typeof DIAGNOSTIC_REPAIR_INPUT;revision:string;tree:string;outputDigest:string;scope:string;diagnostic:SourceDiagnostic}
const hex=(x:unknown)=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
export function validDiagnosticRepairIntent(raw:unknown):raw is DiagnosticRepairIntent{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).sort().join(',')!=='diagnostic,outputDigest,revision,schema,scope,tree')return false
 const r=raw as DiagnosticRepairIntent,d=r.diagnostic
 return r.schema===DIAGNOSTIC_REPAIR_INPUT&&gitHash(r.revision)&&gitHash(r.tree)&&hex(r.outputDigest)&&typeof r.scope==='string'&&isSourceRepairScope(r.scope)&&!!d&&Object.keys(d).sort().join(',')==='code,column,line,path,repair'&&d.code===2307&&d.repair==='relative-import'&&ownerCiImportPath(d.path)&&Number.isSafeInteger(d.line)&&d.line>=1&&d.line<=1e6&&Number.isSafeInteger(d.column)&&d.column>=1&&d.column<=1e6
}
/** Only a unique module-resolution proposal from owner-local diagnostics; TS2304 and other recipes remain separate. */
export function diagnosticRepairIntentFromReceipt(r:OwnerSourceDiagnostics,scope:string):DiagnosticRepairIntent|null{
 if(!validSourceDiagnostics(r)||!r.proposal||!r.moduleGraph||r.total!==1)return null
 const input={schema:DIAGNOSTIC_REPAIR_INPUT,revision:r.revision,tree:r.tree,outputDigest:r.outputDigest,scope,diagnostic:structuredClone(r.diagnostics[0])}
 return validDiagnosticRepairIntent(input)?input:null
}
export const DIAGNOSTIC_REPAIR_DESCRIPTOR={lane:'diagnostic-import-repair',id:DIAGNOSTIC_REPAIR_OPERATION,leaf:DIAGNOSTIC_REPAIR_TARGET,project:'system:ourstudio',label:'Unique compiler-diagnosed relative import repair',input:'Pinned owner-local TS2307 diagnostic, compiler output digest and exact source scope; no replacement code',output:'Independently verified owner-local repair candidate, not a published change',inputSchema:DIAGNOSTIC_REPAIR_INPUT,outputSchema:'ourstudio.graph-bound-import-repair-receipt.v1',verifierId:'axiom.compiler-import-repair-verifier.v1',state:'candidate-only',load:()=>import('./runGraphBoundDiagnosticRepair'),validate:validDiagnosticRepairIntent} as const
