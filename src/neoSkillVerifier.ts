/** Independent references, no import from the executor or kernel sources. */
import {validateSkillRequest,type SkillRequest} from './neoSkillRegistry'
const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v))
function close(a:unknown,b:unknown):boolean {
 if(typeof b==='number')return typeof a==='number'&&Number.isFinite(a)&&Math.abs(a-b)<=1e-8
 if(Array.isArray(b))return Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>close(a[i],v))
 if(b&&typeof b==='object')return !!a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).length===Object.keys(b).length&&Object.entries(b).every(([k,v])=>Object.hasOwn(a,k)&&close((a as Record<string,unknown>)[k],v))
 return a===b
}
const interpolate=(a:number,b:number,t:number)=>a+(b-a)*t
function cast(a:number,b:number,c:number,d:number,t:number){const ab=interpolate(a,b,t),bc=interpolate(b,c,t),cd=interpolate(c,d,t);return interpolate(interpolate(ab,bc,t),interpolate(bc,cd,t),t)}
export function verifySkillResult(r:SkillRequest,out:unknown):boolean{
 if(!validateSkillRequest(r))return false
 try{
 switch(r.id){
 case 'ghost-trails':{
  const small=r.width<650,anchors=Array.from({length:r.letters},(_,i)=>[r.width*(i%2?(small?.7:.76):(small?.3:.24)),r.height*(1.14+i*.83),.78+(i%3)*(small?.07:.13)])
  const n=Math.round(55+r.width*.19/8),segments=r.letters-1,count=Math.floor(r.samples/segments)
  const points=Array.from({length:segments},(_,i)=>{
   const a=anchors[i],d=anchors[i+1],bend=(i%2?-1:1)*r.width*.19,k=i===segments-1?r.samples-count*i:count
   return Array.from({length:k},(_,j)=>{
    const t=k===1?0:j/(k-1),u=Math.round(t*(n-1))/(n-1)
    return [cast(a[0],a[0]+bend,d[0]-bend,d[0],u),cast(a[1],interpolate(a[1],d[1],.25),interpolate(a[1],d[1],.75),d[1],u),interpolate(a[2],d[2],t)]
   })
  })
  return close(out,{anchors,points})
 }
 case 'pixel-transition':{
   let s=BigInt(r.seed);const rand=()=>Number(s=(1664525n*s+1013904223n)&4294967295n)/4294967296
   const cells=Array.from({length:150},(_,i)=>({id:i,row:Math.floor(i/25),threshold:rand()*.88,active:false,accent:false}))
   for(const c of cells)c.active=rand()<[.1,.2,.5,.7,1,1][c.row]
   for(const c of cells.filter(c=>c.row<4&&c.active).sort((a,b)=>a.threshold-b.threshold).slice(0,6))c.accent=true
   return close(out,{width:Math.round(18+(r.width-18)*r.progress**2.5),cells:cells.map(c=>[c.id,c.row,+c.active,+c.accent,c.active?clamp((r.progress-c.threshold)/.12):0])})
 }
 case 'cursor-trail':{
  const stamped:number[]=[],speed=Math.sqrt(r.dx*r.dx+r.dy*r.dy)
  for(let y=0;y<r.size;y++)for(let x=0;x<r.size;x++){
   const d=Math.sqrt(((x-r.x*(r.size-1))/r.radius)**2+((y-r.y*(r.size-1))/r.radius)**2)
   const v=d<1&&speed>=.000001?clamp(speed*18,.05,1)*(1-d)**1.25:0
   stamped.push(Math.fround(v?-r.dx/speed*v*.014:0),Math.fround(v?-r.dy/speed*v*.014:0),Math.fround(v*.35),0)
  }
  return close(out,{stamped,faded:stamped.map((v,i)=>i%4===3?v:Math.fround(v*r.decay**3))})
 }
 case 'square-lens':{
  const ar=(r.width/r.height)/(r.imageWidth/r.imageHeight),side=r.size*Math.min(r.width,r.height)
  const q=side===0?[0,0]:[(r.u-r.pointerX)*r.width/side,(r.v-r.pointerY)*r.height/side],rad=q[0]*q[0]+q[1]*q[1]
  const factor=r.distortion>=0?r.distortion*rad:r.distortion*rad/(1-r.distortion*rad)
  return close(out,{cover:ar>=1?[r.u,.5+(r.v-.5)/ar]:[.5+(r.u-.5)*ar,r.v],side,mask:side>0&&Math.abs(q[0])<.5&&Math.abs(q[1])<.5?1:0,warp:[r.u-q[0]*factor*side/r.width,r.v-q[1]*factor*side/r.height]})
 }
 }
 }catch{return false}
}
