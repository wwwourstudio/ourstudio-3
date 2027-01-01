import {createHash} from 'node:crypto'
import {createLocalSourceModuleCreationQualifier} from './localSourceModuleCreation.ts'
import {materializeCanonicalSource,type ExactSourceManifest} from './localSourceDiagnostics.ts'
import {newModuleIdentity,validNewModuleCandidate} from '../sourceModuleCreation.ts'
import type {ModuleCreationPort} from './localModuleCreationRoute.ts'
const sha=(s:string)=>createHash('sha256').update(s).digest('hex')
/** The existing owner-only route authenticates before and after dispatch,
 * checks explicit review digest and provides a single immutable review.
 * No global review state, no source mutation and no publication capability. */
export function createLocalOwnerModuleCreationPort(owner:string,deps:string,readManifest:()=>Promise<ExactSourceManifest|null>,materialize=materializeCanonicalSource):ModuleCreationPort{
 const ownerScope=sha(owner)
 return async(candidate,review,signal)=>{
  if(!owner||signal.aborted||!validNewModuleCandidate(candidate)||candidate.ownerScope!==ownerScope||review.ownerScope!==ownerScope||review.revision!==candidate.revision||review.tree!==candidate.tree||review.path!==candidate.creation.path||review.importerId!==candidate.importer.id||review.candidateDigest!==sha(newModuleIdentity(candidate)))return null
  const exact=structuredClone(candidate),approved=structuredClone(review)
  return createLocalSourceModuleCreationQualifier(deps,readManifest,async()=>signal.aborted?null:structuredClone(approved),materialize)(exact,signal)
 }
}
