import {useEffect,useRef,useState} from 'react'
import {createInkRenderer} from './inkRenderer'
import type {InkParameters} from './registry'
export function InkPreview({parameters,approvedDeviceCompute}:{parameters:InkParameters;approvedDeviceCompute:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null),params=useRef(parameters),redraw=useRef<()=>void>(()=>{}),[status,setStatus]=useState('static')
 params.current=parameters
 useEffect(()=>{
  const el=canvas.current
  if(!el||!approvedDeviceCompute){setStatus('local-compute-not-approved');return}
  let renderer=createInkRenderer(el)
  if(!renderer){setStatus('renderer-unavailable');return}
  let disposed=false,raf=0,visible=false,last=0,time=0
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const fallback=()=>{if(disposed)return;cancelAnimationFrame(raf);renderer?.dispose();renderer=null;setStatus('renderer-unavailable')}
  const draw=()=>{if(!renderer||disposed)return;try{renderer.draw(params.current,time);setStatus(reduced.matches?'reduced-motion-still':'webgl2-local')}catch{fallback()}}
  const tick=(now:number)=>{raf=0;if(disposed||!renderer||!visible||document.hidden||reduced.matches||!params.current.animate)return;time+=Math.min(.05,(now-(last||now))/1000);last=now;draw();if(renderer)raf=requestAnimationFrame(tick)}
  const schedule=()=>{cancelAnimationFrame(raf);raf=0;last=0;draw();if(renderer&&visible&&!document.hidden&&!reduced.matches&&params.current.animate)raf=requestAnimationFrame(tick)}
  const io=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule()},{threshold:.02});io.observe(el)
  const ro=new ResizeObserver(schedule);ro.observe(el)
  const lost=(event:Event)=>{event.preventDefault();fallback()}
  el.addEventListener('webglcontextlost',lost);reduced.addEventListener('change',schedule);document.addEventListener('visibilitychange',schedule)
  redraw.current=schedule;schedule()
  return()=>{disposed=true;cancelAnimationFrame(raf);io.disconnect();ro.disconnect();el.removeEventListener('webglcontextlost',lost);reduced.removeEventListener('change',schedule);document.removeEventListener('visibilitychange',schedule);renderer?.dispose();redraw.current=()=>{}}
 },[approvedDeviceCompute])
 useEffect(()=>{redraw.current()},[parameters])
 const rendered=status==='webgl2-local'||status==='reduced-motion-still'
 return <div data-motion-view="ink" data-render-status={status} style={{position:'relative',width:'100%',minHeight:180,aspectRatio:'16/9',overflow:'hidden',background:`linear-gradient(130deg,${parameters.colors.join(',')})`}}>
  <canvas ref={canvas} aria-hidden="true" style={{position:'absolute',inset:0,width:'100%',height:'100%',visibility:rendered?'visible':'hidden'}}/>
  <span style={{position:'absolute',right:8,bottom:8,background:'#111',color:'#fff',font:'12px system-ui',padding:'5px 8px',borderRadius:4}}>{rendered?'Local WebGL2 · '+(status==='reduced-motion-still'?'still':'preview'):'Static preview · '+(status==='local-compute-not-approved'?'enable local compute':'renderer unavailable')}</span>
 </div>
}
