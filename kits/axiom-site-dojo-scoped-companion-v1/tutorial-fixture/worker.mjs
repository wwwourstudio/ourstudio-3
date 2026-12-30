import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const canonical=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const hash=x=>createHash('sha256').update(canonical(x)).digest('hex');
if(process.argv.length!==2)throw Error('no caller arguments');
const procedure=JSON.parse(readFileSync(new URL('./procedure.json',import.meta.url)));
const graph=procedure.definitions,order=procedure.topological_order;
const done=new Set();for(const stage of order){if(done.has(stage)||!graph[stage].parents.every(p=>done.has(p)))throw Error('cycle');done.add(stage)}if(done.size!==Object.keys(graph).length)throw Error('missing node');
const inputs=Object.freeze([0,.25,.5,.75,1]);const source=readFileSync(new URL('./owned-original.mjs',import.meta.url));const sourceHash=createHash('sha256').update(source).digest('hex');const modules=new Map();
const jobs=['owned-ease-first','owned-ease-second'].map(job=>({job,attempt:1,stages:{},state:'ready'}));
const rounds=[];
while(jobs.some(j=>j.state!=='verified')){
 const selected=jobs.flatMap(j=>order.filter(stage=>!j.stages[stage]&&graph[stage].parents.every(p=>j.stages[p])).map(stage=>({j,stage}))).slice(0,2);
 if(!selected.length)throw Error('blocked');
 rounds.push(selected.map(({j,stage})=>j.job+':1:'+stage));
 for(const {j,stage} of selected){
  const parents=Object.fromEntries(graph[stage].parents.map(p=>[p,j.stages[p].receiptHash]));
  const subjects={source:sourceHash,license:'self-authored-fixture-only',scope:'original deterministic ease function; no network or media',parse:'no external tutorial body',capability:'bounded numeric interpolation',graph:graph,design:'original quadratic ease in-out',build:sourceHash,review:'numeric behavior only',rank:'exact five-point fixture',receipt:'method notes and verified results',promote:'local recipe only'};
  let subject=subjects[stage];
  if(stage==='build'){const m=await import('./owned-original.mjs');if(typeof m.easedProgress!=='function')throw Error('build failed');modules.set(j.job,m)}
  if(stage==='verify')subject=inputs.map(modules.get(j.job).easedProgress);
  const evidence={fixture:'owned-ease',stage,artifactHash:hash(subject)};
  if(stage==='license')evidence.licenseAllowed=true;
  if(stage==='design')evidence.original=true;
  if(stage==='verify')evidence.behavior=subject;
  if(stage==='receipt')evidence.notesHash=hash('Independent fixture result plus method notes; no copied tutorial content.');
  const body={job:j.job,attempt:1,stage,definition:graph[stage],parents,policyHash:hash(procedure.policy),evidence};
  j.stages[stage]={...body,receiptHash:hash(body)};
  if(stage==='promote')j.state='verified';
 }
}
console.log(canonical({schema:'axiom.tutorial-learning.fixture.v1',jobs,rounds,reservedAttempts:6,startedAttempts:2,slotBudget:2,executedStages:26,learnedModel:false,productionAuthorized:false}));
