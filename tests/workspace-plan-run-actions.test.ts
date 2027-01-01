import test from 'node:test'
import assert from 'node:assert/strict'
import type {SetStateAction} from 'react'
import {original,type Site,type Message,type Version} from '../src/builderData'
import {workspacePlanRunActions,type WorkspacePlanRunScope,type WorkspacePlanRunPorts,type WorkspaceActivePlanRun,type WorkspacePlanRunMeta} from '../src/workspacePlanRunActions'
import {stopWorkspaceActiveRun} from '../src/workspaceStopRun'
import {defaultApprovedPlanBuildPorts} from '../src/workspaceApprovedPlanBuild'
import {createLocalBuildPlan} from '../src/graphSiteCompiler'
import type {AiPlanResponse} from '../src/aiClient'
import {runAdvisoryPlan} from '../src/server/advisoryPlanner'
import {PLAN_PROTOCOL} from '../src/plannerContract'
const state=<T>(initial:T)=>{const ref={current:initial},history:T[]=[];return {ref,history,set:(v:SetStateAction<T>)=>{ref.current=typeof v==='function'?(v as (prior:T)=>T)(ref.current):v;history.push(structuredClone(ref.current))}}}
const variant=(name:string)=>({title:name,summary:name+' summary',swatch:'#334455',heroKicker:'Welcome',heroTitle:name+' title',heroSubtitle:name+' subtitle',heroCta:'Explore'})
const home:AiPlanResponse={stage:'homepage-ab',reply:'Choose a homepage.',brandName:'Fixture Studio',archetype:'services',variantA:variant('Option A'),variantB:variant('Option B')}
const moduleReply:AiPlanResponse={stage:'add-module',reply:'Blog planned.',module:{type:'blog',name:'Fixture Blog',slug:'fixture-blog',heading:'Journal',subtitle:'News and notes',items:[{title:'First post',summary:'Actual deterministic fixture'}]}}
const clarify:AiPlanResponse={stage:'clarify',reply:'More context needed.',questions:[{question:'What is the audience?',options:['Clients','Team']}]}
const review:AiPlanResponse={stage:'plan-review',reply:'Review the plan.',planReview:{title:'Fixture plan',summary:'Scope only',scopeItems:[{label:'Home',detail:'Owner-approved homepage'}],plannedSteps:['Build home','Verify dependencies']}}
function fixture(response:AiPlanResponse|Error|Promise<AiPlanResponse>){
 const site=structuredClone(original),siteRef={current:site},currentRef={current:0},versionsRef={current:[{site,label:'Initial'}] as Version[]},activeAbortRef={current:null as AbortController|null},activeRunMetaRef={current:null as WorkspacePlanRunMeta|null},runs=state<WorkspaceActivePlanRun|null>(null),messages=state<Message[]>([]),prompt=state('prompt'),logo=state(true),wave=state(0),notice=state(''),logs:unknown[]=[],commits:unknown[]=[],requests:unknown[]=[],focus={count:0}
 const scope:WorkspacePlanRunScope={siteRef,currentRef,versionsRef,activeProjectIdRef:{current:'fixture-project'},activeProjectName:'Fixture project',activeAbortRef,activeRunMetaRef,input:{current:{focus:()=>{focus.count++}} as unknown as HTMLTextAreaElement},setPrompt:prompt.set,setLogoStudioOpen:logo.set,setWavePulse:wave.set,setActiveRun:runs.set,setMessages:messages.set,setNotice:notice.set,addLog:(...a)=>logs.push(a),commitSite:(...a)=>{commits.push(a);siteRef.current=a[0];versionsRef.current.push({site:a[0],label:a[1]});currentRef.current=versionsRef.current.length-1}}
 const ports:WorkspacePlanRunPorts={...defaultApprovedPlanBuildPorts,createLocalBuildPlan,requestAiPlan:async r=>{requests.push({phase:r.phase,intent:r.intent,prompt:r.prompt,site:r.site,targetModuleType:r.targetModuleType,answeredAssumptions:r.answeredAssumptions});if(response instanceof Error)throw response;return response}}
 const stopScope=()=>({...scope,runIntervalRef:{current:null},runTimersRef:{current:[]},clearAiSkeleton:()=>{},activeRun:runs.ref.current})
 const result=()=>({messages:messages.ref.current,runHistory:runs.history,notice:notice.ref.current,logs,commits,requests,focus:focus.count,prompt:prompt.ref.current,logo:logo.ref.current,wave:wave.ref.current,activeRun:runs.ref.current,activeAbort:activeAbortRef.current,meta:activeRunMetaRef.current})
 return {scope,ports,result,stopScope,activeAbortRef,messages,runs,commits}
}
async function settled(f:ReturnType<typeof fixture>){for(let i=0;i<1000&&f.activeAbortRef.current;i++)await new Promise(r=>setTimeout(r,2));assert.equal(f.activeAbortRef.current,null)}
const run=async(f:ReturnType<typeof fixture>,phase:'auto'|'review'|'build',intent:'new-site'|'add-module'='new-site')=>{workspacePlanRunActions(f.scope,f.ports).runPlanFlow(phase,intent,'Create a website',intent==='add-module'?'blog':undefined,[{question:'Name',answer:'Fixture'}],4,['Approved step','Compile exact graph']);await settled(f);return f.result()}
test('ordinary planning clarification, review, and verified advisory remain non-mutating',async()=>{
 const a=await run(fixture(clarify),'auto');assert.equal(a.commits.length,0);assert.equal(a.messages[0].clarifyingQuestions?.[0].question,'What is the audience?');assert.equal(a.messages[0].todo?.stepItems?.at(-1)?.status,'waiting')
 const b=await run(fixture(review),'review');assert.equal(b.commits.length,0);assert.equal(b.messages[0].planReview?.status,'pending');assert.equal(b.messages[0].planReview?.clarifyMsgIndex,4)
 const facts=['identity','offer','contact','brand'].map(field=>({field,reference:'a'.repeat(64),source:'explicit-owner-reference'})),advisory=runAdvisoryPlan({protocol:PLAN_PROTOCOL,category:'clinic',phase:'review',answers:facts} as Parameters<typeof runAdvisoryPlan>[0]);assert.equal(advisory.stage,'planning-complete');const c=await run(fixture(advisory),'review');assert.equal(c.commits.length,0);assert.equal(c.messages[0].dependencyTimeline?.state,'plan-ready');assert.match(c.messages[0].reply,/No website has been generated/)
})
test('approved A/B and module builds retain actual existing compile/commit and snapshots',async()=>{
 const a=await run(fixture(home),'build');assert.equal(a.commits.length,1);assert.equal(a.messages[0].abChoices?.kind,'homepage');assert.equal(a.messages[0].abChoices?.a.site.title,'Option A title');assert.equal(a.messages[0].abChoices?.b.site.title,'Option B title');assert.equal(a.messages[0].versionIndex,1);assert.equal(a.messages[0].todo?.stepItems?.at(-1)?.status,'done')
 const b=await run(fixture(moduleReply),'build','add-module');assert.equal(b.commits.length,1);assert(b.messages[0].siteSnapshot?.modules?.some(x=>x.name==='Fixture Blog'));assert.match(b.messages[0].reply,/connected dependencies/)
})
test('premature build and failure preserve retry scope, stop aborts and commits nothing',async()=>{
 const a=await run(fixture(home),'auto');assert.equal(a.commits.length,0);assert(a.messages[0].todo?.failed);assert.match(a.messages[0].reply,/build before approval/);assert.equal(a.messages[0].retryBaseVersion,0)
 const b=await run(fixture(Error('Fixture planner unavailable')),'review');assert(b.messages[0].todo?.failed);assert.equal(b.messages[0].todo?.retryAction?.kind,'plan');assert.equal(b.commits.length,0)
 let resolve!:(v:AiPlanResponse)=>void;const f=fixture(new Promise(r=>resolve=r));workspacePlanRunActions(f.scope,f.ports).runPlanFlow('auto','new-site','Stop me');stopWorkspaceActiveRun(f.stopScope());resolve(home);await new Promise(r=>setTimeout(r,20));assert.equal(f.commits.length,0);assert.equal(f.messages.ref.current.length,1);assert(f.messages.ref.current[0].todo?.stopped);assert.equal(f.activeAbortRef.current,null)
})
// Optional exact baseline comparison generated solely for this refactor audit, not shipped as duplicate application code.
if(process.env.PLAN_RUN_BASELINE)test('exact original action body and extracted modules agree on observable results',async()=>{
 const old=await import(process.env.PLAN_RUN_BASELINE!) as {baselineRun:(scope:WorkspacePlanRunScope,ports:WorkspacePlanRunPorts)=>ReturnType<typeof workspacePlanRunActions>}
 const normalize=(v:unknown)=>JSON.parse(JSON.stringify(v,(k,x)=>['startedAt','elapsedMs','durationMs','processingElapsedMs'].includes(k)&&typeof x==='number'?'<time>':x))
 for(const [response,phase,intent] of [[clarify,'auto','new-site'],[review,'review','new-site'],[home,'build','new-site'],[moduleReply,'build','add-module'],[home,'auto','new-site'],[Error('Fixture failure'),'review','new-site']] as const){const a=fixture(response),b=fixture(response);const args=[phase,intent,'Create a website',intent==='add-module'?'blog':undefined,[{question:'Name',answer:'Fixture'}],4,['Approved step','Compile exact graph']] as const;old.baselineRun(a.scope,a.ports).runPlanFlow(args[0],args[1],args[2],args[3],args[4].map(x=>({...x})),args[5],[...args[6]]);workspacePlanRunActions(b.scope,b.ports).runPlanFlow(args[0],args[1],args[2],args[3],args[4].map(x=>({...x})),args[5],[...args[6]]);await Promise.all([settled(a),settled(b)]);assert.deepEqual(normalize(a.result()),normalize(b.result()))}
})
