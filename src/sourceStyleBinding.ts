import {digestSource,gitSourceBlob} from './browserSystemSource'
import {validSourceStyleReceipt,type SourceStyleQuery} from './sourceStyleSynthesis'
import type {SourceModuleGraph} from './sourceModuleGraph'
import type {SourceFile} from './protectedSystemProject'
const sha=(s:string)=>digestSource('SHA-256',new TextEncoder().encode(s))
export async function bindSourceStyle(q:SourceStyleQuery,raw:unknown,file:SourceFile,graph:SourceModuleGraph,owner:string){
 if(!validSourceStyleReceipt(raw,q)||raw.ownerScope!==await sha(owner)||file.path!==q.path||file.revision!==q.revision||file.tree!==q.tree||graph.revision!==q.revision||graph.tree!==q.tree||file.blob!==raw.blob||await gitSourceBlob(file.text)!==raw.blob||await sha(file.text)!==raw.sourceSha256)return null
 const marker=q.attribute+'="'+q.value+'"',before='className="'+raw.before+'"',after='className="'+raw.after+'"',opening=file.text.slice(raw.openingStart,raw.openingEnd)
 if(file.text.split(marker).length!==2||!opening.includes(marker)||!opening.startsWith('<')||!opening.endsWith('>')||opening.split(before).length!==2||file.text.slice(raw.classStart,raw.classEnd)!==before)return null
 const source=graph.files.find(f=>f.path===q.path&&f.blob===file.blob),ranges=source?.regions?.filter(r=>r.start<=raw.classStart&&r.end>=raw.classEnd)
 if(ranges?.length!==1)return null
 const r=ranges[0],part=file.text.slice(r.start,r.end);if(await sha(part)!==r.sha256)return null
 const code=part.slice(0,raw.classStart-r.start)+after+part.slice(raw.classEnd-r.start)
 if(await sha(file.text.slice(0,r.start)+code+file.text.slice(r.end))!==raw.candidateSha256)return null
 return {id:'source-region:'+q.path+':'+r.start,code,before:raw.before,after:raw.after}
}
