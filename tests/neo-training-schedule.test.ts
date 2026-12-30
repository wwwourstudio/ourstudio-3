import test from 'node:test'
import assert from 'node:assert/strict'
import {claimTrainingDue,configureTrainingSchedule,defaultTrainingSchedule,loadTrainingSchedule,recheckTrainingRecipe,saveTrainingSchedule,trainingDue,trainingOwnerScope,TRAINING_INTERVALS} from '../src/neoTrainingSchedule'
import {buildReusableRecipe,RECIPE_SCOPE} from '../src/neoReusableRecipe'
import {planSkillGraph,retainSkillReceipt} from '../src/neoSkillRegistry'
import {executeSkill} from '../src/neoSkillKernels'
const store=()=>{const map=new Map<string,string>();return {getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v)}}}
test('manual, hourly, daily and weekly are opt-in, owner/recipe-scoped, persistent and skip missed intervals',async()=>{
 const s=store(),owner=await trainingOwnerScope('owner-a'),other=await trainingOwnerScope('owner-b'),now=1_800_000_000_000
 const initial=defaultTrainingSchedule(owner,'ghost-trails')
 assert.equal(initial.cadence,'manual');assert.equal(initial.state,'stopped');assert.equal(initial.nextDue,null)
 for(const cadence of ['hourly','daily','weekly'] as const){const config=configureTrainingSchedule(initial,cadence,'scheduled',now);assert.equal(config.nextDue,now+TRAINING_INTERVALS[cadence]);assert(!trainingDue(config,now));assert(trainingDue(config,config.nextDue!));saveTrainingSchedule(config,s);assert.deepEqual(loadTrainingSchedule(owner,'ghost-trails',s),config);const claim=claimTrainingDue(config,config.nextDue!+10*TRAINING_INTERVALS[cadence]);assert.equal(claim.nextDue,config.nextDue!+11*TRAINING_INTERVALS[cadence]);assert.equal(claim.last?.state,'interrupted');assert(!trainingDue(claim,config.nextDue!+10*TRAINING_INTERVALS[cadence]));assert.equal(configureTrainingSchedule(claim,cadence,'paused',now).nextDue,null);assert.equal(configureTrainingSchedule(claim,cadence,'stopped',now).nextDue,null)}
 assert.equal(loadTrainingSchedule(other,'ghost-trails',s).state,'stopped');assert.equal(loadTrainingSchedule(owner,'cursor-trail',s).state,'stopped')
})
test('scheduled recheck invokes real worker contract again, does not reuse stale receipt or change retained recipe',async()=>{
 const s=store();let calls=0
 const execute=(async(requests,scope)=>{assert.equal(scope,RECIPE_SCOPE);calls++;const request=requests[0],result=executeSkill(request),receipt=await retainSkillReceipt(scope,'worker-'+calls,request,result);return{graph:planSkillGraph(requests),outcomes:[{status:'fulfilled',value:{result,receipt}}]}}) as Parameters<typeof buildReusableRecipe>[3]
 await assert.rejects(recheckTrainingRecipe('ghost-trails',s,undefined,execute));assert.equal(calls,0)
 const first=await buildReusableRecipe('ghost-trails',s,undefined,execute),second=await recheckTrainingRecipe('ghost-trails',s,undefined,execute)
 assert.equal(calls,2);assert.notEqual(first.recipe.receipt.receiptHash,second.receiptHash);assert.equal(second.workerId,'worker-2')
 assert.deepEqual((await buildReusableRecipe('ghost-trails',s,undefined,execute)).recipe,first.recipe)
 const c=new AbortController();c.abort();await assert.rejects(recheckTrainingRecipe('ghost-trails',s,c.signal,execute));assert.equal(calls,2)
})
