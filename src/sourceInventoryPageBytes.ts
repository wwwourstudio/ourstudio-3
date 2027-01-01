import {gitSourceBlob} from './browserSystemSource'
import {sha256} from './releaseProtocol'
import {verifySourceInventoryPage,type SourceInventoryIndex,type SourceInventoryPage,type SourceInventoryPageRequest} from './sourceInventoryPageContract'
import type {SourceFile} from './protectedSystemProject'
/** Optional pre-operation verifier: page digest plus every region's exact original UTF-16 cut and immutable Git blob. */
export async function verifySourceInventoryPageBytes(index:SourceInventoryIndex,request:SourceInventoryPageRequest,page:SourceInventoryPage,file:SourceFile){const exact=await verifySourceInventoryPage(index,request,page),f=index.files.find(x=>x.path===request.path);if(!exact||!f||file.path!==f.path||file.revision!==index.revision||file.tree!==index.tree||file.blob!==f.blob||file.text.length!==f.sourceLength||await gitSourceBlob(file.text)!==f.blob)return false;for(const r of exact.records)if(await sha256(file.text.slice(r.start,r.end))!==r.sha256)return false;return true}
