import assert from 'node:assert/strict'
import {checkedStagingIdentity,readApprovedStagingSnapshot,createFirebaseDojoStagingTransport} from '../src/server/firebaseDojoStagingTransport.ts'
import {preparePrivateProject} from '../src/privateProjectManifest.ts'
import {encodePlanInputWithBinding,questionsFor} from '../src/plannerContract.ts'
import {runAdvisoryPlan} from '../src/server/advisoryPlanner.ts'
import {createLocalBuildPlan,compileApprovedGraph} from '../src/graphSiteCompiler.ts'
const owner='fixture-owner',project='proj-fixture-alpha',checks=[]
const ok=(n,x)=>{assert.ok(x,n);checks.push(n)}
const category=process.argv[2]??'clinic';assert.ok(['clinic','service','catalog'].includes(category));
const binding=await encodePlanInputWithBinding({intent:'new-site',prompt:category==='catalog'?'build a product catalog website':category==='service'?'build a service business website':'build a doctor website',answeredAssumptions:questionsFor(category).map((q,i)=>({question:q.question,answer:['Clinic fixture','Public service','Contact fixture','Warm neutral'][i]}))})
const advisory=runAdvisoryPlan(binding.input);const plan=await createLocalBuildPlan(project,0,advisory.evidence,binding)
const base={id:project,name:'Fixture',updatedAt:'now',current:0,versions:[{site:{buildPhase:'awaiting-clarification'},label:'draft'}],messages:[{prompt:'question',reply:'plan',localBuildPlan:plan}]}
const docs=new Map,readPaths=[];const read=async p=>{readPaths.push(p);return docs.get(p)||null}
const populate=async p=>{const prepared=await preparePrivateProject(p);docs.clear();docs.set('projects/'+project,{ownerId:owner,schema:'private-project-v2',manifest:prepared.manifest,revision:prepared.revision});for(const s of prepared.snapshots)docs.set('projects/'+project+'/snapshots/'+s.digest,{...s,ownerId:owner});return JSON.parse(prepared.manifest)}
let m=await populate(base)
const target={purpose:'review-only-private-dojo-staging',projectId:'fixture-stage',databaseId:'(default)',ownerId:owner,projectRecordId:project,approvedPlanMessageDigest:m.messageRefs.at(-1)}
const claim={uid:owner,sub:owner,aud:target.projectId,iss:'https://securetoken.google.com/'+target.projectId,email_verified:true,firebase:{identities:{},sign_in_provider:'password'}}
ok('verified exact issuer audience subject claims accepted after SDK verification',checkedStagingIdentity(target,claim)?.uid===owner)
for(const [name,patch] of [['wrong uid',{uid:'someone'}],['wrong subject',{sub:'someone'}],['wrong audience',{aud:'other-stage'}],['wrong issuer',{iss:'https://securetoken.google.com/other-stage'}],['unverified email',{email_verified:false}],['unapproved tenant',{firebase:{...claim.firebase,tenant:'tenant'}}]])ok(name,checkedStagingIdentity(target,{...claim,...patch})===null)
const build=await readApprovedStagingSnapshot(target,read,owner,project);ok('exact saved build snapshot',build?.plan.seal===plan.seal&&build.index===0);ok('reads exactly manifest current version and selected plan message',readPaths.length===3)
readPaths.length=0;ok('wrong owner read refused before storage',await readApprovedStagingSnapshot(target,read,'foreign',project)===null&&readPaths.length===0)
ok('wrong project refused before storage',await readApprovedStagingSnapshot(target,read,owner,'proj-foreign')===null&&readPaths.length===0)
const record=docs.get('projects/'+project);docs.set('projects/'+project,{...record,revision:'0'.repeat(64)});ok('corrupt manifest refused',await readApprovedStagingSnapshot(target,read,owner,project)===null);docs.set('projects/'+project,record)
const msgpath='projects/'+project+'/snapshots/'+target.approvedPlanMessageDigest;const original=docs.get(msgpath);docs.set(msgpath,{...original,ownerId:'foreign'});ok('foreign plan document refused',await readApprovedStagingSnapshot(target,read,owner,project)===null);docs.set(msgpath,original)
const built=await compileApprovedGraph(plan,{projectId:project,baseVersion:0,planSeal:plan.seal,explicit:true});const edit=structuredClone(built.site);edit.textOverrides['about-body']='';m=await populate({...base,current:2,versions:[...base.versions,{site:built.site,label:'built'},{site:edit,label:'edit'}],messages:[...base.messages,{prompt:'approve',reply:'built',localBuildPlan:plan,localBuildReceipt:built.receipt,versionIndex:1}]})
const repairTarget={...target,approvedPlanMessageDigest:m.messageRefs.at(-1)}
const repaired=await readApprovedStagingSnapshot(repairTarget,read,owner,project);ok('exact saved edited version and prior approved receipt',repaired?.site.textOverrides['about-body']===''&&repaired.receipt.planSeal===plan.seal&&repaired.index===2)
ok('stale plan-only message cannot authorize repair',await readApprovedStagingSnapshot(target,read,owner,project)===null)
let denied=false;const prior=process.env.NODE_ENV;process.env.NODE_ENV='production';try{createFirebaseDojoStagingTransport(repairTarget,()=>true)}catch{denied=true}finally{if(prior===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=prior}
ok('SDK factory production refusal before initialization',denied)
denied=false;const former=process.env.FIREBASE_AUTH_EMULATOR_HOST;process.env.FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:1';try{createFirebaseDojoStagingTransport(repairTarget,()=>true)}catch{denied=true}finally{if(former===undefined)delete process.env.FIREBASE_AUTH_EMULATOR_HOST;else process.env.FIREBASE_AUTH_EMULATOR_HOST=former}
ok('SDK factory emulator refusal before initialization',denied)
console.log(JSON.stringify({passed:checks.length,checks,actualFirebaseCalls:0,actualIdentityVerification:false}))
