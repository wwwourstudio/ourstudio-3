import {useEffect} from 'react'
import type {User} from 'firebase/auth'
import {OWNER_LOCAL_ONLY} from './localOnlyMode'
import {isSystemGraphLocation} from './workspaceRoute'
import type {AccountViewId} from './dependencyMap'
import type {Set} from './workspaceComparisonTypes'

type Props={authUser:User|null;verifiedAccountReady:boolean;verifiedPlatformAdmin:boolean;privateAdminOwner:string|null;systemRouteEpoch:number;openPrivateAdmin:()=>void;setAuthModalView:Set<AccountViewId>;setAuthModalOpen:Set<boolean>}
export function usePrivateSystemRouteAdmission({authUser,verifiedAccountReady,verifiedPlatformAdmin,privateAdminOwner,systemRouteEpoch,openPrivateAdmin,setAuthModalView,setAuthModalOpen}:Props){
  useEffect(()=>{if(OWNER_LOCAL_ONLY||!isSystemGraphLocation(window.location))return;if(!authUser){setAuthModalView('signin');setAuthModalOpen(true);return}if(verifiedAccountReady&&verifiedPlatformAdmin&&privateAdminOwner!==authUser.uid){setAuthModalOpen(false);openPrivateAdmin()}},[authUser?.uid,verifiedAccountReady,verifiedPlatformAdmin,privateAdminOwner,systemRouteEpoch,openPrivateAdmin])
}
