import {localMotionSha} from './localMotionReceipt'
export const TUTORIAL_GRAPH='1e4f30a95472b3f4f909eb3acadf4c137da92f90d14724a9c4abbe70eec9d73e'
const SOURCE='235146e6aec10098e424234387a63e3ca7d1a97d8f19c97102b578925c549092'
const WORKER='31e1d395bb874f644bcbe10870e34554d1024f9f56572e9131f9e520810f1cc4'
export const TUTORIAL_STAGES=['source','license','scope','parse','capability','graph','design','build','verify','review','rank','receipt','promote'] as const
const policy={version:1,copy_source:false,raw_tutorial_retention:false,network:false,requires_independent_behavior_evidence:true,max_attempts:3}
const canonical=(x:unknown):string=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
const sha=(x:unknown)=>localMotionSha(canonical(x))
const isHash=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
const exact=(x:unknown,keys:readonly string[])=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k))
const names=['owned-ease-first','owned-ease-second']
export type TutorialStageReceipt={stage:string;receiptHash:string}
export type TutorialLearningSummary={receiptHash:string;replayed:boolean;stages:TutorialStageReceipt[];verifiedJobs:2;executedStages:26}
/** Independent browser receipt and stage-graph verification; not remote identity attestation. */
export async function verifyTutorialReceipt(raw:unknown,boundRevision:{projectId:string;version:number;siteDigest:string}):Promise<TutorialLearningSummary>{
 const fail=()=>{throw Error('Local tutorial receipt did not match the qualified fixture.')}
 const x=raw as any
 if(!exact(x,['scope','fixture','boundRevision','receipt','result','replayed','productionAuthorized'])||x.scope!=='owner-local-operator-only'||x.fixture!=='owned-learning-procedure-v1'||x.productionAuthorized!==false||canonical(x.boundRevision)!==canonical(boundRevision)||typeof x.replayed!=='boolean')return fail()
 const r=x.receipt,t=x.result
 if(!r||!t||r.version!=='axiom.site-dojo-runtime.offline.v1'||r.siteId!=='axiom-tutorial-learning-offline'||r.principalId!=='synthetic-tutorial-owner'||r.sourceRevision!==TUTORIAL_GRAPH||r.graphDigest!==TUTORIAL_GRAPH||r.requestId!=='tutorial-'+TUTORIAL_GRAPH.slice(0,56)||r.taskKind!=='owned-tutorial-learning-recipe-v1'||r.recipeId!=='owned-learning-procedure-v1'||r.sourcePin!==SOURCE||r.workerPin!==WORKER||r.policyHash!==await sha(policy)||r.outcome!=='tutorial_fixture_verified'||r.behaviorFixtureVerified!==true||r.learnedModel!==false||r.productionAuthorized!==false||!isHash(r.dojoId)||!isHash(r.instanceId)||!isHash(r.receiptHash)||!isHash(r.resultHash))return fail()
 const {receiptHash,...body}=r
 if(receiptHash!==await sha(body)||r.resultHash!==await sha(t)||r.artifactPinsDigest!==await sha({'procedure.json':TUTORIAL_GRAPH,'owned-original.mjs':SOURCE,'worker.mjs':WORKER}))return fail()
 if(t.schema!=='axiom.tutorial-learning.fixture.v1'||t.reservedAttempts!==6||t.startedAttempts!==2||t.slotBudget!==2||t.executedStages!==26||t.learnedModel!==false||t.productionAuthorized!==false||!Array.isArray(t.jobs)||t.jobs.length!==2||canonical(t.rounds)!==canonical(TUTORIAL_STAGES.map(stage=>names.map(name=>name+':1:'+stage))))return fail()
 const definitions=Object.fromEntries(TUTORIAL_STAGES.map((stage,i)=>[stage,{version:1,parents:i?[TUTORIAL_STAGES[i-1]]:[]}]))
 const subjects:Record<string,unknown>={source:SOURCE,license:'self-authored-fixture-only',scope:'original deterministic ease function; no network or media',parse:'no external tutorial body',capability:'bounded numeric interpolation',graph:definitions,design:'original quadratic ease in-out',build:SOURCE,verify:[0,12.5,50,87.5,100],review:'numeric behavior only',rank:'exact five-point fixture',receipt:'method notes and verified results',promote:'local recipe only'}
 const all:TutorialStageReceipt[]=[]
 for(let j=0;j<2;j++){
  const job=t.jobs[j]
  if(!exact(job,['job','attempt','stages','state'])||job.job!==names[j]||job.attempt!==1||job.state!=='verified'||!exact(job.stages,TUTORIAL_STAGES))return fail()
  for(const [i,stage] of TUTORIAL_STAGES.entries()){
   const n=job.stages[stage],parents=i?{[TUTORIAL_STAGES[i-1]]:job.stages[TUTORIAL_STAGES[i-1]].receiptHash}:{}
   const evidence:Record<string,unknown>={fixture:'owned-ease',stage,artifactHash:await sha(subjects[stage])}
   if(stage==='license')evidence.licenseAllowed=true
   if(stage==='design')evidence.original=true
   if(stage==='verify')evidence.behavior=subjects.verify
   if(stage==='receipt')evidence.notesHash=await sha('Independent fixture result plus method notes; no copied tutorial content.')
   const expected={job:names[j],attempt:1,stage,definition:definitions[stage],parents,policyHash:r.policyHash,evidence}
   if(canonical(n)!==canonical({...expected,receiptHash:await sha(expected)}))return fail()
   all.push({stage,receiptHash:n.receiptHash})
  }
 }
 return {receiptHash,replayed:x.replayed,stages:all,verifiedJobs:2,executedStages:26}
}
