import {useEffect,useMemo,useState,type RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Site,Version,Message} from './builderData'
import type {AccountDepContext} from './dependencyMap'
import {buildDependencyMap} from './dependencyMap'
import {auth} from './firebase'
import {bindSiteNeoDagScope} from './siteNeoDependencyDag'
import {neoIdForNode} from './neoDependencyDag'
import {deriveProjectChecklist} from './projectChecklist'
import type {ResponsiveEvidence} from './responsiveVerification'

type Scope={site:Site;versions:Version[];current:number;hasDraft:boolean;accountDepContext?:AccountDepContext;responsiveEvidence:ResponsiveEvidence|null;activeProjectId:string;activeProjectIdRef:RefObject<string>;authUser:User|null;messages:Message[];activeRun:unknown;localBuildBusy:boolean;guest:boolean;verifiedAccountReady:boolean;cloudStatus:string;automaticRepairBlocked:{projectId:string;revision:number;ids:string[]}|null;layoutKey:string}
export function useWorkspaceChecklist({site,versions,current,hasDraft,accountDepContext,responsiveEvidence,activeProjectId,activeProjectIdRef,authUser,messages,activeRun,localBuildBusy,guest,verifiedAccountReady,cloudStatus,automaticRepairBlocked,layoutKey}:Scope){
  const checklistGraph = useMemo(()=>hasDraft?buildDependencyMap(site,accountDepContext,responsiveEvidence):undefined,[versions,current,hasDraft,accountDepContext,responsiveEvidence])
  const neoBindingKey=useMemo(()=>JSON.stringify(Object.values(checklistGraph?.nodeMap??{}).filter(n=>!n.accountRoute&&n.id!=='group-account').map(n=>n.id).sort()),[checklistGraph])
  const [neoBindings,setNeoBindings]=useState<{projectId:string;owner:string|null;ids:Record<string,string>}|null>(null)
  useEffect(()=>{let live=true;const project=activeProjectId,owner=authUser?.uid??null;if(!hasDraft||(auth.currentUser?.uid??null)!==owner)return;void(async()=>{try{const scope=await bindSiteNeoDagScope(site,project,current,owner),ids=Object.fromEntries(await Promise.all((JSON.parse(neoBindingKey) as string[]).map(async id=>[id,await neoIdForNode(scope,id)] as const)));if(live&&activeProjectIdRef.current===project&&(auth.currentUser?.uid??null)===owner)setNeoBindings({projectId:project,owner,ids})}catch{}})();return()=>{live=false}},[activeProjectId,authUser?.uid,hasDraft,neoBindingKey])
  const checklist = useMemo(()=>deriveProjectChecklist({
    projectId:activeProjectId,revision:current,site,version:versions[current],messages,
    graph:checklistGraph,running:Boolean(activeRun)||localBuildBusy,
    humanWork:{automaticRepairEnabled:guest&&!auth.currentUser||Boolean(authUser&&verifiedAccountReady&&cloudStatus==='synced'),automaticRepairBlocked:automaticRepairBlocked?.projectId===activeProjectId&&automaticRepairBlocked.revision===current?automaticRepairBlocked.ids:[],responsiveUnavailable:responsiveEvidence?.key===layoutKey&&responsiveEvidence.state==='unknown'},
  }),[activeProjectId,current,versions,messages,checklistGraph,Boolean(activeRun),localBuildBusy,guest,authUser,automaticRepairBlocked,layoutKey,responsiveEvidence])
  return {checklistGraph,neoBindings,checklist}
}
