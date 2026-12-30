// Original bounded recipe dispatch; no model inference, provider, or installed native/GPU claim.
import {readFileSync,lstatSync} from 'node:fs';
import {isAbsolute,join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const sha=x=>createHash('sha256').update(x).digest('hex');
const canonical=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const digest=x=>sha(canonical(x));
export const RECIPE_OWNER='synthetic-demo';
export const RECIPE_SITE='bicycle-service';
export const RECIPE_GRAPH='e0cef0a89c6440a43434ab48f64ad8dcb5d0059567783c9bc0216d765b310e9c';
const PARENT='b3ddedd90f46d87a701f7df2394bbb80ee174f4fd17499ea84e1fda7dbffc9ca';
export const RECIPE_ID='scroll-storyboard-v1';
export const RECIPE_NODE='motion:recipe';
const PINS=Object.freeze({
 [RECIPE_GRAPH+'.json']:'2a42919db77aedcecb79c76b0711600a1dbd8aca614a2a11f9245c6fe71f2274',
 [PARENT+'.json']:'3493f1b3caeba6b37ad28f28dbdcec0ac80d4df537d8b5b12c00c6b6663dbac4',
 'storyboard.mjs':'1820ba6076fbced51219de429920b4bb03b48b8ed5743fc722d9669359b3d557',
 'worker.mjs':'16f460f65c8555595b7b4eaa87bfb8208d6e9a1dc0132df3746c0e2fe963e555'
});
const expectedRecipe={axis:'vertical',effect:'reveal',offset:12,stagger:.08,sticky:false};
export function recipeManifest(version){return {version,siteId:RECIPE_SITE,sourceRevision:RECIPE_GRAPH,components:[{page:'home',component:RECIPE_NODE,capabilities:[{id:RECIPE_ID,kinds:['status','proposal'],inputs:[{name:'graph',kind:'reference',required:true,values:[]}],evidenceKinds:[],availability:'qualified'}]}]};}
export const recipeTarget=q=>q.page==='home'&&q.component===RECIPE_NODE&&q.capability===RECIPE_ID;
export function inspectRecipe(dir){
 try{
  if(typeof dir!=='string'||!isAbsolute(dir)||!lstatSync(dir).isDirectory()||lstatSync(dir).isSymbolicLink())return null;
  const files=Object.fromEntries(Object.entries(PINS).map(([name,pin])=>{const path=join(dir,name),st=lstatSync(path);if(!st.isFile()||st.isSymbolicLink()||st.size>100000)throw Error('unsafe file');const b=readFileSync(path);if(sha(b)!==pin)throw Error('pin mismatch');return [name,b]}));
  const prev=JSON.parse(files[PARENT+'.json']),cur=JSON.parse(files[RECIPE_GRAPH+'.json']);
  for(const [o,key] of [[prev,PARENT],[cur,RECIPE_GRAPH]]){const {digest:claim,...body}=o;if(claim!==key||digest(body)!==claim||o.owner!==RECIPE_OWNER||o.project!==RECIPE_SITE)throw Error('scope or digest mismatch')}
  if(prev.parent!==null||prev.revision!==0||cur.parent!==prev.digest||cur.revision!==1)throw Error('revision mismatch');
  const {digest:graphClaim,...graphBody}=cur.graph;
  if(digest(graphBody)!==graphClaim)throw Error('graph digest mismatch');
  const node=cur.graph.nodes.find(n=>n.id===RECIPE_NODE),seen=new Set();
  for(const n of cur.graph.nodes){if(seen.has(n.id)||!n.deps.every(d=>seen.has(d)))throw Error('non-topological graph');seen.add(n.id)}
  if(!node||node.state!=='qualified-candidate'||node.binding.id!==RECIPE_ID||node.binding.source!==PINS['storyboard.mjs']||node.params.requested!=='scroll-storyboard'||canonical(node.params.inputs.recipe)!==canonical(expectedRecipe))throw Error('unqualified recipe');
  return {graphDigest:graphClaim,nodeId:node.id,recipe:node.params.inputs.recipe,source:node.binding.source,evidence:node.binding.evidence,worker:PINS['worker.mjs'],pinsDigest:digest(PINS)};
 }catch{return null}
}
export function recipeResultsOK(result){
 const expected=[{progress:1,phase:'after',gain:0,shift:-12,mask:0},{progress:1,phase:'after',gain:1,shift:0,mask:0},{progress:.5,phase:'center',gain:1,shift:0,mask:0},{progress:.5,phase:'center',gain:1,shift:0,mask:0},{progress:0,phase:'before',gain:0,shift:12,mask:0},{progress:0,phase:'before',gain:1,shift:0,mask:0}];
 return Array.isArray(result)&&canonical(result)===canonical(expected)
}
export function runRecipe(dir,scope){
 if(canonical(inspectRecipe(dir))!==canonical(scope)||!scope)return {ok:false,reason:'recipe_pins_unavailable'};
 const proc=spawnSync(process.execPath,[join(dir,'worker.mjs'),canonical(scope.recipe)],{cwd:dir,env:{},encoding:'utf8',timeout:2000,maxBuffer:16384,windowsHide:true});
 if(proc.error||proc.status!==0||canonical(inspectRecipe(dir))!==canonical(scope))return {ok:false,reason:'recipe_worker_failed'};
 let result;try{result=JSON.parse(proc.stdout)}catch{return {ok:false,reason:'recipe_result_invalid'}}
 if(!recipeResultsOK(result))return {ok:false,reason:'recipe_result_invalid'};
 return {ok:true,result};
}
export function makeRecipeReceipt(row,q,reqDigest,instanceId,outcome,result,scope){
 const body={version:'axiom.site-dojo-runtime.offline.v1',checkerId:'original-storyboard-exact-six-fixtures-v1',dojoId:row.dojo_id,siteId:row.site_id,principalId:row.owner_id,sourceRevision:q.sourceRevision,requestId:q.requestId,requestDigest:reqDigest,instanceId,taskKind:'scoped-original-recipe-v1',graphDigest:scope.graphDigest,nodeId:scope.nodeId,recipeId:RECIPE_ID,sourcePin:scope.source,workerPin:scope.worker,evidencePin:scope.evidence,artifactPinsDigest:scope.pinsDigest,outcome,resultHash:result?digest(result):null,renderVerified:false,physicalGPUVerified:false,learnedModel:false,productionAuthorized:false};
 return {...body,receiptHash:digest(body)};
}
