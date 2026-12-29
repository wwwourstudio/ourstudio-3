import type { Message, Site, Version } from './builderData'
import type { DependencyCompileResult } from './dependencyMap'
import { requiresOwnerInput } from './dependencyMap'
import { RESPONSIVE_LEAF_ID } from './responsiveVerification'
import { capabilityReleaseBlockers } from './capabilityInstallFlow'
import { GRAPH_RECIPE_VERSION } from './graphSiteCompiler'
import { readSavedTimeline } from './dependencyTimeline'
import { resolveRepairQuestion } from './repairQuestion'
import { BRAND_KIT_LEAF } from './brandKitWorkflow'
import { requiredAnswerError } from './questionnaireSuggestions'
import { routineDependency,isOwnerAssumption,type HumanWorkOptions } from './humanDependencyWork'

export type ChecklistAction = { kind:'message'; index:number;questionIndex?:number } | { kind:'map'; nodeId:string } | { kind:'responsive' } | { kind:'review-release' } | { kind:'composer' }
export type ChecklistItem = { taskKind?:'assumption'|'approval'|'blocker'; key:string; label:string; detail:string; state:'answer'|'review'|'check'|'unavailable'; action?:ChecklistAction; priority:number }
function questionLabel(question:string){
 const q=question.toLowerCase()
 if(/business or practice name|business name|practice name/.test(q))return 'Add business name'
 if(/phone (number)?/.test(q))return 'Add phone'
 if(/street address|business address|physical address/.test(q))return 'Add address'
 if(/public contact method/.test(q))return 'Add public contact'
 if(/what services/.test(q))return 'Add services'
 if(/what products/.test(q))return 'Add products'
 if(/visual brand or style/.test(q))return 'Choose visual style'
 if(/what kind of website/.test(q))return 'Choose website type'
 return question
}
export type ProjectChecklist = { projectId:string; revision:number; items:ChecklistItem[]; next:ChecklistItem[] }

/** Local projection only. The actual questionnaire, compiler, responsive browser
 * receipt and release gate retain authority; no stored duplicate task state. */
export function deriveProjectChecklist(args:{projectId:string; revision:number; site:Site; version:Version; messages:readonly Message[]; graph?:DependencyCompileResult; running:boolean;humanWork?:HumanWorkOptions}):ProjectChecklist {
  const {projectId,revision,site,version,messages,graph,running}=args
  const items:ChecklistItem[]=[]
  const add=(item:ChecklistItem)=>items.push({...item,taskKind:item.taskKind??(item.state==='answer'?'assumption':item.state==='review'?'approval':'blocker')})
  const last=messages.length-1
  const pendingLeaves=new Set<string>()
  // Use exactly the same pending control conditions as the current chat renderer.
  for(const [i,m] of messages.entries()){
    if(m.clarifyingQuestions?.length&&!m.clarifySubmitted&&m.clarifyAction){
      const unanswered=m.clarifyingQuestions.map((q,questionIndex)=>({q,questionIndex})).filter(({q})=>Boolean(requiredAnswerError(q,q.answered??'',true)))
      for(const {q,questionIndex} of unanswered)add({key:'question:'+i+':'+questionIndex,label:questionLabel(q.question),detail:q.question,state:'answer',action:{kind:'message',index:i,questionIndex},priority:0})
      if(!unanswered.length)add({taskKind:'approval',key:'question:'+i,label:'Review answers',detail:'Submit your answers in chat to continue.',state:'review',action:{kind:'message',index:i},priority:0})
    }
    if(m.repairQuestion&&!m.clarifySubmitted&&m.clarifyingQuestions?.length&&resolveRepairQuestion(site,projectId,revision,m.repairQuestion)){
      const node=graph?.nodeMap[m.repairQuestion.nodeId]
      pendingLeaves.add(m.repairQuestion.nodeId)
      add({taskKind:node?.issues.some(i=>isOwnerAssumption(i,node))?'assumption':'blocker',key:'node:'+m.repairQuestion.nodeId,label:node?'Add '+node.label:'Answer required dependency',detail:'Continue the exact current owner question in chat.',state:'answer',action:{kind:'message',index:i},priority:0})
    }
    if(m.brandKitWorkflow?.status==='pending'&&m.brandKitWorkflow.projectId===projectId&&m.brandKitWorkflow.versionIndex===revision){
      pendingLeaves.add(BRAND_KIT_LEAF)
      add({key:'node:'+BRAND_KIT_LEAF,label:'Review Brand Kit',detail:'Continue the existing current Brand Kit review in chat.',state:'review',action:{kind:'message',index:i},priority:0})
    }
    if(m.footerSocialRequest?.status==='pending'&&m.footerSocialRequest.projectId===projectId&&m.footerSocialRequest.versionIndex===revision)add({key:'social:'+i,label:'Complete footer social links',detail:'Requested links need valid owner-provided HTTPS URLs or explicit removal.',state:'answer',action:{kind:'message',index:i},priority:1})
    if(m.capabilityInstall?.status==='pending')add({key:'capability:'+i,label:'Complete capability details',detail:'The requested capability needs its existing questionnaire completed.',state:'answer',action:{kind:'message',index:i},priority:1})
    if(m.capabilityRemove?.status==='pending'&&m.capabilityRemove.projectId===projectId&&m.capabilityRemove.versionIndex===revision)add({key:'removal:'+i,label:'Review capability removal',detail:'No removal occurs without your explicit confirmation in chat.',state:'review',action:{kind:'message',index:i},priority:2})
    if(m.planReview?.status==='pending')add({key:'review:'+i,label:'Review implementation plan',detail:'Review the existing plan and approve or revise it explicitly.',state:'review',action:{kind:'message',index:i},priority:2})
    if((site.buildPhase==='awaiting-clarification'||site.sourceKind==='axiom.local-preview.v2')&&i===last&&m.localBuildPlan&&!m.localBuildReceipt)add({key:'approval:'+i,label:'Review draft approval',detail:'Review the actual plan, then explicitly approve the bounded local build.',state:'review',action:{kind:'message',index:i},priority:2})
  }
  if(site.buildPhase==='awaiting-clarification'){
    if(!items.length&&!running){
      const current=messages[last],timeline=readSavedTimeline(current?.dependencyTimeline)
      if(timeline?.state==='blocked'||timeline?.state==='unverified'||timeline?.state==='plan-ready')
        add({key:'runtime',label:'Planning not available',detail:'The current plan does not have a qualified build action. Review the existing response.',state:'unavailable',action:{kind:'message',index:last},priority:2})
      else add({key:'brief',label:'Continue project brief',detail:'The draft has not been built yet. Continue the conversation.',state:'answer',action:{kind:'composer'},priority:2})
    }
  } else if(graph){
    const approved=site.sourceKind===GRAPH_RECIPE_VERSION&&messages.some(m=>m.localBuildPlan&&m.localBuildReceipt)
    const visit=(node:DependencyCompileResult['root'])=>{
      // Child dependencies first. Own issues only, not inherited aggregate counts.
      node.children.forEach(visit)
      if(!node.issues.length||pendingLeaves.has(node.id)||routineDependency(node,{...args.humanWork,site}))return
      if(node.id===RESPONSIVE_LEAF_ID){
        const failed=node.issues.some(issue=>issue.code==='RESPONSIVE_GEOMETRY_FAIL')
        add({taskKind:'blocker',key:'layout',label:failed?'Review responsive layout':'Browser check unavailable',detail:failed?'Measured layout issues remain. Inspect the affected screens.':'Automatic browser verification returned no exact receipt; layout is still unverified.',state:failed?'review':'unavailable',action:{kind:'map',nodeId:node.id},priority:failed?10:20})
        return
      }
      const repairCandidate=approved&&node.issues.every(i=>i.code==='EMPTY_COPY')&&(node.elementId==='about-body'||node.elementId==='footer-tagline')
      const error=node.issues.some(issue=>issue.severity==='error'&&!isOwnerAssumption(issue,node,approved))
      const owner=requiresOwnerInput(node)&&!repairCandidate&&node.issues.some(issue=>isOwnerAssumption(issue,node,approved))
      const storageBlocked=args.humanWork?.automaticRepairBlocked?.includes(node.id)
      add({taskKind:storageBlocked?'blocker':repairCandidate?'approval':owner?'assumption':'blocker',key:'node:'+node.id,label:storageBlocked?'Review unsaved repair: '+node.label:repairCandidate?'Restore approved '+node.label:owner?(node.id===BRAND_KIT_LEAF?'Complete Brand Kit':'Add '+node.label):'Review '+node.label,detail:storageBlocked?'The verified automatic repair could not be committed to owner storage. '+node.issues[0].message:node.issues[0].message,state:storageBlocked?'unavailable':owner?'answer':'review',action:{kind:'map',nodeId:node.id},priority:error?3:owner?(node.issues.some(i=>i.severity==='error')?4:6):repairCandidate?5:40})
    }
    visit(graph.root)
    for(const reason of capabilityReleaseBlockers(version.capabilityBindings,site))add({key:'endpoint:'+reason,label:'Connect live service',detail:reason,state:'unavailable',priority:20})
    // Release readiness belongs in Publish, not in chat's unfinished-work list.
  }
  items.sort((a,b)=>a.priority-b.priority)
  const next=running?[]:items.filter(item=>item.action).slice(0,1)
  return {projectId,revision,items,next}
}
