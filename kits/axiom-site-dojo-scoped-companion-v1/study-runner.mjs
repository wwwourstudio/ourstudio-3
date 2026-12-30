// Separate explicit trusted-host admission for original reviewed tutorial leaves, not arbitrary tutorials.
import {readFileSync,lstatSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {verifyStudyResult} from './study-verifier.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const canonical=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const digest=x=>sha(canonical(x));
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const root=fileURLToPath(new URL('./study-fixture/',import.meta.url));
const pins=Object.freeze({'catalog.json':'08d211ce878072d7930d90239c1af31ea96d06559e7ffff282d80cd983b813c7','ghost-engine.mjs':'0ec506f2b7ac2b5045e2da542e4a5f3fead395abd385fd7c1ec54ad97db67c49','pixel-mechanics.mjs':'05cce813f4ff402ae08c3bb76179b95124f6842c9442c28516e8c52e1cf81d2c','cursor-field.mjs':'241ccfa20a8260a5f86e69179333d36e1e568eba047ef85f7501cf52c7528ea8','square-mechanics.mjs':'fd2a1167fc9c4280ea347909f95256d636b726925175ed277f0076533c364735','worker.mjs':'3b9914a2bea20c671c0ea9d22a30f5087b37c56e84c49feb07456ccf63ab1ceb'});
const VERIFIER_PIN='7833cb84f85efccbba755cb1f99c32ccee908a521dc1b90a0b67abf23df8411e';
export const STUDY_ID='reviewed-original-study-v1',STUDY_NODE='learning:scoped-original-kernel';
const source={'ghost-trails':'ghost-engine.mjs','pixel-transition':'pixel-mechanics.mjs','cursor-trail':'cursor-field.mjs','square-lens':'square-mechanics.mjs'};
function validFile(path,pin){const s=lstatSync(path);return s.isFile()&&!s.isSymbolicLink()&&s.size<100000&&sha(readFileSync(path))===pin;}
export function studyCatalog(){
 try{
  if(!Object.entries(pins).every(([f,p])=>validFile(join(root,f),p))||!validFile(fileURLToPath(new URL('./study-verifier.mjs',import.meta.url)),VERIFIER_PIN))return null;
  const c=JSON.parse(readFileSync(join(root,'catalog.json'),'utf8'));
  if(c.schema!=='ourstudio.original-tutorial-study-catalog.v2'||c.catalogVersion!==2||c.jobs.length!==17)return null;
  const seen=new Set();
  for(let i=0;i<c.jobs.length;i++){
   const j=c.jobs[i],nodes=new Set();
   if(seen.has(j.id)||j.archivePage!==1||j.archivePosition!==(i<13?i+1:i+2)||!/^[a-z0-9-]{1,60}$/.test(j.id)||!j.url.startsWith('https://tympanus.net/codrops/')||!hash(j.priorGraphDigest)||!hash(j.priorEvidenceDigest)||j.eligibility!==(Object.hasOwn(source,j.id)?'scoped-original-kernel':'reference-only'))return null;
   for(const n of j.nodes){if(nodes.has(n.id)||n.deps.some(d=>!nodes.has(d)))return null;nodes.add(n.id)}seen.add(j.id);
  }
  return c;
 }catch{return null}
}
export function constructStudyGraph(ownerId,revision,id){
 const c=studyCatalog(),record=c?.jobs.find(j=>j.id===id);
 if(!record||record.eligibility!=='scoped-original-kernel'||!/^local-[a-f0-9]{32}$/.test(ownerId)||!revision||!/^proj-[a-z0-9-]{4,80}$/.test(revision.projectId)||!Number.isSafeInteger(revision.version)||revision.version<0||!hash(revision.siteDigest))throw Error('Study scope refused');
 const body={schema:'ourstudio.scoped-study-graph.v1',ownerId,revision:{projectId:revision.projectId,version:revision.version,siteDigest:revision.siteDigest},tutorial:{id:record.id,url:record.url,archivePage:record.archivePage,archivePosition:record.archivePosition,priorGraphDigest:record.priorGraphDigest,priorEvidenceDigest:record.priorEvidenceDigest},catalogPin:pins['catalog.json'],sourcePin:pins[source[id]],workerPin:pins['worker.mjs'],verifierPin:VERIFIER_PIN,scope:'original-reviewed-numerical-kernel-only',nodes:[{id:'reference',deps:[]},{id:'source-pins',deps:['reference']},{id:'allocate-neo',deps:['source-pins']},{id:'run-original-kernel',deps:['allocate-neo']},{id:'independent-check',deps:['run-original-kernel']},{id:'retain-receipt',deps:['independent-check']}],productionAuthorized:false};
 const scopeDigest=digest({schema:body.schema,ownerId,revision:body.revision,catalogPin:body.catalogPin});
 const graphDigest=digest(body);return {...body,digest:graphDigest,scopeDigest,siteId:'study-'+scopeDigest.slice(0,50)}
}
export function inspectStudyGraph(g){try{return g&&canonical(g)===canonical(constructStudyGraph(g.ownerId,g.revision,g.tutorial.id))?g:null}catch{return null}}
export const studyNode=id=>STUDY_NODE+':'+id;
export const studyManifest=(version,g)=>({version,siteId:g.siteId,sourceRevision:g.scopeDigest,components:Object.keys(source).map(id=>({page:'learning',component:studyNode(id),capabilities:[{id:STUDY_ID,kinds:['status','proposal'],inputs:[{name:'graph',kind:'reference',required:true,values:[]}],evidenceKinds:[],availability:'qualified'}]}))});
export const studyTarget=(q,g)=>q.page==='learning'&&q.component===studyNode(g.tutorial.id)&&q.capability===STUDY_ID;
export function studyResultOK(g,x){return !!inspectStudyGraph(g)&&verifyStudyResult(g.tutorial.id,x)}
export function runStudy(g){
 if(!inspectStudyGraph(g))return {ok:false,reason:'study_pins_unavailable'};
 const workerStartedAt=performance.timeOrigin+performance.now();
 const proc=spawnSync(process.execPath,['--max-old-space-size=64',join(root,'worker.mjs'),g.tutorial.id],{cwd:root,env:{},encoding:'utf8',timeout:3000,maxBuffer:128000});
 const executionWindow={startedAt:workerStartedAt,endedAt:performance.timeOrigin+performance.now()};
 if(proc.error||proc.status!==0)return {ok:false,reason:'study_worker_failed',executionWindow};
 let result;try{result=JSON.parse(proc.stdout)}catch{return {ok:false,reason:'study_result_invalid'}}
 return studyResultOK(g,result)?{ok:true,result,executionWindow}:{ok:false,reason:'study_result_invalid',executionWindow};
}
export function studyReceipt(row,q,requestDigest,instanceId,outcome,result,g){
 const ok=outcome==='study_original_kernel_verified',resultHash=result?digest(result):null;
 const neoId=digest({kind:'one-site-assigned-neo-v1',dojoId:row.dojo_id,siteId:row.site_id,ownerId:row.owner_id});
 const note=g.tutorial.id==='cursor-trail'?'Original CPU cursor field: 16x16 four-channel cells, 1024 stamped and 1024 faded scalar samples, 24 distinct brush probes.':g.tutorial.id==='square-lens'?'Original square lens CPU geometry: 3 viewport/image aspect pairs, independent cover, mask, zero/center, three signed warps, channel and damp checks.':g.tutorial.id==='ghost-trails'?'Original sampled path geometry: 3 view sizes, 450 ghost points, independent de Casteljau coordinates/letter/scale and repeated progress.':'Original pixel transition: 3 seeds, 450 cells, independent BigInt random sequence, 2250 blend values and 15 widths.';
 const stages=[];if(ok)for(const n of g.nodes){
  const body={id:n.id,parents:n.deps.map(d=>stages.find(r=>r.id===d).digest),graphDigest:g.digest,instanceId,evidence:n.id==='reference'?digest(g.tutorial):n.id==='source-pins'?digest([g.sourcePin,g.workerPin,g.verifierPin]):n.id==='allocate-neo'?neoId:n.id==='retain-receipt'?digest(note):resultHash};
  stages.push({...body,digest:digest(body)});
 }
 const body={version:'axiom.site-dojo-runtime.offline.v1',checkerId:'independent-original-study-arithmetic-v1',dojoId:row.dojo_id,neoId,siteId:row.site_id,principalId:row.owner_id,sourceRevision:q.sourceRevision,requestId:q.requestId,requestDigest,instanceId,taskKind:'reviewed-original-study-kernel-v1',graphDigest:g.digest,tutorial:g.tutorial,sourcePin:g.sourcePin,workerPin:g.workerPin,verifierPin:g.verifierPin,outcome,resultHash,stages,note,scope:g.scope,fullTutorialVerified:false,learnedModel:false,productionAuthorized:false};
 return {...body,receiptHash:digest(body)}
}
