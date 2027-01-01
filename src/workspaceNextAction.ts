import type {RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Site,Message} from './builderData'
import {buildDependencyMap,type AccountDepContext} from './dependencyMap'
import {auth} from './firebase'
import {nextLeafAction,type BuilderNextAction} from './builderNextActions'
import {queueQuestionBlock as composerQuestionBlock} from './promptQueue'
import {GRAPH_RECIPE_VERSION} from './graphSiteCompiler'
import {RESPONSIVE_LEAF_ID,type ResponsiveEvidence} from './responsiveVerification'
import type {ProjectChecklist} from './projectChecklist'
import type {Set} from './workspaceComparisonTypes'
import type {workspaceMapDiagnosticActions} from './workspaceMapDiagnosticActions'

type Scope={activeRun:unknown;localBuildBusy:boolean;activeProjectIdRef:RefObject<string>;currentRef:RefObject<number>;checklist:ProjectChecklist;authUser:User|null;revealMapQuestion:(index:number,questionIndex?:number)=>void;setMobilePanel:Set<'chat'|'preview'>;input:RefObject<HTMLTextAreaElement|null>;siteRef:RefObject<Site>;accountDepContext?:AccountDepContext;responsiveEvidenceRef:RefObject<ResponsiveEvidence|null>;setNotice:Set<string>;localMessagesRef:RefObject<Message[]>;guest:boolean;openGuidedBrandKit:()=>Promise<void>;openMapOwnerInput:(id:string)=>void;handleQuickFixFromLog:ReturnType<typeof workspaceMapDiagnosticActions>['handleQuickFixFromLog'];formatTime:()=>string;setMessages:Set<Message[]>}
export function workspaceNextAction({activeRun,localBuildBusy,activeProjectIdRef,currentRef,checklist,authUser,revealMapQuestion,setMobilePanel,input,siteRef,accountDepContext,responsiveEvidenceRef,setNotice,localMessagesRef,guest,openGuidedBrandKit,openMapOwnerInput,handleQuickFixFromLog,formatTime,setMessages}:Scope){
  // Next-move pills operate in chat. Only an explicitly requested Map action
  // elsewhere may open Map Mode.
  function openNextAction(action:BuilderNextAction){
    if(activeRun||localBuildBusy||activeProjectIdRef.current!==checklist.projectId||currentRef.current!==checklist.revision||(auth.currentUser?.uid??null)!==(authUser?.uid??null))return
    const item=checklist.items.find(x=>x.key===action.item.key)
    if(!item)return
    if(item?.action?.kind==='message'){revealMapQuestion(item.action.index,item.action.questionIndex);return}
    if(item?.action?.kind==='composer'){setMobilePanel('chat');input.current?.focus();return}
    const nodeId=item.action?.kind==='map'?item.action.nodeId:item.action?.kind==='responsive'?RESPONSIVE_LEAF_ID:null
    if(!nodeId)return
    const base=siteRef.current,project=activeProjectIdRef.current,revision=currentRef.current
    const graph=buildDependencyMap(base,accountDepContext,responsiveEvidenceRef.current),node=graph.nodeMap[nodeId]
    if(!node||!node.issues.length){setNotice('That dependency changed. Current suggestions will refresh.');return}
    const currentMessages=localMessagesRef.current
    if(composerQuestionBlock(currentMessages)){revealMapQuestion(currentMessages.length-1);setNotice('Complete or cancel the required chat decision first.');return}
    const route=nextLeafAction(base,node,{local:guest&&!auth.currentUser,approved:base.sourceKind===GRAPH_RECIPE_VERSION&&currentMessages.some(m=>m.localBuildPlan&&m.localBuildReceipt)})
    {
      if(route.kind==='brand'){void openGuidedBrandKit();return}
      if(route.kind==='answer'){openMapOwnerInput(node.id);return}
      if(route.kind==='restore'||route.kind==='local'){
        void handleQuickFixFromLog({level:node.ownStatus==='error'?'error':'warning',depNodeId:node.id,source:'Dojo next action',message:node.issues[0].message,id:0,time:formatTime()},true)
        return
      }
      // Responsive verification is automatic. A measured failure or unavailable
      // receipt is reported in chat, not presented as a routine user action.
    }
    const details=node.issues.length?node.issues.map(i=>i.severity+': '+i.message).join(' '):'No current static issue is recorded for this node.'
    const reply='Dependency: '+node.label+' ['+node.id+']. '+details+' '+(route.kind==='responsive'?'Automatic browser verification has not cleared this exact issue. No corrective geometry is inferred.':route.detail)+' No website change has been made.'
    const existing=currentMessages.findIndex(m=>!m.prompt&&m.reply===reply)
    if(existing>=0){revealMapQuestion(existing);return}
    setMessages(prev=>{
      if(activeProjectIdRef.current!==project||currentRef.current!==revision||JSON.stringify(siteRef.current)!==JSON.stringify(base)||prev.some(m=>!m.prompt&&m.reply===reply))return prev
      return [...prev,{prompt:'',reply}]
    })
    revealMapQuestion(currentMessages.length)
  }
  return {openNextAction}
}
