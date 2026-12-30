// Owner-local fixed original motion graph, actual browser project binding. No generic execution.
import {readFileSync,lstatSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {recipeResultsOK} from './recipe-runner.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const canonical=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const digest=x=>sha(canonical(x));
const id=x=>typeof x==='string'&&/^proj-[a-z0-9-]{4,80}$/.test(x);
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const owner=x=>typeof x==='string'&&/^local-[a-f0-9]{32}$/.test(x);
const recipe={axis:'vertical',effect:'reveal',offset:12,stagger:.08,sticky:false};
const workerSha='16f460f65c8555595b7b4eaa87bfb8208d6e9a1dc0132df3746c0e2fe963e555',sourceSha='1820ba6076fbced51219de429920b4bb03b48b8ed5743fc722d9669359b3d557';
const dir=fileURLToPath(new URL('./recipe-fixture/',import.meta.url));
const pinsOK=()=>{try{return [['worker.mjs',workerSha],['storyboard.mjs',sourceSha]].every(([f,p])=>{const path=join(dir,f),st=lstatSync(path);return st.isFile()&&!st.isSymbolicLink()&&st.size<10000&&sha(readFileSync(path))===p})}catch{return false}};
export const PROJECT_MOTION='ourstudio-original-hero-motion-v1',PROJECT_NODE='motion:hero-decoration';
export function constructProjectGraph(ownerId,projectId,version,siteDigest){
 if(!owner(ownerId)||!id(projectId)||!Number.isSafeInteger(version)||version<0||!hash(siteDigest))throw Error('Invalid local project binding');
 const graph={schema:'ourstudio.local-motion-graph.v1',ownerId,projectId,version,siteDigest,nodes:[{id:'project:revision',deps:[],state:'owner-declared',digest:siteDigest},{id:PROJECT_NODE,deps:['project:revision'],state:'qualified-original-local-recipe',recipe,sourceSha,workerSha}],releaseAuthorized:false};
 return {...graph,digest:digest(graph)}
}
export function inspectProjectGraph(graph){
 try{if(!graph||!pinsOK())return null;const expected=constructProjectGraph(graph.ownerId,graph.projectId,graph.version,graph.siteDigest);return canonical(expected)===canonical(graph)?expected:null}catch{return null}
}
export const projectManifest=(version,graph)=>({version,siteId:graph.projectId,sourceRevision:graph.digest,components:[{page:'home',component:PROJECT_NODE,capabilities:[{id:PROJECT_MOTION,kinds:['status','proposal'],inputs:[{name:'graph',kind:'reference',required:true,values:[]}],evidenceKinds:[],availability:'qualified'}]}]});
export const projectTarget=q=>q.page==='home'&&q.component===PROJECT_NODE&&q.capability===PROJECT_MOTION;
export function runProjectGraph(graph){
 if(!inspectProjectGraph(graph))return {ok:false,reason:'project_scope_unavailable'};
 const proc=spawnSync(process.execPath,[join(dir,'worker.mjs'),canonical(recipe)],{cwd:dir,env:{},encoding:'utf8',timeout:2000,maxBuffer:16384});
 if(proc.error||proc.status!==0||!inspectProjectGraph(graph))return {ok:false,reason:'project_recipe_failed'};
 let result;try{result=JSON.parse(proc.stdout)}catch{return {ok:false,reason:'project_recipe_invalid'}}
 return recipeResultsOK(result)?{ok:true,result}:{ok:false,reason:'project_recipe_invalid'}
}
export function projectReceipt(row,q,reqDigest,instanceId,outcome,result,graph){
 const body={version:'axiom.site-dojo-runtime.offline.v1',checkerId:'original-storyboard-exact-six-fixtures-v1',dojoId:row.dojo_id,neoId:digest({kind:'one-site-assigned-neo-v1',dojoId:row.dojo_id,siteId:row.site_id,ownerId:row.owner_id}),siteId:row.site_id,principalId:row.owner_id,sourceRevision:q.sourceRevision,requestId:q.requestId,requestDigest:reqDigest,instanceId,taskKind:'ourstudio-scoped-project-motion-v1',graphDigest:graph.digest,siteDigest:graph.siteDigest,baseVersion:graph.version,nodeId:PROJECT_NODE,recipeId:PROJECT_MOTION,sourcePin:sourceSha,workerPin:workerSha,outcome,resultHash:result?digest(result):null,renderVerified:false,physicalGPUVerified:false,learnedModel:false,productionAuthorized:false};
 return {...body,receiptHash:digest(body)}
}
