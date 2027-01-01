import {useEffect,type RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {ProjectRecord} from './projectStorage'
import {isSystemGraphLocation,readWorkspaceLocation,workspaceRouteProject} from './workspaceRoute'
import type {useWorkspaceRouteEntrance} from './useWorkspaceRouteEntrance'
import type {Set} from './workspaceComparisonTypes'

type Props=Pick<ReturnType<typeof useWorkspaceRouteEntrance>,'transitionWorkspace'|'showRouteLoader'>&{projects:ProjectRecord[];activeProjectId:string;privateAdminOwner:string|null;adminRouteAttempt:RefObject<number>;setSystemRouteEpoch:Set<number>;setPrivateAdminOwner:Set<string|null>;launchLockRef:RefObject<boolean>;setWorkspaceView:Set<'home'|'builder'>;authUser:User|null;cloudHydratedRef:RefObject<boolean>;guestInventoryUnavailable:boolean;navigateWorkspace:(projectId?:string,replace?:boolean)=>unknown;switchProject:(projectId:string,navigate?:boolean)=>unknown}
export function useWorkspaceRouteHistory({projects,activeProjectId,privateAdminOwner,adminRouteAttempt,setSystemRouteEpoch,setPrivateAdminOwner,transitionWorkspace,showRouteLoader,launchLockRef,setWorkspaceView,authUser,cloudHydratedRef,guestInventoryUnavailable,navigateWorkspace,switchProject}:Props){
  useEffect(() => {
    const onPopState = () => {
      adminRouteAttempt.current++;if(isSystemGraphLocation(window.location)){setSystemRouteEpoch(n=>n+1);return}const leavingAdmin=privateAdminOwner!==null;setPrivateAdminOwner(null);
      const location = readWorkspaceLocation(window.location)
      if (location.view === 'home') {
        if(!transitionWorkspace('home',null)&&leavingAdmin)showRouteLoader({portal:false})
        launchLockRef.current = false
        setWorkspaceView('home')
        return
      }
      if((authUser&&!cloudHydratedRef.current)||(guestInventoryUnavailable))return
      const target=workspaceRouteProject(projects,location.projectId,activeProjectId)
      if (!target) {
        navigateWorkspace(undefined, true)
        return
      }
      if(!transitionWorkspace('builder',target.id)&&leavingAdmin)showRouteLoader({portal:false,waitForPreview:true})
      switchProject(target.id, false)
      setWorkspaceView('builder')
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [projects, activeProjectId, privateAdminOwner])
}
