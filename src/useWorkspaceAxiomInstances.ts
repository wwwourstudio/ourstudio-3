import {useEffect,useState} from 'react'
import type {User} from 'firebase/auth'
import {bindAxiomInstancePair,type AxiomInstancePair} from './axiomSiteInstance'
import {SYSTEM_PROJECT_ID} from './protectedSystemProject'

/** Host and active-site binding remain distinct and abandon late receipts. */
export function useWorkspaceAxiomInstances(authUser:User|null,activeProjectId:string,systemUser:User|null){
  const [hostInstancePair,setHostInstancePair]=useState<AxiomInstancePair|null>(null)
  const [siteInstancePair,setSiteInstancePair]=useState<AxiomInstancePair|null>(null)
  useEffect(()=>{
    let alive=true
    const scope=authUser?`private:${authUser.uid}`:'guest'
    void bindAxiomInstancePair('ourstudio-host',scope,'ourstudio-shell').then(pair=>{if(alive)setHostInstancePair(pair)}).catch(()=>{})
    return()=>{alive=false}
  },[authUser?.uid])
  useEffect(()=>{
    let alive=true
    const scope=authUser?`private:${authUser.uid}`:'guest'
    void bindAxiomInstancePair('site',scope,systemUser?SYSTEM_PROJECT_ID:activeProjectId).then(pair=>{if(alive)setSiteInstancePair(pair)}).catch(()=>{})
    return()=>{alive=false}
  },[authUser?.uid,activeProjectId,systemUser?.uid])
  return {hostInstancePair,siteInstancePair}
}
