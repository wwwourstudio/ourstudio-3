import { useEffect, useState, type RefObject } from 'react'
import { getSharedRafScheduler } from '../rafScheduler'

type Point = { x:number; y:number }
type Box = {left:number;top:number;width:number;height:number}
type Target = Box & {id:string}
type Geometry = {width:number;height:number;root:Point;spineX:number;trunk:string;branches:Array<{id:string;path:string;tracePath:string}>}

/** Layout only: a measured orthogonal trunk plus one branch to each rendered card. */
export function mapConnectorGeometry(width:number,height:number,root:Box,targets:Target[],twoColumns:boolean):Geometry {
  const rootPoint={x:root.left+root.width/2,y:root.top+root.height}
  const spineX=twoColumns?width/2:Math.max(0,Math.min(...targets.map(t=>t.left),width)-12)
  const rows=targets.map(t=>({
    id:t.id, x:twoColumns?t.left+t.width/2:t.left,
    y:twoColumns?t.top:t.top+t.height/2,
    branchY:twoColumns?t.top-12:t.top+t.height/2,
  }))
  const elbowY=rootPoint.y+10
  const bottom=Math.max(elbowY,...rows.map(r=>r.branchY))
  return {width,height,root:rootPoint,spineX,
    trunk:targets.length?`M ${rootPoint.x} ${rootPoint.y} V ${elbowY} H ${spineX} V ${bottom}`:'',
    branches:rows.map(r=>({id:r.id,path:`M ${spineX} ${r.branchY} H ${r.x}${twoColumns?` V ${r.y}`:''}`,tracePath:`M ${rootPoint.x} ${rootPoint.y} V ${elbowY} H ${spineX} V ${r.branchY} H ${r.x}${twoColumns?` V ${r.y}`:''}`}))}
}

function measure(container:HTMLElement):Geometry|null {
  const root=container.querySelector<HTMLElement>('[data-map-root]')
  const grid=container.querySelector<HTMLElement>('[data-map-children]')
  if(!root||!grid||!container.clientWidth||!container.clientHeight)return null
  const r=container.getBoundingClientRect()
  const sx=r.width/container.clientWidth||1,sy=r.height/container.clientHeight||1
  const box=(el:HTMLElement):Box=>{const b=el.getBoundingClientRect();return {left:(b.left-r.left)/sx,top:(b.top-r.top)/sy,width:b.width/sx,height:b.height/sy}}
  const targets=Array.from(grid.querySelectorAll<HTMLElement>('[data-map-child]')).map(el=>({id:el.dataset.mapChild!,...box(el)}))
  const twoColumns=getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length>1
  return mapConnectorGeometry(container.clientWidth,container.clientHeight,box(root),targets,twoColumns)
}

/** Connectors never obstruct clicks. ResizeObserver recomputes when the map, inspector or cards reflow. */
export function MindMapConnectors({container,layoutId,traceIds,traceStatus,flowIds=[]}:{
  container:RefObject<HTMLDivElement|null>;layoutId:string;traceIds:string[];traceStatus?:"error"|"warning";flowIds?:string[]
}) {
  const [geometry,setGeometry]=useState<Geometry|null>(null)
  useEffect(()=>{
    const el=container.current
    if(!el)return
    let cancel: (() => void) | null = null
    const runMeasure = () => {
      const next = measure(el)
      setGeometry(old => (JSON.stringify(old) === JSON.stringify(next) ? old : next))
    }
    const update = () => {
      cancel?.()
      cancel = getSharedRafScheduler().scheduleOnce('measure', runMeasure, { respectReducedMotion: false })
    }
    const observer = new ResizeObserver(update)
    observer.observe(el)
    for (const node of el.querySelectorAll('[data-map-root],[data-map-child],[data-map-children]')) observer.observe(node)
    update()
    return () => {
      observer.disconnect()
      cancel?.()
    }
  }, [container, layoutId])
  if(!geometry?.trunk)return null
  return <svg aria-hidden="true" data-map-connectors="true" viewBox={`0 0 ${geometry.width} ${geometry.height}`}
    preserveAspectRatio="none" fill="none" className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible"
    strokeLinecap="round" strokeLinejoin="round">
    <path data-map-trunk="true" d={geometry.trunk} stroke="#858585" strokeOpacity=".65" strokeWidth="1.4" vectorEffect="non-scaling-stroke"/>
    {geometry.branches.map(branch=><path key={branch.id} data-map-connector={branch.id} d={branch.path} stroke="#858585" strokeOpacity=".65" strokeWidth="1.4" vectorEffect="non-scaling-stroke"/>)}
    {geometry.branches.filter(branch=>Boolean(traceStatus&&traceIds.includes(branch.id))||flowIds.includes(branch.id)).map(branch=><path key={branch.id+(traceStatus??'flow')} data-map-active-path={branch.id} data-map-flow={flowIds.includes(branch.id)?"true":undefined} d={branch.tracePath} stroke="#b0b0b0" strokeWidth="2" strokeDasharray="6 9" vectorEffect="non-scaling-stroke" className={flowIds.includes(branch.id)?'os-map-flow':undefined}/>)}
  </svg>
}
