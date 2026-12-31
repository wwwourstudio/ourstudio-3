import type {DepNode} from './dependencyMap'
import {validSourceLabelRequest,type SourceLabelRequest} from './dojoSourceLabelRequest'
/** The same graph vocabulary as a generated website. Source-backed elements
 * refer to the actual authored component, not a cloned mock or customer site. */
export type SourceProjectElement={id:string;label:string;path:string;value?:string;kind?:'className';children?:SourceProjectElement[]}
export const ourStudioSourceElements:SourceProjectElement[]=[
 {id:'source-home',label:'Home',path:'src/components/StudioHome.tsx',children:[
  {id:'source-home-brand',label:'Brand wordmark',path:'src/components/BrandLogo.tsx',value:'OurStudio'},
  {id:'source-home-composer',label:'Prompt composer',path:'src/components/StudioHome.tsx',value:'w-full space-y-3',kind:'className',children:[
   {id:'source-home-prompt',label:'Prompt input',path:'src/components/StudioHome.tsx'},
   {id:'source-home-prompt-label',label:'Prompt accessibility label',path:'src/components/StudioHome.tsx',value:'What would you like to build?'},
  ]},
  {id:'source-home-account',label:'Account control',path:'src/components/StudioHome.tsx'},
  {id:'source-home-background',label:'Background',path:'src/components/StudioHome.tsx'},
 ]}
]
export function flattenSourceProjectElements(nodes=ourStudioSourceElements):SourceProjectElement[]{return nodes.flatMap(n=>[n,...flattenSourceProjectElements(n.children??[])])}
export function sourceProjectElement(id:string){return flattenSourceProjectElements().find(n=>n.id===id)}
export function sourceProjectSelectionRequest(element:SourceProjectElement,value:string):SourceLabelRequest|null{
 const n=sourceProjectElement(element.id);if(!n?.value||element.path!==n.path||element.kind!==n.kind||!element.value||!value.trim()||value===element.value)return null
 const request={path:n.path,before:element.value,after:value,...(n.kind?{kind:n.kind}:{})};return validSourceLabelRequest(request)?request:null
}
function dep(e:SourceProjectElement):DepNode{
 const children=(e.children??[]).map(dep)
 return {id:e.id,label:e.label,sublabel:e.path,kind:children.length?'section':'leaf',elementId:e.id,pageId:'home',status:'warning',ownStatus:'warning',issues:[],issueCount:0,errorCount:0,warningCount:0,children}
}
export function sourceProjectDependencyRoot():DepNode{
 return {id:'source-project-root',label:'OurStudio',sublabel:'Source-backed project',kind:'site',status:'warning',ownStatus:'warning',issues:[],issueCount:0,errorCount:0,warningCount:0,children:ourStudioSourceElements.map(dep)}
}

/** Build the full rendered element hierarchy from the actual preview document,
 * including elements that do not yet have a safe source write binding. */
export function deriveRenderedProjectGraph(document:Document,registered=ourStudioSourceElements):{root:DepNode;elements:SourceProjectElement[];missingBindings:string[]}{
 const original=flattenSourceProjectElements(registered),by=new Map(original.map(e=>[e.id,e]))
 const rendered:SourceProjectElement[]=[]
 const present=new Set<string>(),root=document.querySelector('[data-el="source-home"]')
 if(!root)return {root:sourceProjectDependencyRoot(),elements:[],missingBindings:original.map(e=>e.id)}
 let count=0
 function walk(el:Element,indexPath:string):SourceProjectElement|null{
  if(++count>500||['script','style','link','meta','defs','path','rect','g'].includes(el.tagName.toLowerCase()))return null
  let id=el.getAttribute('data-el')??'source-rendered-'+indexPath
  if(!/^[a-z0-9_-]+$/i.test(id)||present.has(id))id='source-rendered-'+indexPath
  if(present.has(id))return null
  present.add(id);el.setAttribute('data-el',id)
  const binding=by.get(id),tag=el.tagName.toLowerCase(),literal=(el.getAttribute('aria-label')??(el.childElementCount===0?el.textContent:''))?.trim().slice(0,56)
  const label=binding?.label||literal||({'div':'Container','main':'Page','span':'Text','form':'Form','textarea':'Prompt input','canvas':'Canvas','svg':'Vector graphic','button':'Button'} as Record<string,string>)[tag]||tag
  el.setAttribute('data-label',label)
  const children=Array.from(el.children).flatMap((child,i)=>{const node=walk(child,indexPath+'-'+i);return node?[node]:[]})
  const actualValue=binding?.value?(binding.kind==='className'?el.getAttribute('class'):(el.childElementCount===0?el.textContent?.trim():undefined)):undefined
  const node:SourceProjectElement={id,label,path:binding?.path??'Source binding not yet mapped',...(actualValue?{value:actualValue}:{}),...(binding?.kind?{kind:binding.kind}:{}),...(children.length?{children}:{})}
  rendered.push(node);return node
 }
 const view=walk(root,'0')
 const missingBindings=original.filter(e=>!present.has(e.id)).map(e=>e.id)
 const faults:DepNode[]=missingBindings.map(id=>{const e=by.get(id)!;return {id:'missing-'+id,label:e.label,sublabel:e.path,kind:'leaf',elementId:id,status:'error',ownStatus:'error',issues:[{id:'missing-'+id,severity:'error',code:'RENDERED_SOURCE_LEAF_MISSING',message:'Expected actual source element was not rendered.',fixLabel:'Restore exact leaf'}],issueCount:1,errorCount:1,warningCount:0,children:[]}})
 const actualRoot:DepNode={id:'source-project-root',label:'OurStudio',sublabel:'Actual rendered project element graph',kind:'site',status:faults.length?'error':'warning',ownStatus:faults.length?'error':'warning',issues:[],issueCount:faults.length,errorCount:faults.length,warningCount:0,children:[...(view?[dep(view)]:[]),...faults]}
 return {root:actualRoot,elements:rendered,missingBindings}
}
