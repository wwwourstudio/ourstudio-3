import {useState,useRef,useMemo,useCallback,useEffect} from 'react'
import type {User} from 'firebase/auth'
import {auth} from './firebase'
import {checkOwnerAdminGraphAccess} from './firebaseOwnerAdminAccess'
import {useSystemEditorScope} from './useSystemEditorScope'
import {useWorkspaceSystemPresentation} from './useWorkspaceSystemPresentation'
import {isSystemGraphLocation,SYSTEM_PREVIEW_HREF,systemWorkspaceReturnState,systemWorkspaceReturnProject} from './workspaceRoute'
import type {useWorkspaceRouteEntrance} from './useWorkspaceRouteEntrance'
import type {ProjectRecord} from './projectStorage'
import type {Set} from './workspaceComparisonTypes'

type RouteScope=Pick<ReturnType<typeof useWorkspaceRouteEntrance>,'workspaceViewRef'|'workspaceProjectRef'|'showRouteLoader'>&{authUser:User|null;setMobilePanel:Set<'chat'|'preview'>;setNotice:Set<string>;projects:ProjectRecord[];readCloudHydrated:()=>boolean;switchProject:(projectId:string,navigate?:boolean)=>unknown;navigateWorkspace:(projectId?:string,replace?:boolean)=>unknown}
/** Existing private owner route admission, stale-attempt invalidation and exact
 * return-project confinement. The owner-keyed workspace remains its lifetime. */
export function usePrivateSystemWorkspaceAuthority({authUser,setMobilePanel,setNotice,workspaceViewRef,workspaceProjectRef,showRouteLoader,projects,readCloudHydrated,switchProject,navigateWorkspace}:RouteScope){
  const [privateAdminOwner,setPrivateAdminOwner]=useState<string|null>(null)
  const systemUser=authUser&&privateAdminOwner===authUser.uid?authUser:null
  const systemScope=useSystemEditorScope(systemUser)
  const sourceHomeHandoff=useRef<{owner:string;text:string;attachment?:File}|null>(null)
  useEffect(()=>{if(sourceHomeHandoff.current?.owner!==authUser?.uid)sourceHomeHandoff.current=null},[authUser?.uid])
  const systemPresentation=useWorkspaceSystemPresentation(systemUser,systemScope,{setMobilePanel,setNotice})

  const [verifiedPlatformAdmin,setVerifiedPlatformAdmin]=useState(false)
  const privateAdminToken=useMemo(()=>async()=>{
    if(!authUser||auth.currentUser?.uid!==authUser.uid)throw Error('Account changed.')
    const token=await authUser.getIdToken()
    if(auth.currentUser?.uid!==authUser.uid)throw Error('Account changed.')
    return token
  },[authUser])
  const adminRouteAttempt=useRef(0),[systemRouteEpoch,setSystemRouteEpoch]=useState(0)
  const openPrivateAdmin=useCallback(()=>{if(!authUser||auth.currentUser?.uid!==authUser.uid)return;const attempt=++adminRouteAttempt.current,from=window.location.pathname+window.location.search;void checkOwnerAdminGraphAccess(authUser).then(allowed=>{if(adminRouteAttempt.current!==attempt||auth.currentUser?.uid!==authUser.uid||window.location.pathname+window.location.search!==from)return;if(!allowed){setVerifiedPlatformAdmin(false);setNotice('Verified Super Admin graph access is unavailable.');return}if(!isSystemGraphLocation(window.location)){const returnProject=workspaceViewRef.current==='builder'?workspaceProjectRef.current??undefined:undefined;window.history.pushState(systemWorkspaceReturnState(authUser.uid,returnProject),'',SYSTEM_PREVIEW_HREF);setMobilePanel('preview')}showRouteLoader({portal:false});setPrivateAdminOwner(authUser.uid)}).catch(()=>{})},[authUser])
  useEffect(()=>{setVerifiedPlatformAdmin(false);if(!authUser)return;let active=true;const check=()=>{void checkOwnerAdminGraphAccess(authUser).then(ok=>{if(active){setVerifiedPlatformAdmin(ok)}})};check();window.addEventListener('ourstudio-local-admin-paired',check);window.addEventListener('focus',check);return()=>{active=false;window.removeEventListener('ourstudio-local-admin-paired',check);window.removeEventListener('focus',check)}},[authUser?.uid,privateAdminToken])
  const closePrivateAdmin=(homeOnly=false)=>{adminRouteAttempt.current++;const requested=homeOnly||!authUser?undefined:systemWorkspaceReturnProject(window.history.state,authUser.uid);const target=requested&&(!readCloudHydrated()||projects.some(p=>p.id===requested))?requested:undefined;setPrivateAdminOwner(null);if(target&&projects.some(p=>p.id===target))switchProject(target,false);navigateWorkspace(target,true);showRouteLoader({portal:false,waitForPreview:Boolean(target)})}

  return {privateAdminOwner,setPrivateAdminOwner,systemUser,systemScope,sourceHomeHandoff,systemPresentation,verifiedPlatformAdmin,privateAdminToken,adminRouteAttempt,systemRouteEpoch,setSystemRouteEpoch,openPrivateAdmin,closePrivateAdmin}
}
