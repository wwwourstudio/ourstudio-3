import {readBrowserSourceSnapshot,readBrowserSourceFile,gitSourceBlob} from './browserSystemSource'
import {sha256} from './releaseProtocol'
import type {LeafCandidate} from './dojoSourceLeafPlan'
import type {AssemblyFileEvidence} from './sourceAssemblyReceipt'
export type AssemblyPorts={snapshot:typeof readBrowserSourceSnapshot;file:typeof readBrowserSourceFile}
/** Build whole-file deterministic bytes from independent original ranges, descending offsets only. */
export async function readSourceAssemblyFiles(candidate:LeafCandidate,before:Record<string,string>,signal:AbortSignal,ports:AssemblyPorts={snapshot:readBrowserSourceSnapshot,file:readBrowserSourceFile}):Promise<AssemblyFileEvidence[]>{
 const snap=await ports.snapshot(signal);if(signal.aborted||snap.revision!==candidate.revision||snap.tree!==candidate.tree)throw Error('Pinned source tree changed. Re-audit assembly.')
 const evidence:AssemblyFileEvidence[]=[]
 for(const path of [...new Set(candidate.edits.map(e=>e.path))]){const listed=snap.files.filter(f=>f.path.toLowerCase()===path.toLowerCase());if(listed.length!==1||listed[0].path!==path)throw Error('Original tracked file path is absent or case ambiguous.')
  const f=await ports.file(snap,path,signal);if(f.path!==path||f.revision!==snap.revision||f.tree!==snap.tree||f.blob!==listed[0].blob||await gitSourceBlob(f.text)!==f.blob)throw Error('Immutable source file differs from the selected source tree.');let text=f.text
  for(const e of candidate.edits.filter(e=>e.path===path).sort((a,b)=>b.start-a.start)){if(e.blob!==f.blob||e.end>f.text.length||f.text.slice(e.start,e.end)!==before[e.id]||await sha256(before[e.id])!==e.beforeSha256)throw Error('Exact source leaf range changed.');text=text.slice(0,e.start)+e.replacement+text.slice(e.end)}
  if(new TextEncoder().encode(text).length>512000||text===f.text)throw Error('Assembled file exceeds source compiler limit or has no change.');evidence.push({path,beforeBlob:f.blob,afterBlob:await gitSourceBlob(text),afterSha256:await sha256(text)})
 }
 if(signal.aborted)throw Error('Assembly cancelled.');return evidence
}
