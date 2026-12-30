import type {ContrastGpuEvidence} from './foregroundContrastGpu'
import {canonicalJson} from './releaseProtocol'
import type {NeoDagAction,NeoDagVerification} from './neoDependencyDag'
import {requestedPageRole} from './requestedPreviewPages'
import type {SitePage,ElementStyle} from './builderData'
export type SiteNeoInput={dependencyId:string}
export type SiteFinding={dependencyId:string;label:string;status:'healthy'|'owner-input'|'unqualified'|'repair-eligible'|'repaired';evidence:'verified-observation'|'required-owner-input'|'unqualified-dependency'|'verified-deterministic-repair';issues:{code:string;message:string}[]}
export type SiteStylePatch={elementId:string;changes:Pick<ElementStyle,'fontSize'|'color'>;sourceDependencyId:string}
export type SitePagePatch={pageId:string;sourceDependencyId:string}
export type SiteNeoNote={findings:SiteFinding[];patches:SiteStylePatch[];pagePatches?:SitePagePatch[];childDigests:string[];staticOnly:true;compute?:ContrastGpuEvidence}
export type SiteNeoLeafSnapshot={dependencyId:string;label:string;elementId:string|null;status:SiteFinding['status'];issues:SiteFinding['issues'];style:{fontSize?:string;color?:string;backgroundColor?:string}|null;page?:SitePage}
export const SITE_NEO_RECIPES=Object.freeze(['site-node-check','site-style-repair','site-page-route-repair','site-note-merge','site-requirement-check'] as const)
const same=(a:unknown,b:unknown)=>canonicalJson(a)===canonicalJson(b)
const safe=(id:unknown):id is string=>typeof id==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,179}$/.test(id)&&!['constructor','prototype','__proto__'].includes(id)
export function collapseSiteNeoNotes(children:NeoDagAction<SiteNeoInput,SiteNeoNote>['children']):SiteNeoNote{
 const findings=new Map<string,SiteFinding>(),patches=new Map<string,SiteStylePatch>(),pagePatches=new Map<string,SitePagePatch>()
 for(const child of children){
  for(const f of child.note.findings){const prior=findings.get(f.dependencyId);if(prior&&!same(prior,f))throw Error('Conflicting verified dependency notes: '+f.dependencyId);findings.set(f.dependencyId,f)}
  for(const p of child.note.pagePatches??[]){const prior=pagePatches.get(p.pageId);if(prior&&!same(prior,p))throw Error('Conflicting page dependency patches');pagePatches.set(p.pageId,p)}
  for(const p of child.note.patches){const prior=patches.get(p.elementId);if(prior){for(const key of ['fontSize','color'] as const)if(prior.changes[key]!==undefined&&p.changes[key]!==undefined&&prior.changes[key]!==p.changes[key])throw Error('Conflicting verified style patches: '+p.elementId);if(prior.sourceDependencyId!==p.sourceDependencyId)throw Error('Ambiguous shared style repair: '+p.elementId)}patches.set(p.elementId,p)}
 }
 return {findings:[...findings.values()].sort((a,b)=>a.dependencyId.localeCompare(b.dependencyId)),patches:[...patches.values()].sort((a,b)=>a.elementId.localeCompare(b.elementId)),...(pagePatches.size?{pagePatches:[...pagePatches.values()].sort((a,b)=>a.pageId.localeCompare(b.pageId))}:{}),childDigests:children.map(c=>c.digest),staticOnly:true}
}
const fail=(note:SiteNeoNote,code:string):NeoDagVerification<SiteNeoNote>=>({status:'failed',code,note})
function luminance(hex:string){if(!/^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(hex))return null;const raw=hex.length===4?hex.slice(1).split('').map(c=>c+c).join(''):hex.slice(1),channels=[0,2,4].map(i=>parseInt(raw.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*channels[0]+.7152*channels[1]+.0722*channels[2]}
/** Worker sees only one exact current dependency snapshot, its minimal scalar
 * values, and independently admitted child notes. Never the full site or owner data store. */
export function evaluateSiteNeoLeaf(leaf:SiteNeoLeafSnapshot|null,action:NeoDagAction<SiteNeoInput,SiteNeoNote>,compute?:ContrastGpuEvidence):NeoDagVerification<SiteNeoNote>{
 const node=action.node,empty:SiteNeoNote={findings:[],patches:[],childDigests:[],staticOnly:true}
 if(!safe(node.input?.dependencyId)||!SITE_NEO_RECIPES.includes(node.recipe as typeof SITE_NEO_RECIPES[number])||node.deps.length!==action.children.length||node.deps.some((id,i)=>id!==action.children[i].nodeId)||action.children.some(c=>!same(c.scope,action.scope)))return fail(empty,'invalid-site-dependency-scope')
 let note:SiteNeoNote;try{note=collapseSiteNeoNotes(action.children)}catch{return fail(empty,'conflicting-child-notes')}
 if(!leaf||leaf.dependencyId!==node.input.dependencyId)return fail(note,'dependency-not-found')
 if(node.recipe==='site-note-merge'&&!leaf.issues.length)return {status:'verified',note}
 const own:SiteFinding={dependencyId:leaf.dependencyId,label:leaf.label,status:leaf.status,evidence:leaf.status==='owner-input'?'required-owner-input':leaf.status==='unqualified'?'unqualified-dependency':'verified-observation',issues:leaf.issues}
 note.findings=note.findings.filter(f=>f.dependencyId!==own.dependencyId).concat(own).sort((a,b)=>a.dependencyId.localeCompare(b.dependencyId))
 if(node.recipe==='site-node-check'||node.recipe==='site-note-merge')return {status:'verified',note}
 if(node.recipe==='site-requirement-check')return leaf.status==='healthy'?{status:'verified',note}:fail(note,leaf.status==='owner-input'?'owner-input-required':'dojo-decision-required')
 if(node.recipe==='site-page-route-repair'){const route=requestedPageRole(leaf.dependencyId.replace(/^leaf-dojo-/,'').replaceAll('--',':'));if(!route||!same(route,leaf.page)||leaf.status!=='repair-eligible'||leaf.issues.length!==1||leaf.issues[0].code!=='DOJO_PAGE_MISSING')return fail(note,'unqualified-page-route');const patch={pageId:route.id,sourceDependencyId:leaf.dependencyId};const prior=note.pagePatches?.find(p=>p.pageId===patch.pageId);if(prior&&!same(prior,patch))return fail(note,'conflicting-page-route');note.pagePatches=[...(note.pagePatches??[]).filter(p=>p.pageId!==patch.pageId),patch].sort((a,b)=>a.pageId.localeCompare(b.pageId));note.findings=note.findings.map(f=>f.dependencyId===leaf.dependencyId?{...f,status:'repaired',evidence:'verified-deterministic-repair',issues:[]}:f);return {status:'verified',note}}
 if(!safe(leaf.elementId)||leaf.status!=='repair-eligible'||!leaf.style)return fail(note,leaf.status==='owner-input'?'owner-input-required':'unqualified-style-repair')
 const changes:SiteStylePatch['changes']={};for(const issue of leaf.issues){
  if(issue.code==='FONT_SIZE_BOUNDS'){const px=leaf.style.fontSize?.match(/^(\d+(?:\.\d+)?)px$/i);if(!px||!Number.isFinite(Number(px[1])))return fail(note,'unqualified-font-value');changes.fontSize=String(Math.max(10,Math.min(180,Number(px[1]))))+'px'}
  else if(issue.code==='CONTRAST_FAIL'||issue.code==='CONTRAST_LOW'){const bg=leaf.style.backgroundColor?luminance(leaf.style.backgroundColor):null;if(!leaf.style.color||luminance(leaf.style.color)===null||bg===null)return fail(note,'unqualified-contrast-background');const black=(bg+.05)/.05,white=1.05/(bg+.05);if(Math.max(black,white)<4.5)return fail(note,'unqualified-contrast-ratio');changes.color=compute&&compute.background===leaf.style.backgroundColor?.toLowerCase()&&['#000000','#ffffff'].includes(compute.color)?compute.color:black>=white?'#000000':'#ffffff';if(compute&&changes.color===compute.color)note.compute=compute}
  else return fail(note,'unqualified-style-repair')
 }
 if(!Object.keys(changes).length)return fail(note,'no-qualified-change')
 const patch={elementId:leaf.elementId,changes,sourceDependencyId:leaf.dependencyId};const prior=note.patches.find(p=>p.elementId===patch.elementId);if(prior&&!same(prior,patch))return fail(note,'conflicting-child-style-patch')
 note.patches=note.patches.filter(p=>p.elementId!==patch.elementId).concat(patch).sort((a,b)=>a.elementId.localeCompare(b.elementId));note.findings=note.findings.map(f=>f.dependencyId===leaf.dependencyId?{...f,status:'repaired',evidence:'verified-deterministic-repair',issues:[]}:f)
 return {status:'verified',note}
}
