import {allowedSystemSource,gitHash,validSourceChange,type SourceChange,type SystemFile,type SourceFile,type SystemProject} from './protectedSystemProject'
import {readDojoSourceReceipt,type DojoSourceReceipt} from './dojoSourceContract'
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
