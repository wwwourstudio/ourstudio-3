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

export {VERSION,validateManifest,statusResponse,canonical,digest,exact,id,parse,block,clone,AXIOM_MANIFEST_DIGEST,RECIPE_MANIFEST_DIGEST,TUTORIAL_MANIFEST_DIGEST,METAL_MANIFEST_DIGEST,target,resultOK,pinsOK,runCore,makeReceipt};
