// Offline research fixture only. No remote auth, listening server, keys, tools or publication.
import { readFileSync, existsSync, lstatSync, openSync, closeSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import {projectCapability,projectResultsOK,projectQualifiedCapabilities,inspectProjectGraph,projectManifest,projectTarget,runProjectGraph,projectReceipt} from './project-motion-runner.mjs';
import {capability} from './capability-catalog.mjs';
import {METAL_OWNER,METAL_SITE,METAL_GRAPH,METAL_ID,METAL_NODE,metalManifest,metalTarget,inspectMetal,runMetal,metalResultsOK,makeMetalReceipt} from './metal-runner.mjs';
import {RECIPE_OWNER,RECIPE_SITE,RECIPE_GRAPH,RECIPE_ID,RECIPE_NODE,recipeManifest,recipeTarget,inspectRecipe,runRecipe,recipeResultsOK,makeRecipeReceipt} from './recipe-runner.mjs';

import {TUTORIAL_OWNER,TUTORIAL_SITE,TUTORIAL_GRAPH,TUTORIAL_ID,TUTORIAL_NODE,tutorialManifest,tutorialTarget,inspectTutorial,runTutorial,tutorialResultsOK,makeTutorialReceipt} from './tutorial-runner.mjs';

import {STUDY_ID,studyNode,inspectStudyGraph,studyManifest,studyTarget,runStudy,studyResultOK,studyReceipt} from './study-runner.mjs';

const CONTRACT_URL = new URL('../axiom-site-v1/contract.mjs', import.meta.url);
const contractBytes = readFileSync(CONTRACT_URL);
const blobHash = createHash('sha1').update('blob '+contractBytes.length+'\0').update(contractBytes).digest('hex');
if (blobHash !== '6e659b54f05b3a14321274c1fd4c9c292a6c550a') throw new Error('Pinned site contract changed');
const { VERSION, validateManifest, statusResponse } = await import(CONTRACT_URL.href);

export const SCHEMA = 'axiom.site-dojo-runtime.offline.v1';
const sha = x => createHash('sha256').update(x).digest('hex');
const canonical = x => JSON.stringify(x, function(k,v) {
  if (v && typeof v === 'object' && !Array.isArray(v)) return Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]]));
  return v;
});
const digest = x => sha(canonical(x));
const exact = (x,keys) => !!x && typeof x==='object' && !Array.isArray(x) &&
  Object.keys(x).length===keys.length && keys.every(k=>Object.hasOwn(x,k));
const id = x => typeof x==='string' && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,95}$/.test(x);
const parse = (s,limit=65536) => {
  if(typeof s!=='string'||Buffer.byteLength(s)>limit) return null;
  try{return JSON.parse(s)}catch{return null}
};
const block = reason => ({version:SCHEMA,status:'blocked',reason,contract:null,instance:null,receipt:null,result:null,replayed:false});
const clone = x => JSON.parse(JSON.stringify(x));

const GOAL = '∀ a b cap : Nat, a + b ≤ cap → a ≤ cap ∧ b ≤ cap';
export const FIXTURE_HASH = sha(GOAL);
export const CORE_PINS = Object.freeze({
  'teacher-checkpoint.json':'4d78593fa9b1851af418bf2c50d5bcfc4bfe8841e3396d09b805a3f3ae494565',
  'heads.json':'d6d49848c573438edfbc6aaf28c2e3c6011b17ad170bfb3416c423596ee7c299',
  'neo-visual-adapter.npz':'65811958fd2090b12f20293e90c6c1fd62114439e7e56b2b13874be790910d1c',
  'neo_runtime.py':'9aae69118804c7e2abf73c41befbd09232214cf7747491fd17bcfb4e83611a2f',
  'axiom_core.py':'ca997030bd776edde0f6b15fe30536593e0583f4fee71b47ab505ac9f4e561d1'
});
const CORE_DIGEST = digest(CORE_PINS);
const revision = siteId => sha(SCHEMA+'/synthetic-manifest-context/'+siteId);
function manifest(siteId, page, component, capability, qualified=false) {
  return {version:VERSION,siteId,sourceRevision:revision(siteId),components:[{page,component,capabilities:[{
    id:capability,kinds:qualified?['status','proposal']:['status','help','proposal'],
    inputs:qualified?[{name:'fixture',kind:'reference',required:true,values:[]}]:[],
    evidenceKinds:[],availability:qualified?'qualified':'manual'
  }]}]};
}
// Examples only; IDs, source digests and capabilities are NOT production routes or releases.
const samples = {
  axiom:manifest('axiom-research-offline','research','native-math-smoke','fixed-nat-proposal',true),
  workbenchq:manifest('workbenchq-offline','lab','research','formal-help'),
  rmi:manifest('rmi-offline','factory','coach','music-help'),
  zeptoverse:manifest('zeptoverse-offline','world','studio','world-help'),
  gather:manifest('gather-offline','workspace','assistant','manual-help'),
  gardenia:manifest('gardenia-offline','workspace','assistant','manual-help'),
  cina:manifest('cina-offline','workspace','assistant','manual-help')
};
export const sampleManifests = () => clone(samples);
const AXIOM_MANIFEST_DIGEST=digest(samples.axiom);
const RECIPE_MANIFEST_DIGEST=digest(recipeManifest(VERSION));
const TUTORIAL_MANIFEST_DIGEST=digest(tutorialManifest(VERSION));
const METAL_MANIFEST_DIGEST=digest(metalManifest(VERSION));
const target = q=>q.page==='research'&&q.component==='native-math-smoke'&&q.capability==='fixed-nat-proposal';
const resultOK = x=>exact(x,['status','tactic','verified'])&&x.status==='proposal'&&
  ['grind','omega','linarith'].includes(x.tactic)&&x.verified===false;

function pinsOK(coreDir,pythonPath) {
  try {
    if(!isAbsolute(coreDir)||!isAbsolute(pythonPath)||!existsSync(pythonPath))return false;
    return Object.entries(CORE_PINS).every(([name,hash])=> {
      const file=join(coreDir,name); return lstatSync(file).isFile() && !lstatSync(file).isSymbolicLink() && sha(readFileSync(file))===hash;
    });
  } catch{return false}
}
// Strictly one constant fixture. No caller text, parameters, shell or tool invocation.
function runCore(coreDir,pythonPath) {
  if(!pinsOK(coreDir,pythonPath))return {ok:false,reason:'pinned_runtime_unavailable'};
  const proc=spawnSync(pythonPath,['-I','-B',join(coreDir,'axiom_core.py')],{
    cwd:coreDir,input:JSON.stringify({kind:'math_proposal',goal:GOAL}),encoding:'utf8',
    timeout:15000,maxBuffer:65536,env:{PATH:'/usr/bin:/bin',LANG:'C.UTF-8',PYTHONDONTWRITEBYTECODE:'1'}
  });
  if(proc.error||proc.status!==0||!pinsOK(coreDir,pythonPath))return {ok:false,reason:'pinned_worker_failed'};
  const result=parse(proc.stdout);
  if(!resultOK(result))return {ok:false,reason:'independent_shape_check_failed'};
  return {ok:true,result};
}
function makeReceipt(row,q,reqDigest,instanceId,outcome,result) {
  const base={version:SCHEMA,checkerId:'offline-fixed-proposal-shape-v1',
    dojoId:row.dojo_id,siteId:row.site_id,principalId:row.owner_id,
    sourceRevision:q.sourceRevision,requestId:q.requestId,requestDigest:reqDigest,
    instanceId,taskKind:'fixed-nat-math-proposal',fixtureHash:FIXTURE_HASH,
    corePinsDigest:CORE_DIGEST,outcome,proofVerified:false,
    resultHash:result?digest(result):null,productionAuthorized:false};
  return {...base,receiptHash:digest(base)};
}

export class OfflineRegistry {
  #db; #core; #python; #recipeDir; #metal; #projectGraph; #tutorialDir; #studyGraph; #sessions=new WeakMap();
  // Trusted local host configuration only. State directory must be private. No site inputs set paths.
  /** @param {{statePath:string,coreDir:string,pythonPath:string,recipeDir?:string|null,metalConfig?:object|null,projectGraph?:object|null,tutorialDir?:string|null,studyGraph?:object|null}} config */
  constructor({statePath,coreDir,pythonPath,recipeDir=null,metalConfig=null,projectGraph=null,tutorialDir=null,studyGraph=null}) {
    this.#studyGraph=studyGraph===null?null:clone(studyGraph);
    if(tutorialDir!==null&&(typeof tutorialDir!=='string'||!isAbsolute(tutorialDir)))throw Error('Absolute trusted tutorial directory required');
    this.#tutorialDir=tutorialDir;
    this.#projectGraph=projectGraph===null?null:clone(projectGraph);
    this.#metal=metalConfig===null?null:Object.freeze({...metalConfig});
    if(recipeDir!==null&&(typeof recipeDir!=='string'||!isAbsolute(recipeDir)))throw new Error('Absolute trusted recipe directory required');
    this.#recipeDir=recipeDir;
    if(!isAbsolute(statePath)||!isAbsolute(coreDir)||!isAbsolute(pythonPath))throw new Error('Absolute trusted paths required');
    const parent=lstatSync(dirname(statePath));
    if(!parent.isDirectory()||parent.isSymbolicLink()||(parent.mode&0o077)!==0)throw new Error('Private state directory required');
    if(!existsSync(statePath)){const fd=openSync(statePath,'wx',0o600);closeSync(fd);}
    const st=lstatSync(statePath);
    if(!st.isFile()||st.isSymbolicLink()||(st.mode&0o077)!==0)throw new Error('Private state file required');
    this.#core=coreDir; this.#python=pythonPath;
    const db=new DatabaseSync(statePath); this.#db=db;
    db.exec('PRAGMA busy_timeout=20000; PRAGMA foreign_keys=ON; PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL;');
    const ver=db.prepare('PRAGMA user_version').get().user_version;
    if(ver===0) {
      if(db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table'").get().n!==0){db.close();throw new Error('Unknown state schema')}
      db.exec(`BEGIN IMMEDIATE;
        CREATE TABLE dojos(site_id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, dojo_id TEXT UNIQUE NOT NULL,
          manifest_json TEXT NOT NULL, manifest_digest TEXT NOT NULL,
          request_count INTEGER NOT NULL DEFAULT 0, proposal_count INTEGER NOT NULL DEFAULT 0);
        CREATE TABLE requests(site_id TEXT NOT NULL REFERENCES dojos(site_id), request_id TEXT NOT NULL,
          request_digest TEXT NOT NULL, response_json TEXT NOT NULL, PRIMARY KEY(site_id,request_id));
        CREATE TABLE instances(instance_id TEXT PRIMARY KEY, site_id TEXT NOT NULL, request_id TEXT NOT NULL,
          outcome TEXT NOT NULL, receipt_json TEXT NOT NULL, UNIQUE(site_id,request_id),
          FOREIGN KEY(site_id,request_id) REFERENCES requests(site_id,request_id));
        PRAGMA user_version=1; COMMIT;`);
    } else if(ver!==1){db.close();throw new Error('Unknown state version')}
  }
  close(){this.#sessions=new WeakMap();this.#db.close()}
  #tx(fn) {this.#db.exec('BEGIN IMMEDIATE');try{const r=fn();this.#db.exec('COMMIT');return r}catch(e){this.#db.exec('ROLLBACK');throw e}}
  #site(siteId){return this.#db.prepare('SELECT * FROM dojos WHERE site_id=?').get(siteId)}
  // Explicit local admin action only; never exposed through dispatch. Not authentication.
  approveSite(ownerId,serializedManifest) {
    const m=parse(serializedManifest);
    if(m?.components?.some(c=>c.capabilities?.some(cap=>projectCapability(cap.id))))return {status:'blocked',reason:'explicit_project_enrollment_required'};
    if(m?.siteId===TUTORIAL_SITE||m?.components?.some(c=>c.capabilities?.some(cap=>cap.id===TUTORIAL_ID)))return {status:'blocked',reason:'explicit_tutorial_enrollment_required'};
    if(m?.components?.some(c=>c.capabilities?.some(cap=>cap.id===STUDY_ID)))return {status:'blocked',reason:'explicit_study_enrollment_required'};
    if(m?.siteId===METAL_SITE)return {status:'blocked',reason:'explicit_metal_enrollment_required'};
    if(m?.siteId===RECIPE_SITE)return {status:'blocked',reason:'explicit_recipe_enrollment_required'};
    return this.#approveSite(ownerId,m);
  }
  // Separate explicit trusted local enrollment for one original graph fixture.
  approveRecipeGraph(ownerId) {
    if(ownerId!==RECIPE_OWNER||!inspectRecipe(this.#recipeDir))return {status:'blocked',reason:'recipe_scope_unavailable'};
    return this.#approveSite(ownerId,recipeManifest(VERSION));
  }
  // Explicit trusted foreground physical-device qualification; not real account auth.
  approveMetalGraph(ownerId) {
    if(ownerId!==METAL_OWNER||!inspectMetal(this.#metal))return {status:'blocked',reason:'metal_scope_unavailable'};
    return this.#approveSite(ownerId,metalManifest(VERSION));
  }
  approveProjectGraph(ownerId) {
    const graph=inspectProjectGraph(this.#projectGraph);
    if(!graph||graph.ownerId!==ownerId)return {status:'blocked',reason:'project_scope_unavailable'};
    return this.#approveSite(ownerId,projectManifest(VERSION,graph));
  }
  approveTutorialGraph(ownerId) {
    if(ownerId!==TUTORIAL_OWNER||!inspectTutorial(this.#tutorialDir))return {status:'blocked',reason:'tutorial_scope_unavailable'};
    return this.#approveSite(ownerId,tutorialManifest(VERSION));
  }
  approveStudyGraph(ownerId) {
    const g=inspectStudyGraph(this.#studyGraph);
    if(!g||g.ownerId!==ownerId)return {status:'blocked',reason:'study_scope_unavailable'};
    return this.#approveSite(ownerId,studyManifest(VERSION,g));
  }
  #approveSite(ownerId,m) {
    if(!id(ownerId)||!validateManifest(m))return {status:'blocked',reason:'invalid_approval'};
    const md=digest(m);
    return this.#tx(()=>{
      const old=this.#site(m.siteId);
      if(old) {
        if(old.owner_id!==ownerId||old.manifest_digest!==md)return {status:'blocked',reason:'site_already_bound'};
        return {status:'approved',dojoId:old.dojo_id,replayed:true};
      }
      const dojoId=digest({version:SCHEMA,site:m.siteId,ownerId,manifestDigest:md});
      this.#db.prepare('INSERT INTO dojos(site_id,owner_id,dojo_id,manifest_json,manifest_digest) VALUES(?,?,?,?,?)')
        .run(m.siteId,ownerId,dojoId,canonical(m),md);
      return {status:'approved',dojoId,replayed:false};
    });
  }
  // A trusted local operator opens a nonserializable session. No password or key issuance.
  openLocalSession(siteId,ownerId) {
    const row=id(siteId)&&id(ownerId)?this.#site(siteId):null;
    if(!row||row.owner_id!==ownerId)return null;
    const token=Object.freeze(Object.create(null));
    this.#sessions.set(token,{siteId,ownerId,dojoId:row.dojo_id});
    return token;
  }
  #scope(token) {
    const s=this.#sessions.get(token);if(!s)return null;
    const row=this.#site(s.siteId);
    return row&&row.owner_id===s.ownerId&&row.dojo_id===s.dojoId?row:null;
  }
  #host(row,m,eligible,recipeEligible=false,metalEligible=false,projectEligible=false,tutorialEligible=false,studyEligible=null) {
    const scopes=m.components.flatMap(c=>c.capabilities.flatMap(cap=>cap.kinds.map(kind=>({page:c.page,component:c.component,capability:cap.id,kind}))));
    return {siteId:row.site_id,principalId:row.owner_id,authenticated:true,authorized:true,now:0,
      credential:{keyId:'offline-local-session',siteId:row.site_id,principalId:row.owner_id,credentialVersion:1,expiresAt:1,revoked:false,scopes},
      currentCredentialVersion:1,verifiedEvidence:[],
      qualifiedCapabilities:eligible?[{page:'research',component:'native-math-smoke',capability:'fixed-nat-proposal',sourceRevision:m.sourceRevision}]:recipeEligible?[{page:'home',component:RECIPE_NODE,capability:RECIPE_ID,sourceRevision:m.sourceRevision}]:metalEligible?[{page:'compute',component:METAL_NODE,capability:METAL_ID,sourceRevision:m.sourceRevision}]:projectEligible?projectQualifiedCapabilities(m.sourceRevision):tutorialEligible?[{page:'learning',component:TUTORIAL_NODE,capability:TUTORIAL_ID,sourceRevision:m.sourceRevision}]:studyEligible?[{page:'learning',component:studyNode(studyEligible.tutorial.id),capability:STUDY_ID,sourceRevision:m.sourceRevision}]:[]};
  }
  dispatch(token,serializedRequest) {
    const row=this.#scope(token);if(!row)return block('local_session_required');
    const q=parse(serializedRequest);if(!q||q.siteId!==row.site_id)return block('invalid_or_wrong_site');
    const m=JSON.parse(row.manifest_json);
    const fixtureSite=row.manifest_digest===AXIOM_MANIFEST_DIGEST;
    const eligible=fixtureSite&&pinsOK(this.#core,this.#python);
    const recipeSite=row.manifest_digest===RECIPE_MANIFEST_DIGEST&&row.owner_id===RECIPE_OWNER;
    const recipeScope=recipeSite?inspectRecipe(this.#recipeDir):null;
    const metalSite=row.manifest_digest===METAL_MANIFEST_DIGEST&&row.owner_id===METAL_OWNER;
    const metalScope=metalSite?inspectMetal(this.#metal):null;
    const graph=inspectProjectGraph(this.#projectGraph);
    const projectScope=graph&&row.owner_id===graph.ownerId&&row.manifest_digest===digest(projectManifest(VERSION,graph))?graph:null;
    const tutorialSite=row.manifest_digest===TUTORIAL_MANIFEST_DIGEST&&row.owner_id===TUTORIAL_OWNER;
    const tutorialScope=tutorialSite?inspectTutorial(this.#tutorialDir):null;
    const study=inspectStudyGraph(this.#studyGraph);
    const studyScope=study&&row.owner_id===study.ownerId&&row.manifest_digest===digest(studyManifest(VERSION,study))?study:null;
    const h=this.#host(row,m,eligible,!!recipeScope,!!metalScope,!!projectScope,!!tutorialScope,studyScope);
    const c=statusResponse(m,q,h);
    if(!c.receipt)return block(c.reason);
    if(fixtureSite&&target(q)&&q.inputs.fixture!==FIXTURE_HASH)return block('fixture_not_approved');
    if(recipeSite&&recipeTarget(q)&&q.inputs.graph!==RECIPE_GRAPH)return block('recipe_graph_not_approved');
    if(metalSite&&metalTarget(q)&&q.inputs.graph!==METAL_GRAPH)return block('metal_graph_not_approved');
    if(projectScope&&projectTarget(q)&&q.inputs.graph!==projectScope.digest)return block('project_graph_not_approved');
    if(tutorialSite&&tutorialTarget(q)&&q.inputs.graph!==TUTORIAL_GRAPH)return block('tutorial_graph_not_approved');
    if(studyScope&&studyTarget(q,studyScope)&&q.inputs.graph!==studyScope.digest)return block('study_graph_not_approved');
    const reqDigest=digest(q);
    return this.#tx(()=>{
      const prev=this.#db.prepare('SELECT request_digest,response_json FROM requests WHERE site_id=? AND request_id=?').get(row.site_id,q.requestId);
      if(prev){
        if(prev.request_digest!==reqDigest)return block('request_id_collision');
        const prior=JSON.parse(prev.response_json);
        if(recipeSite&&prior.instance&&(!recipeScope||!this.validateReceipt(token,serializedRequest,canonical(prior.receipt))))return block('recipe_receipt_unavailable');
        if(metalSite&&prior.instance&&(!metalScope||!this.validateReceipt(token,serializedRequest,canonical(prior.receipt))))return block('metal_receipt_unavailable');
        if(prior.instance?.taskKind?.startsWith('ourstudio-scoped-project-')&&(!projectScope||!this.validateReceipt(token,serializedRequest,canonical(prior.receipt))))return block('project_receipt_unavailable');
        if(tutorialSite&&prior.instance&&(!tutorialScope||!this.validateReceipt(token,serializedRequest,canonical(prior.receipt))))return block('tutorial_receipt_unavailable');
        if(prior.instance?.taskKind==='reviewed-original-study-kernel-v1'&&(!studyScope||!this.validateReceipt(token,serializedRequest,canonical(prior.receipt))))return block('study_receipt_unavailable');
        return {...prior,replayed:true};
      }
      let response={version:SCHEMA,status:c.status,reason:c.reason,contract:c,instance:null,receipt:null,result:null,replayed:false};
      // Contract eligibility alone does not execute a worker. Only the exact approved offline fixture proposal.
      if(c.status==='proposal'&&fixtureSite&&target(q)&&q.kind==='proposal'&&q.inputs.fixture===FIXTURE_HASH) {
        const instanceId=digest({version:SCHEMA,dojoId:row.dojo_id,requestId:q.requestId,requestDigest:reqDigest});
        const generated=runCore(this.#core,this.#python);
        const outcome=generated.ok?'proposal_generated':generated.reason;
        const result=generated.ok?generated.result:null;
        const receipt=makeReceipt(row,q,reqDigest,instanceId,outcome,result);
        response={version:SCHEMA,status:generated.ok?'proposal':'unavailable',reason:outcome,contract:c,
          instance:{instanceId,taskKind:'fixed-nat-math-proposal',state:generated.ok?'completed':'failed',ephemeral:true},receipt,result,replayed:false};
      }
      // Actual canonical Dojo registry dispatch to a separate bounded original recipe worker.
      if(c.status==='proposal'&&recipeScope&&recipeTarget(q)&&q.kind==='proposal'&&q.inputs.graph===RECIPE_GRAPH) {
        const instanceId=digest({version:SCHEMA,dojoId:row.dojo_id,requestId:q.requestId,requestDigest:reqDigest});
        const generated=runRecipe(this.#recipeDir,recipeScope);
        const outcome=generated.ok?'recipe_fixture_verified':generated.reason;
        const result=generated.ok?generated.result:null;
        const receipt=makeRecipeReceipt(row,q,reqDigest,instanceId,outcome,result,recipeScope);
        response={version:SCHEMA,status:generated.ok?'proposal':'unavailable',reason:outcome,contract:c,
          instance:{instanceId,taskKind:'scoped-original-recipe-v1',state:generated.ok?'completed':'failed',ephemeral:true},receipt,result,replayed:false};
      }
      if(c.status==='proposal'&&metalScope&&metalTarget(q)&&q.kind==='proposal'&&q.inputs.graph===METAL_GRAPH) {
        const instanceId=digest({version:SCHEMA,dojoId:row.dojo_id,requestId:q.requestId,requestDigest:reqDigest});
        const generated=runMetal(this.#metal,metalScope);
        const outcome=generated.ok?'metal_fixture_verified':generated.reason;
        const result=generated.ok?generated.result:null;
        const receipt=makeMetalReceipt(row,q,reqDigest,instanceId,outcome,result,metalScope);
        response={version:SCHEMA,status:generated.ok?'proposal':'unavailable',reason:outcome,contract:c,
          instance:{instanceId,taskKind:'scoped-foreground-metal-u32-v1',state:generated.ok?'completed':'failed',ephemeral:true},receipt,result,replayed:false};
      }
      if(c.status==='proposal'&&projectScope&&projectTarget(q)&&q.kind==='proposal'&&q.inputs.graph===projectScope.digest) {
        const instanceId=digest({version:SCHEMA,dojoId:row.dojo_id,requestId:q.requestId,requestDigest:reqDigest});
        const selected=capability(q.capability);
        const generated=runProjectGraph(projectScope,q.capability);
        const outcome=generated.ok?selected.outcome:generated.reason;
        const result=generated.ok?generated.result:null;
        const receipt=projectReceipt(row,q,reqDigest,instanceId,outcome,result,projectScope);
        response={version:SCHEMA,status:generated.ok?'proposal':'unavailable',reason:outcome,contract:c,
          instance:{instanceId,taskKind:selected.taskKind,state:generated.ok?'completed':'failed',ephemeral:true},receipt,result,replayed:false};
      }
      if(c.status==='proposal'&&tutorialScope&&tutorialTarget(q)&&q.kind==='proposal'&&q.inputs.graph===TUTORIAL_GRAPH) {
        const instanceId=digest({version:SCHEMA,dojoId:row.dojo_id,requestId:q.requestId,requestDigest:reqDigest});
        const generated=runTutorial(this.#tutorialDir,tutorialScope);
        const outcome=generated.ok?'tutorial_fixture_verified':generated.reason;
        const result=generated.ok?generated.result:null;
        const receipt=makeTutorialReceipt(row,q,reqDigest,instanceId,outcome,result,tutorialScope);
        response={version:SCHEMA,status:generated.ok?'proposal':'unavailable',reason:outcome,contract:c,
          instance:{instanceId,taskKind:'owned-tutorial-learning-recipe-v1',state:generated.ok?'completed':'failed',ephemeral:true},receipt,result,replayed:false};
      }
      if(c.status==='proposal'&&studyScope&&studyTarget(q,studyScope)&&q.kind==='proposal'&&q.inputs.graph===studyScope.digest) {
        const instanceId=digest({version:SCHEMA,dojoId:row.dojo_id,requestId:q.requestId,requestDigest:reqDigest});
        const generated=runStudy(studyScope);
        const outcome=generated.ok?'study_original_kernel_verified':generated.reason;
        const result=generated.ok?generated.result:null;
        const receipt=studyReceipt(row,q,reqDigest,instanceId,outcome,result,studyScope);
        response={version:SCHEMA,status:generated.ok?'proposal':'unavailable',reason:outcome,contract:c,
          instance:{instanceId,taskKind:'reviewed-original-study-kernel-v1',state:generated.ok?'completed':'failed',ephemeral:true},receipt,result,executionWindow:generated.executionWindow??null,replayed:false};
      }
      this.#db.prepare('INSERT INTO requests(site_id,request_id,request_digest,response_json) VALUES(?,?,?,?)').run(row.site_id,q.requestId,reqDigest,canonical(response));
      if(response.instance)this.#db.prepare('INSERT INTO instances(instance_id,site_id,request_id,outcome,receipt_json) VALUES(?,?,?,?,?)')
        .run(response.instance.instanceId,row.site_id,q.requestId,response.reason,canonical(response.receipt));
      this.#db.prepare('UPDATE dojos SET request_count=request_count+1,proposal_count=proposal_count+? WHERE site_id=?')
        .run(['proposal_generated','recipe_fixture_verified','metal_fixture_verified','project_motion_verified','project_peel_verified','tutorial_fixture_verified','study_original_kernel_verified'].includes(response.reason)?1:0,row.site_id);
      return response;
    });
  }
  // Separate deterministic local receipt check against durable accepted record; not a signature or native proof.
  validateReceipt(token,serializedRequest,serializedReceipt) {
    const row=this.#scope(token),q=parse(serializedRequest),receipt=parse(serializedReceipt);
    if(!row||!q||q.siteId!==row.site_id||!id(q.requestId))return false;
    const prev=this.#db.prepare('SELECT request_digest,response_json FROM requests WHERE site_id=? AND request_id=?').get(row.site_id,q.requestId);
    if(!prev||prev.request_digest!==digest(q))return false;
    const stored=JSON.parse(prev.response_json);
    if(!stored.instance||!stored.receipt||!receipt||canonical(receipt)!==canonical(stored.receipt))return false;
    const instance=this.#db.prepare('SELECT outcome,receipt_json FROM instances WHERE instance_id=? AND site_id=? AND request_id=?')
      .get(stored.instance.instanceId,row.site_id,q.requestId);
    if(!instance||instance.outcome!==stored.reason||instance.receipt_json!==canonical(stored.receipt))return false;
    if(stored.instance.taskKind==='reviewed-original-study-kernel-v1'){
      const g=inspectStudyGraph(this.#studyGraph);
      if(!g||row.owner_id!==g.ownerId||row.manifest_digest!==digest(studyManifest(VERSION,g))||!studyTarget(q,g)||q.inputs.graph!==g.digest)return false;
      if(stored.reason==='study_original_kernel_verified'?!studyResultOK(g,stored.result):stored.result!==null)return false;
      return canonical(receipt)===canonical(studyReceipt(row,q,prev.request_digest,stored.instance.instanceId,stored.reason,stored.result,g));
    }
    if(stored.instance.taskKind==='owned-tutorial-learning-recipe-v1'){
      const scope=inspectTutorial(this.#tutorialDir);
      if(!scope||row.manifest_digest!==TUTORIAL_MANIFEST_DIGEST||row.owner_id!==TUTORIAL_OWNER||!tutorialTarget(q)||q.inputs.graph!==TUTORIAL_GRAPH)return false;
      if(stored.reason==='tutorial_fixture_verified'?!tutorialResultsOK(stored.result,scope):stored.result!==null)return false;
      return canonical(receipt)===canonical(makeTutorialReceipt(row,q,prev.request_digest,stored.instance.instanceId,stored.reason,stored.result,scope));
    }
    if(stored.instance.taskKind?.startsWith('ourstudio-scoped-project-')){
      const selected=capability(q.capability);if(!selected||stored.instance.taskKind!==selected.taskKind)return false;
      const graph=inspectProjectGraph(this.#projectGraph);
      if(!graph||row.owner_id!==graph.ownerId||row.manifest_digest!==digest(projectManifest(VERSION,graph))||!projectTarget(q)||q.inputs.graph!==graph.digest)return false;
      if(stored.reason===selected.outcome?!projectResultsOK(q.capability,stored.result):stored.result!==null)return false;
      return canonical(receipt)===canonical(projectReceipt(row,q,prev.request_digest,stored.instance.instanceId,stored.reason,stored.result,graph));
    }
    if(stored.instance.taskKind==='scoped-foreground-metal-u32-v1'){
      const scope=inspectMetal(this.#metal);
      if(!scope||row.manifest_digest!==METAL_MANIFEST_DIGEST||row.owner_id!==METAL_OWNER||!metalTarget(q)||q.inputs.graph!==METAL_GRAPH)return false;
      if(stored.reason==='metal_fixture_verified'?!metalResultsOK(stored.result):stored.result!==null)return false;
      return canonical(receipt)===canonical(makeMetalReceipt(row,q,prev.request_digest,stored.instance.instanceId,stored.reason,stored.result,scope));
    }
    if(stored.instance.taskKind==='scoped-original-recipe-v1'){
      const scope=inspectRecipe(this.#recipeDir);
      if(!scope||row.manifest_digest!==RECIPE_MANIFEST_DIGEST||row.owner_id!==RECIPE_OWNER||!recipeTarget(q)||q.inputs.graph!==RECIPE_GRAPH)return false;
      if(stored.reason==='recipe_fixture_verified'?!recipeResultsOK(stored.result):stored.result!==null)return false;
      return canonical(receipt)===canonical(makeRecipeReceipt(row,q,prev.request_digest,stored.instance.instanceId,stored.reason,stored.result,scope));
    }
    if(stored.reason==='proposal_generated'&&!resultOK(stored.result))return false;
    if(stored.reason!=='proposal_generated'&&stored.result!==null)return false;
    return canonical(receipt)===canonical(makeReceipt(row,q,prev.request_digest,stored.instance.instanceId,stored.reason,stored.result));
  }
  snapshot(token) {
    const row=this.#scope(token);if(!row)return null;
    return {siteId:row.site_id,principalId:row.owner_id,dojoId:row.dojo_id,manifestDigest:row.manifest_digest,
      requestCount:row.request_count,proposalCount:row.proposal_count,
      instances:this.#db.prepare('SELECT instance_id,request_id,outcome FROM instances WHERE site_id=? ORDER BY request_id').all(row.site_id).map(x=>({...x})),
      productionAuthorized:false};
  }
}
