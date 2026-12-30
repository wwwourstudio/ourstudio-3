import {normalizeFooterSocialLinks,socialLeafId,validSocialUrl} from './footerSocial'
import type {Site} from './builderData'
import {buildDependencyMap,buildAssumptionFromNode,canRequestOwnerAnswer,type DepNode} from './dependencyMap'
/** Explicit answer adapters, never a generic "recorded" answer pretending to repair. */
export function typedRepairQuestionKind(node:DepNode):'text'|'social'|'slug'|'price'|null{
 if(!node.issues.length||node.accountRoute)return null
 const all=(codes:string[])=>node.issues.every(i=>codes.includes(i.code))
 if(all(['SOCIAL_URL_REQUIRED'])&&node.elementId)return 'social'
 if(node.issues.length===1&&all(['EMPTY_COPY'])&&node.issues[0].id.endsWith('-empty'))return 'text'
 if(all(['EMPTY_SLUG','DUPLICATE_SLUG'])&&node.pageId)return 'slug'
 if(all(['INVALID_PRICE'])&&node.pageId&&node.elementId)return 'price'
 return null
}
export type RepairQuestionBinding={projectId:string;versionIndex:number;nodeId:string;issueIds:string[];prompt:string}
export function draftRepairQuestion(site:Site,projectId:string,versionIndex:number,nodeId:string):RepairQuestionBinding|null{
 const node=buildDependencyMap(site).nodeMap[nodeId]
 if(!node||(!typedRepairQuestionKind(node)&&!canRequestOwnerAnswer(node)))return null
 return {projectId,versionIndex,nodeId,issueIds:node.issues.map(i=>i.id),prompt:'Resolve required input for '+node.label+' ['+node.id+']: '+repairQuestionForNode(node).question}
}
export function resolveRepairQuestion(site:Site,projectId:string,versionIndex:number,binding:RepairQuestionBinding){
 if(binding.projectId!==projectId||binding.versionIndex!==versionIndex)return null
 const current=draftRepairQuestion(site,projectId,versionIndex,binding.nodeId)
 if(!current)return null
 const node=buildDependencyMap(site).nodeMap[binding.nodeId]
 if(JSON.stringify(current)===JSON.stringify(binding))return {node,question:repairQuestionForNode(node)}
 // Existing exact pending questions survive the newer, clearer public wording.
 // All original revision, issue, and node fields must still match.
 const former=buildAssumptionFromNode(node)
 const legacy={...current,prompt:'Resolve required input for '+node.label+' ['+node.id+']: '+former.question}
 return JSON.stringify(legacy)===JSON.stringify(binding)?{node,question:former}:null
}
function repairQuestionForNode(node:DepNode){
 const base=buildAssumptionFromNode(node),kind=typedRepairQuestionKind(node)
 if(kind==='text'&&node.elementId==='brand')return {...base,question:'What public name should appear in the header?',detail:'Enter the exact public name. No logo or other page content will be invented.'}
 if(kind==='text'&&node.elementId==='hero-title')return {...base,question:'What headline should this page display?',detail:'Enter the exact headline to show on this page.'}
 if(kind==='text'&&node.elementId==='contact-body')return {...base,question:'What exact public contact details may appear on this page?',detail:'Use only details you approve for public display.'}
 if(kind==='slug')return {...base,question:'What unique URL slug should this page use?',detail:'Enter the exact lowercase path segment using letters, numbers and hyphens. No route will be guessed.'}
 if(kind==='price')return {...base,question:'What is the exact positive product price in the existing currency?',detail:'Enter the amount without a currency symbol. No price or currency is guessed.'}
 return base
}
export function validRepairAnswer(answer:string){const text=answer.trim();return Boolean(text&&text.length<=1000&&!/^(?:unknown|skip|skipped|not sure|tbd|n\/a|you decide|none)$/i.test(text))}
/** Typed owner answer supported only for exact missing text leaf. Other answers remain review evidence. */
export function applyRepairAnswer(site:Site,projectId:string,versionIndex:number,binding:RepairQuestionBinding,answer:string){
 const current=resolveRepairQuestion(site,projectId,versionIndex,binding),text=answer.trim()
 if(!current||!validRepairAnswer(text))return null
 const {node}=current
 const kind=typedRepairQuestionKind(node)
 let candidate:Site
 if(kind==='social'){
  const links=normalizeFooterSocialLinks(site.footerSocialLinks),target=links.find(l=>socialLeafId(l.platform)===node.id)
  if(!target||!validSocialUrl(target.platform,text))return null
  candidate={...site,footerSocialLinks:links.map(l=>l.platform===target.platform?{...l,url:text}:l)}
 }else if(kind==='text'){
  const id=node.issues[0].id.slice(0,-'-empty'.length)
  candidate={...site,textOverrides:{...site.textOverrides,[id]:text}}
 }else if(kind==='slug'){
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(text)||text.length>80||!site.pages?.some(p=>p.id===node.pageId)||site.pages.some(p=>p.id!==node.pageId&&p.slug===text))return null
  candidate={...site,pages:site.pages.map(p=>p.id===node.pageId?{...p,slug:text}:p)}
 }else if(kind==='price'){
  if(!/^\d+(?:\.\d{1,2})?$/.test(text)||!Number.isFinite(Number(text))||Number(text)<=0)return null
  const page=site.pages?.find(p=>p.id===node.pageId),mod=site.modules?.find(m=>m.id===page?.moduleId)
  if(!mod||mod.data.kind!=='store')return null
  const product=mod.data.products.find(p=>node.elementId==='mod-'+mod.id+'-prod-'+p.id)
  if(!product)return null
  candidate={...site,modules:site.modules!.map(m=>m.id===mod.id&&m.data.kind==='store'?{...m,data:{...m.data,products:m.data.products.map(p=>p.id===product.id?{...p,price:Number(text)}:p)}}:m)}
 }else return null
 const before=buildDependencyMap(site),after=buildDependencyMap(candidate)
 if(after.nodeMap[node.id]?.issues.length!==0)return null
 const oldIssues=new Set(Object.values(before.nodeMap).flatMap(n=>n.issues.map(i=>n.id+':'+i.id+':'+i.code)))
 if(Object.values(after.nodeMap).some(n=>n.issues.some(i=>!oldIssues.has(n.id+':'+i.id+':'+i.code))))return null
 return candidate
}
