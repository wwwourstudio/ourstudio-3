import type {User} from 'firebase/auth'
import {auth} from './firebase'
import {retainOwnerSourceCandidateReceipt} from './ownerSourceCandidateReceiptStore'
import type {OwnerCiRun} from './server/githubOwnerCi'
const endpoint='http://127.0.0.1:8796/api/admin/source-ci/recent'
/** Only called after the owner explicitly opens existing Verified history.
 * No new source job or Firebase mutation. Persist independently verified terminal
 * readback only; unsupported/failed/unconfirmed reservations never appear. */
export async function recoverOwnerSourceCandidates(user:User,current:()=>boolean,signal:AbortSignal){
 const valid=()=>location.origin==='https://ourstudio.world'&&auth.currentUser===user&&user.emailVerified&&current()&&!signal.aborted
 if(!valid())return null
 const claims=await user.getIdTokenResult();if(!valid()||claims.claims.platformAdmin!==true)return null
 const response=await fetch(endpoint,{method:'GET',headers:{Authorization:'Bearer '+claims.token},cache:'no-store',credentials:'omit',mode:'cors',redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(55000)])})
 if(!response.ok||!valid())return null
 const raw=await response.json();if(!raw||raw.schema!=='ourstudio.owner-ci-recent.v1'||!Array.isArray(raw.runs)||raw.runs.length>10||!valid())return null
 let saved=0
 for(const run of raw.runs as OwnerCiRun[]){if(!valid())break;try{await retainOwnerSourceCandidateReceipt(user.uid,run,valid);saved++}catch{/* Malformed/foreign/inconsistent evidence is not admitted. */}}
 return saved
}
