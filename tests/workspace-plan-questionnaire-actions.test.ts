import test from 'node:test'
import assert from 'node:assert/strict'
import {original,type Message,type Site,type SelectedElement} from '../src/builderData'
import {workspacePlanQuestionnaireActions} from '../src/workspace-interaction/workspacePlanQuestionnaireActions'

test('clarification preserves exact user inputs, blocks incomplete and active requests, and routes reviewed plans once',()=>{
 let messages:Message[]=[{prompt:'Add store',reply:'Questions',clarifyingQuestions:[{question:'Currency',options:['USD']},{question:'Shipping',options:['Local pickup']}],clarifyAction:{kind:'add-module',originalPrompt:'Add store',targetModuleType:'store',priorAnswers:[{question:'Currency',answer:'EUR'},{question:'Region',answer:'US'}]}}]
 let notice='',activeRun:unknown=null
 const calls:unknown[][]=[],prompts:unknown[][]=[]
 const setter=<T>(get:()=>T,put:(v:T)=>void)=>(value:T|((v:T)=>T))=>put(typeof value==='function'?(value as (v:T)=>T)(get()):value)
 const setMessages=setter(()=>messages,v=>messages=v)
 const actions=()=>workspacePlanQuestionnaireActions({setHoverPreviewSite:()=>{},setBrandingTab:()=>{},setLogoStudioOpen:()=>{},setSelectedItems:()=>{},setMobilePanel:()=>{},setNotice:setter(()=>notice,v=>notice=v),chat:{current:null},runPrompt:(...args)=>{prompts.push(args)},setMessages,messages,activeRun,openGuidedBrandKit:async()=>{},siteRef:{current:original},activeProjectIdRef:{current:'site-a'},currentRef:{current:0},commitVerifiedLocalRepair:()=>false,runPlanFlow:(...args)=>{calls.push(args)},addLog:()=>{},handleChooseAB:()=>{}})
 actions().handleSubmitClarifyingQuestions(0);assert.match(notice,/answer every question/);assert.equal(calls.length,0)
 actions().handleAnswerClarifyingQuestion(0,0,' USD ',true);assert.equal(messages[0].clarifyingQuestions?.[0].answered,'USD');assert.equal(messages[0].clarifyingQuestions?.[0].isCustom,true)
 actions().handleAnswerClarifyingQuestion(0,1,' Local pickup ');activeRun={running:true};actions().handleSubmitClarifyingQuestions(0);assert.equal(calls.length,0)
 activeRun=null;actions().handleSubmitClarifyingQuestions(0);assert.equal(messages[0].clarifySubmitted,true)
 assert.deepEqual(calls,[['review','add-module','Add store','store',[{question:'Currency',answer:'USD'},{question:'Region',answer:'US'},{question:'Shipping',answer:'Local pickup'}],0]])
 messages.push({prompt:'Review',reply:'Review',planReview:{title:'Store',summary:'Review',intent:'add-module',originalPrompt:'Add store',targetModuleType:'store',scopeItems:[],decisions:[{question:'Currency',answer:'USD'}],plannedSteps:['Build'],status:'pending',clarifyMsgIndex:0}})
 actions().handleApprovePlan(1);assert.equal(messages[1].planReview?.status,'approved');assert.deepEqual(calls[1],['build','add-module','Add store','store',[{question:'Currency',answer:'USD'}],0,['Build']])
 actions().handleApprovePlan(1);assert.equal(calls.length,2)
 actions().handleRetryAction({kind:'edit',prompt:'Repair exact title'});assert.deepEqual(prompts,[['Repair exact title']])
 actions().handleRetryAction({kind:'plan',phase:'review',intent:'add-module',originalPrompt:'Add store',targetModuleType:'store',answeredAssumptions:[],clarifyMsgIndex:0});assert.deepEqual(calls[2],['review','add-module','Add store','store',[],0])
 actions().handleAdjustPlanAnswers(1);assert.equal(messages[1].planReview?.status,'dismissed');assert.equal(messages[0].clarifySubmitted,false)
})

test('follow-up opens exact brand tool or routes prompt without making an implicit edit',()=>{
 let messages:Message[]=[],hover:Site|null=original,logo=false,selected:SelectedElement[]=[],notice='',tab='',panel=''
 const prompts:unknown[][]=[]
 const actions=workspacePlanQuestionnaireActions({setHoverPreviewSite:value=>{hover=typeof value==='function'?value(hover):value},setBrandingTab:value=>{tab=String(value)},setLogoStudioOpen:value=>{logo=Boolean(value)},setSelectedItems:value=>{selected=typeof value==='function'?value(selected):value},setMobilePanel:value=>{panel=String(value)},setNotice:value=>{notice=String(value)},chat:{current:null},runPrompt:(...args)=>{prompts.push(args)},setMessages:value=>{messages=typeof value==='function'?value(messages):value},messages,activeRun:null,openGuidedBrandKit:async()=>{},siteRef:{current:original},activeProjectIdRef:{current:'site-a'},currentRef:{current:0},commitVerifiedLocalRepair:()=>false,runPlanFlow:()=>{},addLog:()=>{},handleChooseAB:()=>{}})
 actions.handleFollowUp({label:'Add FAQ',prompt:'Add FAQ'});assert.deepEqual(prompts,[['Add FAQ',[]]]);assert.equal(hover,null);assert.equal(panel,'chat');assert.equal(logo,false)
})
