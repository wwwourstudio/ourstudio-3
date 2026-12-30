// Owner-local fixed original motion graph, actual browser project binding. No generic execution.
import {readFileSync,lstatSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {CAPABILITIES,capability,MOTION} from './capability-catalog.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const canonical=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const digest=x=>sha(canonical(x));
const id=x=>typeof x==='string'&&/^proj-[a-z0-9-]{4,80}$/.test(x);
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const owner=x=>typeof x==='string'&&/^local-[a-f0-9]{32}$/.test(x);
const dir=fileURLToPath(new URL('./recipe-fixture/',import.meta.url));
const pinsOK=()=>{try{return CAPABILITIES.every(c=>[[c.worker,c.workerSha],[c.source,c.sourceSha]].every(([f,p])=>{const path=join(dir,f),st=lstatSync(path);return st.isFile()&&!st.isSymbolicLink()&&st.size<10000&&sha(readFileSync(path))===p}))}catch{return false}};
export const PROJECT_MOTION=MOTION,PROJECT_NODE='motion:hero-decoration';
export const projectCapability=id=>!!capability(id);
export function projectResultsOK(id,result){const c=capability(id);return !!c&&canonical(result)===canonical(c.expected)}
export const projectQualifiedCapabilities=sourceRevision=>CAPABILITIES.map(c=>({page:'home',component:c.node,capability:c.id,sourceRevision}));
export function constructProjectGraph(ownerId,projectId,version,siteDigest){
 if(!owner(ownerId)||!id(projectId)||!Number.isSafeInteger(version)||version<0||!hash(siteDigest))throw Error('Invalid local project binding');
 const graph={schema:'ourstudio.local-motion-graph.v1',ownerId,projectId,version,siteDigest,nodes:[{id:'project:revision',deps:[],state:'owner-declared',digest:siteDigest},...CAPABILITIES.map(c=>({id:c.node,deps:['project:revision'],state:'qualified-original-local-recipe',recipe:c.recipe,sourceSha:c.sourceSha,workerSha:c.workerSha}))],releaseAuthorized:false};
 return {...graph,digest:digest(graph)}
}
export function inspectProjectGraph(graph){
 try{if(!graph||!pinsOK())return null;const expected=constructProjectGraph(graph.ownerId,graph.projectId,graph.version,graph.siteDigest);return canonical(expected)===canonical(graph)?expected:null}catch{return null}
}
export const projectManifest=(version,graph)=>({version,siteId:graph.projectId,sourceRevision:graph.digest,components:CAPABILITIES.map(c=>({page:'home',component:c.node,capabilities:[{id:c.id,kinds:['status','proposal'],inputs:[{name:'graph',kind:'reference',required:true,values:[]}],evidenceKinds:[],availability:'qualified'}]}))});
export const projectTarget=q=>q.page==='home'&&capability(q.capability)?.node===q.component;
export function runProjectGraph(graph,id){
 const c=capability(id);
 if(!c||!inspectProjectGraph(graph))return {ok:false,reason:'project_scope_unavailable'};
 const proc=spawnSync(process.execPath,[join(dir,c.worker),...(id===MOTION?[canonical(c.recipe)]:[])],{cwd:dir,env:{},encoding:'utf8',timeout:2000,maxBuffer:16384});
 if(proc.error||proc.status!==0||!inspectProjectGraph(graph))return {ok:false,reason:'project_recipe_failed'};
 let result;try{result=JSON.parse(proc.stdout)}catch{return {ok:false,reason:'project_recipe_invalid'}}
 return projectResultsOK(id,result)?{ok:true,result}:{ok:false,reason:'project_recipe_invalid'}
}
export function projectReceipt(row,q,reqDigest,instanceId,outcome,result,graph){
 const c=capability(q.capability);if(!c)throw Error('unknown recipe');
 const body={version:'axiom.site-dojo-runtime.offline.v1',checkerId:c.checker,dojoId:row.dojo_id,neoId:digest({kind:'one-site-assigned-neo-v1',dojoId:row.dojo_id,siteId:row.site_id,ownerId:row.owner_id}),siteId:row.site_id,principalId:row.owner_id,sourceRevision:q.sourceRevision,requestId:q.requestId,requestDigest:reqDigest,instanceId,taskKind:c.taskKind,graphDigest:graph.digest,siteDigest:graph.siteDigest,baseVersion:graph.version,nodeId:c.node,recipeId:c.id,sourcePin:c.sourceSha,workerPin:c.workerSha,outcome,resultHash:result?digest(result):null,renderVerified:false,physicalGPUVerified:false,learnedModel:false,productionAuthorized:false};
 return {...body,receiptHash:digest(body)}
}
