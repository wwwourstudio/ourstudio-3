import type {Site,ElementStyle} from './builderData'
import {normalizeSite} from './builderData'
import {responsiveKey,RESPONSIVE_WIDTHS,validResponsiveEvidence,verifyResponsiveSite,type ResponsiveEvidence} from './responsiveVerification'
export const GEOMETRY_TARGET='about-body'
/** Narrow known owner-drag repair. Other failing elements, unknown evidence and arbitrary CSS are refused. */
const ancestry=new Set(['body','main','div','section-about',GEOMETRY_TARGET])
const positivePx=/^([1-9]\d{0,3}(?:\.\d{1,3})?)px$/
const translate=/^translate\((-?\d{1,4}(?:\.\d{1,3})?)px,\s*(-?\d{1,4}(?:\.\d{1,3})?)px\)$/
export function responsiveGeometryCandidates(site:Site,evidence:ResponsiveEvidence|null|undefined):Site[]{
 if(!evidence||evidence.state!=='failed'||evidence.key!==responsiveKey(site))return []
 const pages=normalizeSite(site).pages??[]
 if(!pages.length||evidence.screens.length!==pages.length*RESPONSIVE_WIDTHS.length||!pages.every(p=>RESPONSIVE_WIDTHS.every(width=>evidence.screens.filter(s=>s.page===p.id&&s.width===width).length===1)))return []
 const failed=evidence.screens.filter(s=>s.issues.length)
 if(!failed.length||!failed.every(s=>pages.some(p=>p.id===s.page&&p.sections.includes('about'))&&s.issues.some(i=>i.element===GEOMETRY_TARGET)&&s.issues.every(i=>ancestry.has(i.element)&&(i.kind==='overflow'||i.kind==='clipping'))))return []
 const style=site.styles[GEOMETRY_TARGET];if(!style)return []
 const operations:Array<Partial<ElementStyle>>=[]
 if(style.width&&positivePx.test(style.width))operations.push({width:`min(100%, ${style.width})`})
 if(style.transform){const m=style.transform.match(translate);if(m&&(Number(m[1])!==0||Number(m[2])!==0))operations.push({transform:'none'})}
 if(style.height&&positivePx.test(style.height))operations.push({height:'auto'})
 const candidates:Site[]=[]
 for(let count=1;count<=operations.length;count++)for(let mask=1;mask<(1<<operations.length);mask++)if(mask.toString(2).replace(/0/g,'').length===count){const next={...style};operations.forEach((x,i)=>{if(mask&(1<<i))Object.assign(next,x)});candidates.push({...site,styles:{...site.styles,[GEOMETRY_TARGET]:next}})}
 return candidates
}
export async function verifyGeometryRepair(site:Site,images:string[],evidence:ResponsiveEvidence|null|undefined,signal:AbortSignal){
 for(const candidate of responsiveGeometryCandidates(site,evidence)){
  if(signal.aborted)return null
  const checked=await verifyResponsiveSite(candidate,images,signal)
  if(validResponsiveEvidence(candidate,checked))return {site:candidate,evidence:checked,target:GEOMETRY_TARGET}
 }
 return null
}
