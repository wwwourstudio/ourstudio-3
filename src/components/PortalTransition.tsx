import { useEffect, useLayoutEffect, useRef, useState, type RefObject, type CSSProperties } from 'react'
import { BrandLogo } from './BrandLogo'
import { LoaderPointerLens } from './LoaderPointerLens'
import { WaveguideBackground, WAVEGRID_SPACING } from '../WaveguideBackground'
import {ROUTE_MARK_MS,readInitialMark,resetInitialMark} from '../routeMarkClock'
import './PortalTransitionExit.css'

export type RouteEntrance = { id: number; portal: boolean; verifiedBuild?: boolean; opening?: 'new'|'saved'; waitForPreview?: boolean; restoreAccount?: boolean }
const MIN_MARK_MS = ROUTE_MARK_MS
const MAX_SHELL_WAIT_MS = 2800 // If a preview asset stalls, reveal its shell rather than trapping the user.
const REVEAL_MS = 1100
const BACKGROUND_FADE_MS = 500
const DESTINATION_PREPAINT_MS = 720 // Let the destination paint under the tail of the outgoing wave.

/**
 * Loading is real readiness, not a synthetic progress bar. The bounded,
 * short reveal starts only after the route shell and initial preview are ready
 * (or the shell wait limit; slow assets may continue normally).
 */
export function PortalTransition({ entrance, ready, target, onReveal, onDone }: {
  entrance:RouteEntrance
  ready:boolean
  target:RefObject<HTMLDivElement|null>
  onReveal?:()=>void
  onDone:()=>void
}) {
  const [phase,setPhase]=useState<'loading'|'reveal'|'fade'>('loading')
  const [markElapsed]=useState(()=>entrance.id===0?readInitialMark():0)
  useLayoutEffect(()=>{resetInitialMark()},[entrance.id])
  const started=useRef<number|null>(null)
  const doneRef=useRef(onDone)
  doneRef.current=onDone
  const revealRef=useRef(onReveal);revealRef.current=onReveal
  const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [renderer,setRenderer]=useState<'none'|'canvas2d'|'fallback'>('none')
  const coverRef=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const query=window.matchMedia('(prefers-reduced-motion: reduce)')
    const update=()=>setReduced(query.matches)
    query.addEventListener('change',update)
    return ()=>query.removeEventListener('change',update)
  },[])
  useEffect(()=>{
    if(phase!=='loading')return
    started.current??=performance.now()
    let frame=0,frame2=0
    const advance=()=>{
      // Two rendered frames ensure the actual target has mounted / painted.
      frame=requestAnimationFrame(()=>{frame2=requestAnimationFrame(()=>{
        if(!reduced)setPhase('reveal')
        else doneRef.current()
      })})
    }
    const elapsed=performance.now()-started.current
    const timer=window.setTimeout(advance,ready?(reduced?0:Math.max(0,MIN_MARK_MS-markElapsed-elapsed)):Math.max(0,MAX_SHELL_WAIT_MS-elapsed))
    return ()=>{window.clearTimeout(timer);cancelAnimationFrame(frame);cancelAnimationFrame(frame2)}
  },[phase,ready,entrance.portal,reduced,markElapsed])
  // Shared WaveguideBackground reports its actual finite frames; a bounded
  // deadline still releases an inert route if a tab suspends animation frames.
  const onWaveFrame=(progress:number,kind:'canvas2d'|'fallback')=>{
    const cover=coverRef.current
    if(!cover)return
    cover.dataset.portalRenderer=kind
    setRenderer(previous=>previous===kind?previous:kind)
    if(kind==='fallback'){
      // Match the actual Canvas2D grid origin instead of centering a tiled cell.
      const spacing=WAVEGRID_SPACING
      cover.style.setProperty('--portal-grid',`${spacing}px`)
      cover.style.setProperty('--portal-grid-offset',`${(window.innerWidth%spacing-spacing)/2}px ${(window.innerHeight%spacing-spacing)/2}px`)
    }
    cover.style.setProperty('--portal-progress',String(progress))
    cover.style.setProperty('--portal-radius',`${Math.round(progress*(Math.hypot(window.innerWidth,window.innerHeight)*.5+window.innerHeight*.28))}px`)
    cover.style.setProperty('--portal-fade',String(Math.min(1,progress/.10)*Math.min(1,(1-progress)/.2)))
    if(progress>=1)setPhase('fade')
  }
  useEffect(()=>{
    if(phase!=='reveal')return
    if(reduced){doneRef.current();return}
    const deadline=window.setTimeout(()=>setPhase('fade'),REVEAL_MS+140)
    return()=>window.clearTimeout(deadline)
  },[phase,reduced])
  // Paint the actual destination beneath the outgoing cover. Keep its existing
  // loading scene and inert controls until the cover is removed and the group
  // transitions settle. Account entrances target their enclosing scene too.
  const departing=phase!=='loading'
  useLayoutEffect(()=>{
    if(!departing||reduced)return
    const scene=target.current?.closest<HTMLElement>('[data-studio-route-scene]')
    if(!scene)return
    const timer=window.setTimeout(()=>scene.setAttribute('data-portal-revealing','true'),DESTINATION_PREPAINT_MS)
    return()=>{window.clearTimeout(timer);scene.removeAttribute('data-portal-revealing')}
  },[departing,reduced,target])
  useEffect(()=>{
    if(phase!=='fade')return
    if(reduced){doneRef.current();return}
    const cover=coverRef.current
    let finished=false
    const finish=()=>{if(!finished){finished=true;revealRef.current?.();doneRef.current()}}
    const ended=(event:AnimationEvent)=>{if(event.target===cover&&event.animationName==='os-portal-cover-fade')finish()}
    cover?.addEventListener('animationend',ended)
    const deadline=window.setTimeout(finish,BACKGROUND_FADE_MS+110)
    return()=>{finished=true;cover?.removeEventListener('animationend',ended);window.clearTimeout(deadline)}
  },[phase,reduced])
  return (
    <div ref={coverRef} role="status" aria-label="Loading OurStudio" data-portal-phase={phase} data-portal-renderer={renderer} data-route-pulse={phase==='reveal'?'once':undefined} className={`os-portal-cover os-portal-${phase}`}>
      <span className="sr-only">{phase==='loading'?(entrance.portal?(entrance.opening==='new'?'Opening builder':'Opening saved project'):'Loading OurStudio'):'Revealing OurStudio'}</span>
      {phase==='loading' ? <><LoaderPointerLens/><div data-loader-mark="true" data-mark-elapsed={markElapsed} style={{'--os-mark-elapsed':`${markElapsed}ms`} as CSSProperties} className="os-studio-loader os-page-mark os-route-mark relative z-10"><BrandLogo size="lg" showWordmark={false} animated/></div></> : <>
        {phase==='reveal'&&<>
          <div className="os-portal-fallback" aria-hidden="true"/>
          <WaveguideBackground pulseKey={0} interactive={false} background="#101012" oneShotMs={REVEAL_MS} onOneShotFrame={onWaveFrame}/>
        </>}
        <div className="os-portal-exit-ripple" data-portal-exit-ripple="true" aria-hidden="true"/>
        <div className="os-portal-mark-departure" aria-hidden="true"><BrandLogo size="lg" showWordmark={false} departing/></div>
      </>}
    </div>
  )
}
