import type { Message, Site, Version } from './builderData'
import type { DependencyCompileResult } from './dependencyMap'
import { requiresOwnerInput } from './dependencyMap'
import { RESPONSIVE_LEAF_ID } from './responsiveVerification'
import { capabilityReleaseBlockers } from './capabilityInstallFlow'
import { GRAPH_RECIPE_VERSION } from './graphSiteCompiler'
import { readSavedTimeline } from './dependencyTimeline'

export type ChecklistAction = { kind:'message'; index:number } | { kind:'map'; nodeId:string } | { kind:'responsive' } | { kind:'review-release' } | { kind:'composer' }
export type ChecklistItem = { key:string; label:string; detail:string; state:'answer'|'review'|'check'|'unavailable'; action?:ChecklistAction; priority:number }
export type ProjectChecklist = { projectId:string; revision:number; items:ChecklistItem[]; next:ChecklistItem[] }

/** Local projection only. The actual questionnaire, compiler, responsive browser
 * receipt and release gate retain authority; no stored duplicate task state. */
export function deriveProjectChecklist(args:{projectId:string; revision:number; site:Site; version:Version; messages:readonly Message[]; graph?:DependencyCompileResult; running:boolean}):ProjectChecklist {
  const {projectId,revision,site,version,messages,graph,running}=args
  const items:ChecklistItem[]=[]
  const add=(item:ChecklistItem)=>items.push(item)
  const last=messages.length-1
  // Use exactly the same pending control conditions as the current chat renderer.
  for(const [i,m] of messages.entries()){
    if(m.clarifyingQuestions?.length&&!m.clarifySubmitted&&m.clarifyAction){
      const unanswered=m.clarifyingQuestions.filter(q=>!q.answered?.trim()).length
      add({key:'question:'+i,label:unanswered?'Answer required details':'Review answers',detail:unanswered?`${unanswered} required answer${unanswered===1?'':'s'} remain in chat.`:'Submit your answers in chat to continue.',state:'answer',action:{kind:'message',index:i},priority:0})
    }
    if(m.footerSocialRequest?.status==='pending'&&m.footerSocialRequest.projectId===projectId&&m.footerSocialRequest.versionIndex===revision)add({key:'social:'+i,label:'Complete footer social links',detail:'Requested links need valid owner-provided HTTPS URLs or explicit removal.',state:'answer',action:{kind:'message',index:i},priority:1})
    if(m.capabilityInstall?.status==='pending')add({key:'capability:'+i,label:'Complete capability details',detail:'The requested capability needs its existing questionnaire completed.',state:'answer',action:{kind:'message',index:i},priority:1})
    if(m.capabilityRemove?.status==='pending'&&m.capabilityRemove.projectId===projectId&&m.capabilityRemove.versionIndex===revision)add({key:'removal:'+i,label:'Review capability removal',detail:'No removal occurs without your explicit confirmation in chat.',state:'review',action:{kind:'message',index:i},priority:2})
    if(m.planReview?.status==='pending')add({key:'review:'+i,label:'Review implementation plan',detail:'Review the existing plan and approve or revise it explicitly.',state:'review',action:{kind:'message',index:i},priority:2})
    if(site.buildPhase==='awaiting-clarification'&&i===last&&m.localBuildPlan&&!m.localBuildReceipt)add({key:'approval:'+i,label:'Review draft approval',detail:'Review the actual plan, then explicitly approve the bounded local build.',state:'review',action:{kind:'message',index:i},priority:2})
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
      if(!node.issues.length)return
      if(node.id===RESPONSIVE_LEAF_ID){
        const failed=node.issues.some(issue=>issue.code==='RESPONSIVE_GEOMETRY_FAIL')
        add({key:'layout',label:failed?'Review responsive layout':'Check responsive layout',detail:failed?'Measured layout issues remain. Inspect the affected screens.':'A current browser check is required for this revision.',state:failed?'review':'check',action:failed?{kind:'map',nodeId:node.id}:{kind:'responsive'},priority:30})
        return
      }
      const repairCandidate=approved&&(node.elementId==='about-body'||node.elementId==='footer-tagline')
      const error=node.issues.some(issue=>issue.severity==='error')
      const owner=error&&requiresOwnerInput(node)&&!repairCandidate
      add({key:'node:'+node.id,label:repairCandidate?'Review approved repair':owner?'Review required '+node.label:'Review '+node.label,detail:node.issues[0].message,state:owner?'answer':'review',action:{kind:'map',nodeId:node.id},priority:owner?3:repairCandidate?4:error?10:40})
    }
    visit(graph.root)
    for(const reason of capabilityReleaseBlockers(version.capabilityBindings,site))add({key:'endpoint:'+reason,label:'Connect live service',detail:reason,state:'unavailable',priority:20})
    // Don't promote a structural compile or old publication flag to release success.
    // The existing explicit review checks ownership and actual release authority.
    if(graph.compiled&&!items.some(item=>item.state==='answer'||item.state==='unavailable'||item.key==='layout'))
      add({key:'release',label:'Review release',detail:'Local checks are not a live release. Review ownership, connection and server qualification before publishing.',state:'review',action:{kind:'review-release'},priority:50})
  }
  items.sort((a,b)=>a.priority-b.priority)
  const next=running?[]:items.filter(item=>item.action).slice(0,1)
  return {projectId,revision,items,next}
}
