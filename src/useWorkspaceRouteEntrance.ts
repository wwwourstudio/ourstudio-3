import { useEffect,useLayoutEffect, useRef, useState } from 'react'
import {loadProjectsState,freshProjectsState,type ProjectRecord} from './projectStorage'
import {isSystemGraphLocation,readWorkspaceLocation,workspaceHref,workspaceRouteProject} from './workspaceRoute'
import type { RouteEntrance } from './components/PortalTransition'

/** Owner-keyed workspace route lifecycle; never remounts the workspace on editor actions. */
export function useWorkspaceRouteEntrance(workspaceView:'home'|'builder',activeProjectId:string){
  // A single loader follows actual workspace page identity, not edits, modal
  // controls, preview navigation, or other ordinary in-page interactions.
  const routeSequence = useRef(0)
  const workspaceViewRef = useRef(workspaceView)
  const workspaceProjectRef=useRef<string|null>(workspaceView==='builder'?activeProjectId:null)
  const routeTargetRef = useRef<HTMLDivElement>(null)
  const completedEntranceRef=useRef<RouteEntrance|null>(null)
  const [routeLoading,setRouteLoading]=useState<RouteEntrance|null>(()=>({id:0,portal:workspaceView==='builder',waitForPreview:workspaceView==='builder'}))
  const [routePreviewReady,setRoutePreviewReady]=useState<number|null>(null)
  const [routeSettledId,setRouteSettledId]=useState<number|null>(null)
  const [routeParticleKey,setRouteParticleKey]=useState(0)
  const routeScene:'loading'|'settled'|'entering'=routeLoading?'loading':routeSettledId===routeSequence.current?'settled':'entering'
  function showRouteLoader(options:Omit<RouteEntrance,'id'>) {
    if(routeTargetRef.current?.contains(document.activeElement)&&document.activeElement instanceof HTMLElement)document.activeElement.blur()
    completedEntranceRef.current=null
    setRouteLoading({id:++routeSequence.current,...options})
  }
  function transitionWorkspace(nextView:'home'|'builder',nextProject:string|null,verifiedBuild=false,opening:'new'|'saved'='saved') {
    const previous=workspaceViewRef.current
    const changed=previous!==nextView||(nextView==='builder'&&workspaceProjectRef.current!==nextProject)
    if(changed)showRouteLoader({portal:previous==='home'&&nextView==='builder',waitForPreview:nextView==='builder',verifiedBuild,opening})
    workspaceViewRef.current=nextView
    workspaceProjectRef.current=nextProject
    return changed
  }
  function finishRouteLoader(entrance:RouteEntrance) {
    if(routeSequence.current!==entrance.id)return
    completedEntranceRef.current=entrance
    setRouteLoading(null)
  }
  // Commit the uncovered destination first. A RAF scheduled by the loader's
  // animationend can otherwise run before React removes its inert overlay,
  // leaving the route stuck in entering forever. Monitor only committed groups.
  useLayoutEffect(()=>{
    const entrance=completedEntranceRef.current,root=routeTargetRef.current
    if(routeScene!=='entering'||!entrance||!root||routeSequence.current!==entrance.id)return
    let cancelled=false,frame=0,frame2=0
    const complete=()=>{
      if(cancelled||routeSequence.current!==entrance.id||routeTargetRef.current!==root)return
      setRouteSettledId(entrance.id)
      if(['home','builder'].includes(root.dataset.studioRouteView??'')&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)setRouteParticleKey(entrance.id+1)
    }
    const inspect=()=>{
      if(cancelled)return
      const moving=root.getAnimations?.({subtree:true}).filter(animation=>{
        if(typeof CSSTransition==='undefined'||!(animation instanceof CSSTransition))return false
        const element=(animation.effect as KeyframeEffect|null)?.target
        return element instanceof Element&&element.matches('[data-studio-route-group],.os-studio-chat,.os-studio-preview,header')&&['opacity','translate'].includes(animation.transitionProperty)
      })??[]
      if(moving.length)void Promise.allSettled(moving.map(animation=>animation.finished)).then(complete)
      else complete()
    }
    frame=requestAnimationFrame(()=>{frame2=requestAnimationFrame(inspect)})
    // A suspended browser must not leave the workspace permanently inert.
    const deadline=window.setTimeout(complete,1200)
    return()=>{cancelled=true;cancelAnimationFrame(frame);cancelAnimationFrame(frame2);window.clearTimeout(deadline)}
  },[routeScene])
  useLayoutEffect(()=>{
    const entrance=completedEntranceRef.current,root=routeTargetRef.current
    if(routeScene!=='settled'||!entrance||!root||root.inert||routeSequence.current!==entrance.id)return
    completedEntranceRef.current=null
    if(document.activeElement!==root&&root.contains(document.activeElement))return
    const account=entrance.restoreAccount?root.querySelector<HTMLElement>('[aria-label="Account menu"]'):null
    ;(account??root).focus({preventScroll:true})
  },[routeScene])
  return {workspaceViewRef,workspaceProjectRef,routeTargetRef,routeLoading,routePreviewReady,setRoutePreviewReady,routeParticleKey,routeScene,showRouteLoader,transitionWorkspace,finishRouteLoader}
}

/** Startup admission waits for a known guest inventory. Owner hydration and
 * protected system routes retain their separate authorization lifecycle. */
export function useWorkspaceInitialRoute(guest:boolean){
 const [initialStore]=useState(()=>guest?loadProjectsState():freshProjectsState())
 const unavailable=guest&&'inventoryUnavailable' in initialStore
 const [projects,setProjects]=useState<ProjectRecord[]>(initialStore.projects)
 const [initialRouteProject]=useState(()=>{
  const location=readWorkspaceLocation(window.location)
  return guest&&!unavailable&&location.view==='builder'?workspaceRouteProject(initialStore.projects,location.projectId,initialStore.activeId):undefined
 })
 const [workspaceView,setWorkspaceView]=useState<'home'|'builder'>(initialRouteProject?'builder':'home')
 const [activeProjectId,setActiveProjectId]=useState(initialRouteProject?.id??initialStore.activeId)
 useEffect(()=>{
  if(guest&&!unavailable&&!isSystemGraphLocation(window.location)&&readWorkspaceLocation(window.location).view==='builder'&&!initialRouteProject)window.history.replaceState(null,'',workspaceHref())
 },[])
 return {initialStore,projects,setProjects,workspaceView,setWorkspaceView,activeProjectId,setActiveProjectId,guestInventoryUnavailable:unavailable}
}
