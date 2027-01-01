import {useEffect,type RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Site,Message} from './builderData'
import type {RouteEntrance} from './components/PortalTransition'
import type {RepairQuestionBinding} from './repairQuestion'
import {auth} from './firebase'
import {buildDependencyMap} from './dependencyMap'
import {mapLeafAction} from './mapLeafAction'
import type {Set as Setter} from './workspaceComparisonTypes'
import type {workspaceSiteDagActions} from './workspaceSiteDagActions'

type Scope={systemUser:User|null;guest:boolean;authUser:User|null;verifiedAccountReady:boolean;cloudHydratedRef:RefObject<boolean>;cloudStatus:string;goalPassOwnerReady:(owner:string|null)=>boolean;hasDraft:boolean;workspaceView:'home'|'builder';routeLoading:RouteEntrance|null;activeRun:unknown;localBuildBusy:boolean;localBuildLock:RefObject<boolean>;editMode:boolean;hoverPreviewSite:Site|null;repairDraftRef:RefObject<RepairQuestionBinding|null>;messages:Message[];current:number;siteRef:RefObject<Site>;activeProjectId:string;attemptedAutomaticRepairs:RefObject<Set<string>>;setAutomaticRepairBlocked:Setter<{projectId:string;revision:number;ids:string[]}|null>;executeSiteNeoDag:ReturnType<typeof workspaceSiteDagActions>['executeSiteNeoDag']}
export function useWorkspaceAutomaticRepair({systemUser,guest,authUser,verifiedAccountReady,cloudHydratedRef,cloudStatus,goalPassOwnerReady,hasDraft,workspaceView,routeLoading,activeRun,localBuildBusy,localBuildLock,editMode,hoverPreviewSite,repairDraftRef,messages,current,siteRef,activeProjectId,attemptedAutomaticRepairs,setAutomaticRepairBlocked,executeSiteNeoDag}:Scope){
  useEffect(()=>{
    if(systemUser||(!guest||auth.currentUser)&&!(authUser&&verifiedAccountReady&&cloudHydratedRef.current&&cloudStatus==='synced'&&goalPassOwnerReady(auth.currentUser?.uid??null))||!hasDraft||workspaceView!=='builder'||routeLoading!==null||activeRun||localBuildBusy||localBuildLock.current||editMode||hoverPreviewSite||repairDraftRef.current)return
    const latest=messages.at(-1)
    if(latest?.prompt==='Undo last change'&&latest.versionIndex===current)return
    if(latest&&(latest.clarifyingQuestions?.length&&!latest.clarifySubmitted||latest.footerSocialRequest?.status==='pending'||latest.capabilityInstall?.status==='pending'||latest.capabilityRemove?.status==='pending'||latest.planReview?.status==='pending'||latest.localBuildPlan&&!latest.localBuildReceipt))return
    const base=siteRef.current,initial=buildDependencyMap(base)
    const signature=activeProjectId+':'+current+':'+Object.values(initial.nodeMap).filter(n=>n.issues.length).map(n=>n.id+':'+n.issues.map(i=>i.id+':'+i.code).join(',')).join('|')
    if(attemptedAutomaticRepairs.current.has(signature))return
    const ids=Object.values(initial.nodeMap).filter(n=>mapLeafAction(base,n,{local:true,approved:false})?.kind==='local').map(n=>n.id)
    if(!ids.length)return
    if(attemptedAutomaticRepairs.current.size>=1000){setAutomaticRepairBlocked({projectId:activeProjectId,revision:current,ids});return}
    attemptedAutomaticRepairs.current.add(signature)
    void executeSiteNeoDag('repair',{source:'automatic',text:'Automatic exact dependency repair',nodeIds:ids})
  },[activeProjectId,current,hasDraft,workspaceView,routeLoading,activeRun,localBuildBusy,editMode,hoverPreviewSite,messages,cloudStatus,authUser?.uid,verifiedAccountReady,systemUser])
}
