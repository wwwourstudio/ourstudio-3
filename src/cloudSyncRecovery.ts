/** Safe cloud recovery state is scoped by operation phase. Never display raw
 * provider error text (which may contain private paths or account information). */
export type CloudSyncPhase='hydrate'|'profile'|'save'
export type CloudFailure={phase:CloudSyncPhase;reason:string;retryable:boolean;projectId?:string}
export type CloudFailures=Partial<Record<CloudSyncPhase,CloudFailure>>
const labels={hydrate:'Private workspace read',profile:'Account profile sync',save:'Private project save'}
export function cloudFailureFor(phase:CloudSyncPhase,error:unknown,projectId?:string):CloudFailure{
 const code=typeof error==='object'&&error&&'code' in error?String(error.code):''
 const detail=error instanceof Error?error.message:''
 const prefix=labels[phase]+': '
 if(phase==='save'&&/Firebase capacity exceeded|private history exceeds supported storage limits|private snapshot is too large|private history exceeds the atomic transaction limit/i.test(detail))return {phase,projectId,reason:prefix+(/checkpoint confirmed/i.test(detail)?'Firebase history or storage limit reached. Encrypted browser checkpoint retained; new Firebase revision not confirmed.':'Firebase history or storage limit reached and encrypted browser checkpoint not confirmed. Export your private draft before closing.'),retryable:false}
 if(phase==='save'&&/encrypted browser checkpoint not confirmed/i.test(detail)&&!/changed on another session/i.test(detail))return {phase,projectId,reason:prefix+'Firebase write and encrypted browser backup not confirmed. Export your private draft or retry.',retryable:true}
 if(phase==='save'&&/changed on another session|revision no longer exists|revision changed or could not be verified|snapshot integrity/i.test(detail))return {phase,projectId,reason:prefix+'revision conflict or history mismatch. Preserve a private backup and reload/review before saving; no history was overwritten.',retryable:false}
 if(/account changed|account mismatch|project not found|Invalid private project ID/i.test(detail))return {phase,projectId,reason:prefix+'private account or project scope could not be confirmed. Open account settings before continuing.',retryable:false}
 if(/permission-denied|unauthenticated|\bauthorization\b/i.test(code+' '+detail))return {phase,projectId,reason:prefix+'cloud access was not confirmed. Review your account permissions, then retry.',retryable:true}
 if(phase==='save'&&/Invalid private project\.|private project name must contain/i.test(detail))return {phase,projectId,reason:prefix+'the draft could not be validated. No Firebase save was confirmed. Export your private draft before closing and review the draft.',retryable:false}
 if(/unavailable|deadline-exceeded|network|offline/i.test(code+' '+detail))return {phase,projectId,reason:prefix+(/encrypted browser checkpoint confirmed/i.test(detail)?'the cloud connection did not complete. Encrypted browser checkpoint retained; retry when connected.':'the cloud connection did not complete. Retry when connected.'),retryable:true}
 return {phase,projectId,reason:prefix+'the operation was not confirmed. Your current draft is not confirmed synced. Retry or open account settings.',retryable:true}
}
export function settleCloudFailure(previous:CloudFailures,phase:CloudSyncPhase,failure?:CloudFailure,projectId?:string):CloudFailures{
 const next={...previous};if(failure)next[phase]=failure;else if(phase!=='save'||!next.save?.projectId||next.save.projectId===projectId)delete next[phase];return next
}
export function currentCloudFailures(issues:CloudFailures):CloudFailure[]{return (['hydrate','profile','save'] as const).flatMap(p=>issues[p]?[issues[p]!]:[])}
/** Only an explicitly selected, still-current owner/project operation may run.
 * Successful completion applies solely to that phase. */
export async function runCloudRetry(failure:CloudFailure,scopeCurrent:()=>boolean,operation:()=>Promise<void>):Promise<{kind:'success'|'stale'|'blocked'}|{kind:'failure';failure:CloudFailure}>{
 if(!scopeCurrent())return {kind:'stale'}
 if(!failure.retryable)return {kind:'blocked'}
 try{await operation();return {kind:scopeCurrent()?'success':'stale'}}catch(error){return scopeCurrent()?{kind:'failure',failure:cloudFailureFor(failure.phase,error,failure.projectId)}:{kind:'stale'}}
}
