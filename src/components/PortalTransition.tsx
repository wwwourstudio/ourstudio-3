import { useEffect, useRef, useState, type RefObject } from 'react'
import { BrandLogo } from './BrandLogo'
import { LoaderPointerLens } from './LoaderPointerLens'
import type { GraphTimelineSnapshot } from '../dependencyTimeline'

export type RouteEntrance = { id: number; portal: boolean; verifiedBuild?: boolean; opening?: 'new'|'saved'; waitForPreview?: boolean; restoreAccount?: boolean }
const MIN_MARK_MS = 1400
const MAX_SHELL_WAIT_MS = 2500 // If a preview asset stalls, reveal its shell rather than trapping the user.
const REVEAL_MS = 950
const BACKGROUND_FADE_MS = 420

const vertex = `
attribute vec2 aPosition;
void main(){ gl_Position=vec4(aPosition,0.,1.); }
`
const fragment = `
precision mediump float;
uniform vec2 uResolution;
uniform float uProgress;
float hash(vec2 x){ return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float aspect=uResolution.x/uResolution.y;
  vec2 p=(uv-.5)*vec2(aspect,1.);
  float r=length(p);
  float farthest=length(vec2(aspect,1.))*.5;
  float t=clamp(uProgress,0.,1.);
  float front=(farthest+.28)*t;
  float wave=r-front;
  float halo=exp(-pow(wave/.052,2.));
  float wide=exp(-pow(wave/.085,2.));
  float fade=smoothstep(0.,.075,t)*(1.-smoothstep(.82,1.,t));
  vec2 direction=p/max(r,.001);
  vec2 warped=(p+direction*sin(wave*22.)*wide*.012)*vec2(48.);
  vec2 cell=floor(warped);
  vec2 jitter=vec2(hash(cell),hash(cell+17.3))-.5;
  float dotMask=(1.-smoothstep(.075,.14,length(fract(warped)-.5-jitter*.62)))*step(.47,hash(cell+2.));
  float particle=dotMask*wide*(.65+.35*hash(cell+6.))*fade;
  float filament=halo*.09*fade;
  vec3 dark=vec3(.062745,.062745,.070588);
  vec3 silver=vec3(.82,.825,.85);
  // Emit soft silver particles directly against the matching opaque dark cover.
  // Do not multiply their luminance by a second transparent reveal mask.
  gl_FragColor=vec4(mix(dark,silver,clamp(particle*.78+filament,0.,.86)),1.);
}
`
type Renderer = { draw:(progress:number)=>void; dispose:()=>void }
function makeRenderer(canvas:HTMLCanvasElement,pixelCap:number):Renderer|null {
  const context=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,depth:false,stencil:false,antialias:false, preserveDrawingBuffer:false})
  if(!context)return null
  const gl=context
  const shader=(type:number,source:string)=>{
    const handle=gl.createShader(type)
    if(!handle)return null
    gl.shaderSource(handle,source);gl.compileShader(handle)
    if(!gl.getShaderParameter(handle,gl.COMPILE_STATUS)){gl.deleteShader(handle);return null}
    return handle
  }
  const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment),program=gl.createProgram(),buffer=gl.createBuffer()
  const dispose=()=>{if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs)}
  if(!vs||!fs||!program||!buffer){dispose();return null}
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){dispose();return null}
  gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW)
  const position=gl.getAttribLocation(program,'aPosition'),resolution=gl.getUniformLocation(program,'uResolution'),progress=gl.getUniformLocation(program,'uProgress')
  if(position<0||!resolution||!progress){dispose();return null}
  gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0)
  function draw(t:number){
    if(gl.isContextLost())throw new Error('WebGL context lost')
    const width=Math.max(1,window.innerWidth),height=Math.max(1,window.innerHeight)
    const ratio=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(pixelCap/(width*height)))
    const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio))
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    gl.viewport(0,0,w,h);gl.uniform2f(resolution,w,h);gl.uniform1f(progress,t)
    gl.drawArrays(gl.TRIANGLES,0,6)
  }
  return {draw,dispose}
}

/**
 * A procedural displacement map only: no DOM rasterization, screenshot,
 * framebuffer readback, preview pixels, network, or user data.
 * SVG feDisplacementMap applies this vector field temporarily to the actual DOM.
 */
function makeWarpMap(){
  const canvas=document.createElement('canvas')
  const size=40;canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')
  if(!ctx)return null
  const pixels=ctx.createImageData(size,size)
  return (progress:number,aspect:number)=>{
    const farthest=Math.hypot(aspect,1)*.5,front=(farthest+.28)*progress
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const px=(x/(size-1)-.5)*aspect,py=y/(size-1)-.5,r=Math.hypot(px,py)
      const d=r-front,envelope=Math.exp(-Math.pow(d/.11,2))
      const a=envelope*Math.sin(d*22)*(1-progress)*.32
      const n=(y*size+x)*4
      pixels.data[n]=128+255*a*px/Math.max(r,.001)
      pixels.data[n+1]=128+255*a*py/Math.max(r,.001)
      pixels.data[n+2]=128;pixels.data[n+3]=255
    }
    ctx.putImageData(pixels,0,0)
    return canvas.toDataURL('image/png')
  }
}


const statusLabel = {pending:'Not started',working:'Checking',complete:'Checked',waiting:'Needs your answer',unavailable:'Unavailable'} as const
const stageLabel=['Scope','Inputs','Plan','Build'] as const
function PortalGraphProgress({ snapshot,title }: {snapshot:GraphTimelineSnapshot;title:string}) {
  const points=[20,94,168,242]
  return <div className="w-[min(15rem,76vw)] text-center" aria-label={title}>
    <p className="mb-2 text-xs font-medium tracking-wide text-white/80">{title}</p>
    <svg viewBox="0 0 262 28" className="block w-full" aria-hidden="true">
      {points.slice(0,-1).map((x,i)=><path key={x} d={`M${x+9} 14H${points[i+1]-9}`} stroke={snapshot.steps[i]==='complete'&&snapshot.steps[i+1]==='complete'?'#d8d8dc':'#45454b'} strokeWidth="1.25" strokeLinecap="round"/>)}
      {points.map((x,i)=>{
        const state=snapshot.steps[i]??'pending',color=state==='complete'||state==='working'?'#efeff2':state==='waiting'?'#e4bb83':state==='unavailable'?'#d78b8b':'#505057'
        return <g key={x} data-portal-stage={stageLabel[i]} data-portal-status={state}>
          <circle cx={x} cy="14" r="7.5" stroke={color} strokeWidth="1.5" fill={state==='complete'?color:'#151517'}/>
          {state==='working'&&<circle cx={x} cy="14" r="3" fill={color} className="motion-safe:animate-pulse"/>}
          {state==='complete'&&<path d={`M${x-3} 14l2.2 2.2 4-4`} fill="none" stroke="#171719" strokeWidth="1.3" strokeLinecap="round"/>}
        </g>
      })}
    </svg>
    <ol className="mt-1 grid grid-cols-4 gap-1 text-center text-[10px] text-white/55" aria-label="Dependency stages">{stageLabel.map((label,i)=><li key={label} aria-label={`${label}: ${statusLabel[snapshot.steps[i]??'pending']}`}>{label}</li>)}</ol>
  </div>
}
/**
 * Loading is real readiness, not a synthetic progress bar. The bounded,
 * short reveal starts only after the route shell and initial preview are ready
 * (or the shell wait limit; slow assets may continue normally).
 */
export function PortalTransition({ entrance, ready, target, progress, onReveal, onDone }: {
  entrance:RouteEntrance
  ready:boolean
  target:RefObject<HTMLDivElement|null>
  progress?:GraphTimelineSnapshot
  onReveal?:()=>void
  onDone:()=>void
}) {
  const [phase,setPhase]=useState<'loading'|'reveal'|'fade'>('loading')
  const started=useRef<number|null>(null)
  const doneRef=useRef(onDone)
  doneRef.current=onDone
  const revealRef=useRef(onReveal);revealRef.current=onReveal
  const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [renderer,setRenderer]=useState<'none'|'webgl'|'fallback'>('none')
  const canvasRef=useRef<HTMLCanvasElement>(null)
  const coverRef=useRef<HTMLDivElement>(null)
  const warpRef=useRef<SVGFEImageElement>(null)
  const id='os-entry-warp-'+entrance.id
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
    const timer=window.setTimeout(advance,ready?(reduced?0:Math.max(0,MIN_MARK_MS-elapsed)):Math.max(0,MAX_SHELL_WAIT_MS-elapsed))
    return ()=>{window.clearTimeout(timer);cancelAnimationFrame(frame);cancelAnimationFrame(frame2)}
  },[phase,ready,entrance.portal,reduced])
  useEffect(()=>{
    if(phase!=='reveal')return
    if(reduced){doneRef.current();return}
    const canvas=canvasRef.current,cover=coverRef.current,root=target.current
    if(!canvas||!cover){doneRef.current();return}
    let gl:Renderer|null=null
    try{gl=makeRenderer(canvas,entrance.portal?720_000:300_000);gl?.draw(0)}catch{gl?.dispose();gl=null}
    // The first pulse frame is painted before the solid matching cover opens.
    cover.dataset.portalRenderer=gl?'webgl':'fallback'
    setRenderer(gl?'webgl':'fallback')
    let warp:ReturnType<typeof makeWarpMap>=null
    try{if(entrance.portal)warp=makeWarpMap()}catch{/* CSS reveal remains available */}
    const previousFilter=root?.style.filter||''
    let frame=0,animationStart=performance.now(),lastWarp=-100,finished=false
    const restore=()=>{if(root)root.style.filter=previousFilter}
    const fallback=()=>{gl?.dispose();gl=null;restore();cover.dataset.portalRenderer='fallback';setRenderer('fallback')}
    const contextLost=(event:Event)=>{event.preventDefault();fallback()}
    canvas.addEventListener('webglcontextlost',contextLost)
    if(gl&&root&&warp&&warpRef.current){warpRef.current.setAttribute('href',warp(0,window.innerWidth/Math.max(1,window.innerHeight)));root.style.filter=`url(#${id})`}
    const render=(now:number)=>{
      if(finished)return
      const t=Math.min(1,(now-animationStart)/REVEAL_MS)
      // Keep the prepared destination hidden for the entire single pulse.
      // The shared callback reveals the UI only once the loader has finished.
      cover.style.setProperty('--portal-progress',String(t))
      // CSS fallback expands a genuine local radial reveal; no pretend shader.
      cover.style.setProperty('--portal-radius',`${Math.round(t*(Math.hypot(window.innerWidth,window.innerHeight)*.5+window.innerHeight*.28))}px`)
      cover.style.setProperty('--portal-fade',String(Math.min(1,t/.075)*Math.min(1,(1-t)/.18)))
      if(gl){
        try {gl.draw(t);if(now-lastWarp>65&&warp&&warpRef.current){lastWarp=now;warpRef.current.setAttribute('href',warp(t,window.innerWidth/Math.max(1,window.innerHeight)))}}
        catch{fallback()}
      }
      if(t<1)frame=requestAnimationFrame(render)
      else{finished=true;restore();setPhase('fade')}
    }
    // A suspended tab / paused RAF must not leave an inert overlay forever.
    const deadline=window.setTimeout(()=>{if(!finished){finished=true;restore();setPhase('fade')}},REVEAL_MS+140)
    frame=requestAnimationFrame(render)
    return ()=>{finished=true;cancelAnimationFrame(frame);window.clearTimeout(deadline);canvas.removeEventListener('webglcontextlost',contextLost);gl?.dispose();restore()}
  },[phase,reduced,id,target,entrance.portal])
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
      <span className="sr-only">{phase==='loading'?'Loading OurStudio':'Revealing OurStudio'}</span>
      {phase==='loading' ? <><LoaderPointerLens/><div className="relative z-10 flex flex-col items-center gap-5">
        <div className="os-studio-loader os-page-mark os-route-mark"><BrandLogo size="lg" showWordmark={false} animated/></div>
        {entrance.verifiedBuild ? <PortalGraphProgress snapshot={{state:'draft-ready',steps:['complete','complete','complete','complete']}} title="Dependency graph built · Success!" /> : entrance.portal && entrance.opening==='new' && progress?.state==='working'? <PortalGraphProgress snapshot={progress} title="Preparing dependency graph"/> : entrance.portal && <p className="text-xs text-white/65">{entrance.opening==='new'?'Opening builder':'Opening saved project'}</p>}
      </div></> : phase==='reveal' ? <>
        {entrance.portal&&<svg aria-hidden="true" width="0" height="0" className="absolute" focusable="false">
          <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feImage ref={warpRef} x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="wave"/>
            <feDisplacementMap in="SourceGraphic" in2="wave" scale="16" xChannelSelector="R" yChannelSelector="G"/>
          </filter>
        </svg>}
        <div className="os-portal-fallback" aria-hidden="true"/>
        <canvas ref={canvasRef} className="os-portal-canvas" aria-hidden="true"/>
        <div className="os-portal-mark-departure" aria-hidden="true"><BrandLogo size="lg" showWordmark={false} departing/></div>
      </> : null}
    </div>
  )
}
