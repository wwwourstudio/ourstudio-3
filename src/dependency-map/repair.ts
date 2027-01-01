import type {Site} from '../builderData'
import {appendRequestedPreviewPages,hasRequestedPage,requestedPageRole} from '../requestedPreviewPages'
import {RESPONSIVE_LEAF_ID} from '../responsiveVerification'
import {DOJO_RUNTIME_NODE_ID} from '../dojoCapabilities'
import {isValidHex,contrastRatio} from './diagnostics'
import {findFailingLeafPath} from './tree'
import {buildDependencyMap} from './build'
import type {DepNode,DepMapAssumption,AutoCompileReport} from './types'

/**
 * Deterministic single-node repair used by the dependency map leaf fixer and bottom-up auto-verifier.
 */
export function requiresOwnerInput(node: DepNode): boolean {
  return node.issues.some(issue => ['DOJO_OWNER_INPUT', 'SOCIAL_URL_REQUIRED', 'EMPTY_COPY', 'MISSING_MEDIA', 'INVALID_MEDIA_URL', 'EMPTY_PAGE', 'INVALID_PRICE', 'BRAND_KIT_INPUT', 'INVALID_ACCENT', 'ACCENT_CONTRAST', 'INVALID_COLOR', 'INVALID_BG', 'EMPTY_SLUG', 'DUPLICATE_SLUG'].includes(issue.code))
}

/** Only registered deterministic local scalar repairs; no facts, colors with unknown backgrounds,
 * URLs, routes, media, integrations or credentials are invented. Verify exact leaf and all static issues. */
export function fixDependencyNode(rawSite:Site,node:DepNode):{site:Site;summary:string}{
 const before=buildDependencyMap(rawSite),actual=before.nodeMap[node.id]
 const denied={site:rawSite,summary:'No independently verified local repair; owner input or verification required.'}
 if(actual&&actual.issues.length===1&&actual.issues[0].code==='DOJO_PAGE_MISSING'&&rawSite.dojoIntent){const requirement=actual.id.replace(/^leaf-dojo-/,'').replaceAll('--',':'),route=requestedPageRole(requirement);if(route){const candidate=appendRequestedPreviewPages(rawSite,rawSite.dojoIntent,{only:[route.id]});if(candidate!==rawSite&&hasRequestedPage(candidate,requirement)&&!buildDependencyMap(candidate).nodeMap[node.id]?.issues.some(i=>i.code==='DOJO_PAGE_MISSING'))return {site:candidate,summary:'Added the explicitly requested '+route.name+' layout. Owner content, browser geometry and release checks remain separate.'}}return denied}
 if(requiresOwnerInput(node)||actual&&requiresOwnerInput(actual))return {site:rawSite,summary:'Owner input required; no default or sample data applied.'}
 if(!actual||!actual.elementId||actual.accountRoute||actual.id===RESPONSIVE_LEAF_ID||requiresOwnerInput(actual))return denied
 const id=actual.elementId,style=rawSite.styles[id]
 if(!style||!actual.issues.length)return denied
 const next={...style},fixes:string[]=[]
 for(const issue of actual.issues){
   if(issue.code==='FONT_SIZE_BOUNDS'){
     const px=style.fontSize?.match(/^(\d+(?:\.\d+)?)px$/i)
     if(!px||!Number.isFinite(Number(px[1])))return denied
     next.fontSize=String(Math.max(10,Math.min(180,Number(px[1]))))+'px'
     fixes.push('Bound explicit font size to the registered range')
   }else if(issue.code==='CONTRAST_FAIL'||issue.code==='CONTRAST_LOW'){
     // Both explicit solid colors are required; no inferred background or imagery.
     if(!style.color||!style.backgroundColor||!isValidHex(style.color)||!isValidHex(style.backgroundColor))return denied
     const bg=style.backgroundColor,a=contrastRatio('#000000',bg),b=contrastRatio('#ffffff',bg)
     if(a===null||b===null||Math.max(a,b)<4.5)return denied
     next.color=a>=b?'#000000':'#ffffff'
     fixes.push('Verified explicit declared contrast at 4.5:1 or better')
   }else return denied
 }
 if(!fixes.length||JSON.stringify(style)===JSON.stringify(next))return denied
 const candidate={...rawSite,styles:{...rawSite.styles,[id]:next}},after=buildDependencyMap(candidate)
 if(after.nodeMap[node.id]?.issues.length!==0)return denied
 const oldIssues=new Set(Object.values(before.nodeMap).flatMap(n=>n.issues.map(i=>n.id+':'+i.id+':'+i.code)))
 if(Object.values(after.nodeMap).some(n=>n.issues.some(i=>!oldIssues.has(n.id+':'+i.id+':'+i.code))))return denied
 return {site:candidate,summary:fixes.join('; ')+'; static check passed, browser evidence remains separate.'}
}

export function canRequestOwnerAnswer(node:DepNode):boolean{
 return Boolean(node.issues.length&&!node.accountRoute&&node.id!==RESPONSIVE_LEAF_ID&&node.id!==DOJO_RUNTIME_NODE_ID&&node.kind!=='group'&&node.kind!=='site'&&node.issues.every(i=>['SOCIAL_URL_REQUIRED','EMPTY_COPY','MISSING_MEDIA','INVALID_MEDIA_URL','EMPTY_PAGE','INVALID_PRICE','BRAND_KIT_INPUT','INVALID_ACCENT','ACCENT_CONTRAST','INVALID_COLOR','INVALID_BG','CONTRAST_FAIL','CONTRAST_LOW','FONT_SIZE_BOUNDS','EMPTY_SLUG','DUPLICATE_SLUG'].includes(i.code)))
}

export function buildAssumptionFromNode(node:DepNode):DepMapAssumption{
 return {depNodeId:node.id,question:'What should be used for '+node.label+'?',detail:(node.issues[0]?.message??'Exact input needed')+'. No placeholder or assumed value has been applied.',options:[]}
}

/**
 * Automatically compiles a candidate Site through the Dependency Map, descending
 * to any failing leaves, repairing them, and re-compiling bottom-up until clean.
 * Populates `assumptions` only when a Dependency Map fix or warning/error occurs.
 */
export function autoCompileSite(rawSite:Site,maxPasses=16):AutoCompileReport{
 let working=rawSite
 const fixesApplied:string[]=[],fixedNodeIds:string[]=[],attempted=new Set<string>()
 const source=buildDependencyMap(rawSite)
 for(const original of Object.values(source.nodeMap)){
   if(attempted.size>=Math.max(0,Math.min(16,maxPasses)))break
   if(!original.issues.length||original.id===RESPONSIVE_LEAF_ID||original.accountRoute||original.id===DOJO_RUNTIME_NODE_ID)continue
   const live=buildDependencyMap(working).nodeMap[original.id]
   if(!live?.issues.length||!live.issues.every(i=>['FONT_SIZE_BOUNDS','CONTRAST_FAIL','CONTRAST_LOW'].includes(i.code)))continue
   const signature=live.id+':'+live.issues.map(i=>i.id+':'+i.code).join(',')
   if(attempted.has(signature))continue
   attempted.add(signature)
   const result=fixDependencyNode(working,live)
   if(result.site===working)continue
   working=result.site;fixedNodeIds.push(live.id);fixesApplied.push(live.label+': '+result.summary)
 }
 const compiled=buildDependencyMap(working)
 const assumptions=Object.values(compiled.nodeMap).filter(canRequestOwnerAnswer).map(buildAssumptionFromNode)
 return {site:working,compiled,fixesApplied,fixedNodeIds,assumptions,remainingErrorNodeId:findFailingLeafPath(compiled.root,false)?.at(-1),remainingWarningNodeId:Object.values(compiled.nodeMap).find(n=>n.issues.some(i=>i.severity==='warning'))?.id}
}
