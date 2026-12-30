import {BROWSER_SKILL_IDS,SOURCE_PINS,demoSkillRequest,planSkillGraph,retainSkillReceipt,type BrowserSkillId} from './neoSkillRegistry'
import {loadReusableRecipe,RECIPE_SCOPE} from './neoReusableRecipe'
import {runDojoSkillGraph} from './neoSkillClient'
import {verifySkillResult} from './neoSkillVerifier'
import {sha256} from './releaseProtocol'
export const TRAINING_INTERVALS={manual:0,hourly:3600_000,daily:86_400_000,weekly:604_800_000} as const
export type TrainingCadence=keyof typeof TRAINING_INTERVALS
export type TrainingSchedule={schema:'ourstudio.private.training-schedule.v1';ownerScope:string;recipeId:BrowserSkillId;sourcePin:string;cadence:TrainingCadence;state:'paused'|'scheduled'|'stopped';nextDue:number|null;last:{at:number;state:'verified'|'failed'|'interrupted';receiptHash?:string;workerId?:string}|null}
type Store=Pick<Storage,'getItem'|'setItem'>
export const trainingOwnerScope=(uid:string)=>sha256('ourstudio.private.training-schedule.v1:'+uid)
const key=(owner:string,id:BrowserSkillId)=>'ourstudio.private.training-schedule.v1:'+owner+':'+id
const hash=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const validTime=(x:unknown)=>Number.isSafeInteger(x)&&Number(x)>0
export function defaultTrainingSchedule(ownerScope:string,recipeId:BrowserSkillId):TrainingSchedule{
 if(!hash(ownerScope)||!BROWSER_SKILL_IDS.includes(recipeId))throw Error('Exact owner and recipe required.')
 return {schema:'ourstudio.private.training-schedule.v1',ownerScope,recipeId,sourcePin:SOURCE_PINS[recipeId],cadence:'manual',state:'stopped',nextDue:null,last:null}
}
export function validTrainingSchedule(value:unknown,owner:string,id:BrowserSkillId):value is TrainingSchedule{
 const x=value as TrainingSchedule
 return !!x&&x.schema==='ourstudio.private.training-schedule.v1'&&x.ownerScope===owner&&hash(owner)&&x.recipeId===id&&x.sourcePin===SOURCE_PINS[id]&&Object.hasOwn(TRAINING_INTERVALS,x.cadence)&&['paused','scheduled','stopped'].includes(x.state)&&(x.state==='scheduled'&&x.cadence!=='manual'?validTime(x.nextDue):x.nextDue===null)&&(!x.last||validTime(x.last.at)&&['verified','failed','interrupted'].includes(x.last.state)&&(x.last.state==='verified'?hash(x.last.receiptHash)&&typeof x.last.workerId==='string'&&/^[A-Za-z0-9-]{1,128}$/.test(x.last.workerId):x.last.receiptHash===undefined&&x.last.workerId===undefined))
}
export function loadTrainingSchedule(owner:string,id:BrowserSkillId,storage:Store):TrainingSchedule{
 const initial=defaultTrainingSchedule(owner,id)
 try{const raw=storage.getItem(key(owner,id));if(!raw||raw.length>4000)return initial;const x=JSON.parse(raw);return validTrainingSchedule(x,owner,id)?x:initial}catch{return initial}
}
export function saveTrainingSchedule(schedule:TrainingSchedule,storage:Store){
 if(!validTrainingSchedule(schedule,schedule.ownerScope,schedule.recipeId))throw Error('Invalid private schedule.')
 storage.setItem(key(schedule.ownerScope,schedule.recipeId),JSON.stringify(schedule))
 const read=loadTrainingSchedule(schedule.ownerScope,schedule.recipeId,storage)
 if(JSON.stringify(read)!==JSON.stringify(schedule))throw Error('Private schedule could not be retained.')
}
export function configureTrainingSchedule(schedule:TrainingSchedule,cadence:TrainingCadence,state:TrainingSchedule['state'],now:number):TrainingSchedule{
 if(!Object.hasOwn(TRAINING_INTERVALS,cadence)||!validTime(now))throw Error('Invalid schedule configuration.')
 return {...schedule,cadence,state:cadence==='manual'&&state==='scheduled'?'stopped':state,nextDue:state==='scheduled'&&cadence!=='manual'?now+TRAINING_INTERVALS[cadence]:null}
}
export const trainingDue=(s:TrainingSchedule,now:number)=>s.state==='scheduled'&&s.nextDue!==null&&s.nextDue<=now
/** Claim one due interval, skip missed intervals rather than repeatedly replaying. */
export function claimTrainingDue(s:TrainingSchedule,now:number):TrainingSchedule{
 if(!trainingDue(s,now))throw Error('Not due.')
 return {...s,nextDue:now+TRAINING_INTERVALS[s.cadence],last:{at:now,state:'interrupted'}}
}
export async function recheckTrainingRecipe(id:BrowserSkillId,storage:Store,signal?:AbortSignal,execute=runDojoSkillGraph){
 const retained=await loadReusableRecipe(id,storage)
 if(!retained||signal?.aborted)throw Error('Retained qualified recipe required.')
 const request=demoSkillRequest(id),run=await execute([request],RECIPE_SCOPE,signal)
 const outcome=run.outcomes[0]
 if(signal?.aborted||JSON.stringify(run.graph)!==JSON.stringify(planSkillGraph([request]))||!outcome||outcome.status!=='fulfilled')throw Error('Scheduled recipe graph failed.')
 const {receipt,result}=outcome.value
 if(!verifySkillResult(request,result)||receipt.sourcePin!==retained.sourcePin||receipt.resultHash!==retained.receipt.resultHash||JSON.stringify(await retainSkillReceipt(RECIPE_SCOPE,receipt.instanceId,request,result))!==JSON.stringify(receipt))throw Error('Scheduled output differs from retained verified recipe.')
 return {receiptHash:receipt.receiptHash,workerId:receipt.instanceId}
}
