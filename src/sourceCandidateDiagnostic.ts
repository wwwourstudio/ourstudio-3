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
