// Pinned, owner-local original learning procedure fixture. Not a general code generator.
import {readFileSync,lstatSync} from 'node:fs';
import {isAbsolute,join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const sha=x=>createHash('sha256').update(x).digest('hex');
const canonical=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const digest=x=>sha(canonical(x));
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
export const TUTORIAL_OWNER='synthetic-tutorial-owner',TUTORIAL_SITE='axiom-tutorial-learning-offline',TUTORIAL_NODE='tutorial-learning:recipe',TUTORIAL_ID='owned-learning-procedure-v1';
export const TUTORIAL_GRAPH='1e4f30a95472b3f4f909eb3acadf4c137da92f90d14724a9c4abbe70eec9d73e';
export const PINS=Object.freeze({'procedure.json':TUTORIAL_GRAPH,'owned-original.mjs':'235146e6aec10098e424234387a63e3ca7d1a97d8f19c97102b578925c549092','worker.mjs':'31e1d395bb874f644bcbe10870e34554d1024f9f56572e9131f9e520810f1cc4'});
const stages=['source','license','scope','parse','capability','graph','design','build','verify','review','rank','receipt','promote'];
const allowedPolicy={version:1,copy_source:false,raw_tutorial_retention:false,network:false,requires_independent_behavior_evidence:true,max_attempts:3};
const jobs=['owned-ease-first','owned-ease-second'];
export function tutorialManifest(version){return {version,siteId:TUTORIAL_SITE,sourceRevision:TUTORIAL_GRAPH,components:[{page:'learning',component:TUTORIAL_NODE,capabilities:[{id:TUTORIAL_ID,kinds:['status','proposal'],inputs:[{name:'graph',kind:'reference',required:true,values:[]}],evidenceKinds:[],availability:'qualified'}]}]}}
export const tutorialTarget=q=>q.page==='learning'&&q.component===TUTORIAL_NODE&&q.capability===TUTORIAL_ID;
export function inspectTutorial(dir){
 try{
  if(typeof dir!=='string'||!isAbsolute(dir)||!lstatSync(dir).isDirectory()||lstatSync(dir).isSymbolicLink())return null;
  const files=Object.fromEntries(Object.entries(PINS).map(([name,pin])=>{
   const path=join(dir,name),stat=lstatSync(path);if(!stat.isFile()||stat.isSymbolicLink()||stat.size>100000)throw Error('unsafe file');
   const bytes=readFileSync(path);if(sha(bytes)!==pin)throw Error('pin mismatch');return [name,bytes]
  }));
  const p=JSON.parse(files['procedure.json']);
  if(canonical(p.topological_order)!==canonical(stages)||canonical(p.policy)!==canonical(allowedPolicy))return null;
  if(!exact(p.definitions,stages))return null;
  for(let i=0;i<stages.length;i++)if(canonical(p.definitions[stages[i]])!==canonical({version:1,parents:i?[stages[i-1]]:[]}))return null;
  return {graphDigest:TUTORIAL_GRAPH,policyHash:digest(p.policy),definitions:p.definitions,sourcePin:PINS['owned-original.mjs'],workerPin:PINS['worker.mjs'],pinsDigest:digest(PINS)};
 }catch{return null}
}
export function tutorialResultsOK(result,scope){
 if(!scope||!exact(result,['schema','jobs','rounds','reservedAttempts','startedAttempts','slotBudget','executedStages','learnedModel','productionAuthorized'])||result.schema!=='axiom.tutorial-learning.fixture.v1'||result.reservedAttempts!==6||result.startedAttempts!==2||result.slotBudget!==2||result.executedStages!==26||result.learnedModel!==false||result.productionAuthorized!==false||!Array.isArray(result.jobs)||result.jobs.length!==2)return false;
 const expectedRounds=stages.map(stage=>jobs.map(job=>job+':1:'+stage));
 if(canonical(result.rounds)!==canonical(expectedRounds))return false;
 const subjects={source:scope.sourcePin,license:'self-authored-fixture-only',scope:'original deterministic ease function; no network or media',parse:'no external tutorial body',capability:'bounded numeric interpolation',graph:scope.definitions,design:'original quadratic ease in-out',build:scope.sourcePin,verify:[0,12.5,50,87.5,100],review:'numeric behavior only',rank:'exact five-point fixture',receipt:'method notes and verified results',promote:'local recipe only'};
 for(let j=0;j<2;j++){
  const current=result.jobs[j];
  if(!exact(current,['job','attempt','stages','state'])||current.job!==jobs[j]||current.attempt!==1||current.state!=='verified'||!exact(current.stages,stages))return false;
  for(let i=0;i<stages.length;i++){
   const stage=stages[i],parents=i?{[stages[i-1]]:current.stages[stages[i-1]].receiptHash}:{};
   const evidence={fixture:'owned-ease',stage,artifactHash:digest(subjects[stage])};
   if(stage==='license')evidence.licenseAllowed=true;
   if(stage==='design')evidence.original=true;
   if(stage==='verify')evidence.behavior=subjects.verify;
   if(stage==='receipt')evidence.notesHash=digest('Independent fixture result plus method notes; no copied tutorial content.');
   const body={job:jobs[j],attempt:1,stage,definition:scope.definitions[stage],parents,policyHash:scope.policyHash,evidence};
   if(canonical(current.stages[stage])!==canonical({...body,receiptHash:digest(body)}))return false;
  }
 }
 return true;
}
export function runTutorial(dir,scope){
 if(!scope||canonical(inspectTutorial(dir))!==canonical(scope))return {ok:false,reason:'tutorial_pins_unavailable'};
 const p=spawnSync(process.execPath,[join(dir,'worker.mjs')],{cwd:dir,env:{},encoding:'utf8',timeout:3000,maxBuffer:65536,windowsHide:true});
 if(p.error||p.status!==0||canonical(inspectTutorial(dir))!==canonical(scope))return {ok:false,reason:'tutorial_worker_failed'};
 let result;try{result=JSON.parse(p.stdout)}catch{return {ok:false,reason:'tutorial_result_invalid'}}
 return tutorialResultsOK(result,scope)?{ok:true,result}:{ok:false,reason:'tutorial_result_invalid'};
}
export function makeTutorialReceipt(row,q,reqDigest,instanceId,outcome,result,scope){
 const body={version:'axiom.site-dojo-runtime.offline.v1',checkerId:'owned-tutorial-learning-exact-v1',dojoId:row.dojo_id,siteId:row.site_id,principalId:row.owner_id,sourceRevision:q.sourceRevision,requestId:q.requestId,requestDigest:reqDigest,instanceId,taskKind:'owned-tutorial-learning-recipe-v1',graphDigest:scope.graphDigest,recipeId:TUTORIAL_ID,sourcePin:scope.sourcePin,workerPin:scope.workerPin,policyHash:scope.policyHash,artifactPinsDigest:scope.pinsDigest,outcome,resultHash:result?digest(result):null,behaviorFixtureVerified:outcome==='tutorial_fixture_verified',learnedModel:false,productionAuthorized:false};
 return {...body,receiptHash:digest(body)}
}
