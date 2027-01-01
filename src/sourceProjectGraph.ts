import type {DepNode,DependencyCompileResult,DepIssue} from './dependencyMap'
import type {Site,LogEntry} from './builderData'
import {validSourceLabelRequest,validUnscopedSourceLabelRequest,type SourceLabelRequest} from './dojoSourceLabelRequest'
/** The same graph vocabulary as a generated website. Source-backed elements
 * refer to the actual authored component, not a cloned mock or customer site. */
export type SourceProjectElement={id:string;label:string;path:string;value?:string;kind?:'className';textValue?:string;classValue?:string;previewTag?:string;authoredDataEl?:string;children?:SourceProjectElement[]}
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
 const n=sourceProjectElement(element.id);if(!n?.value||!element.previewTag||element.value!==(element.kind==='className'?element.classValue:element.textValue)||element.path!==n.path||element.kind!==n.kind||!element.value||!value.trim()||value===element.value)return null
 const request={path:n.path,before:element.value,after:value,...(n.kind?{kind:n.kind}:{})};return validSourceLabelRequest(request)?request:null
}
/** A rendered element is a source lookup hint, never an authorization to
 * write bytes. Dojo locates the unique static literal in the pinned project. */
export function sourceProjectEditPrompt(element:SourceProjectElement,value:string,kind:'label'|'className'){
 const before=kind==='className'?element.classValue:element.textValue
 if(!before||!validUnscopedSourceLabelRequest({before,after:value,...(kind==='className'?{kind:'className'}:{})}))return null
 return 'Change the '+kind+' "'+before+'" to "'+value+'"'
}
function dep(e:SourceProjectElement):DepNode{
 const children=(e.children??[]).map(dep),mapped=e.path!=='Source binding not yet mapped',issues:DepIssue[]=!mapped?[{id:e.id+'-binding',severity:'warning',code:'SOURCE_BINDING_PENDING',message:'This real rendered element has no exact source write binding yet.',fixLabel:'Review source dependency'}]:!e.value&&children.length===0?[{id:e.id+'-edit',severity:'warning',code:'SOURCE_EDIT_UNQUALIFIED',message:'Source component located, but this element does not yet have an independently qualified edit operation.',fixLabel:'Review source edit'}]:[]
 const warningCount=issues.length+children.reduce((n,c)=>n+c.warningCount,0)
 return {id:e.id,label:e.label,sublabel:e.path,kind:children.length?'section':'leaf',elementId:e.id,pageId:'home',status:warningCount?'warning':'ok',ownStatus:issues.length?'warning':'ok',issues,issueCount:warningCount,errorCount:0,warningCount,children}
}
export function sourceProjectDependencyRoot():DepNode{
 return {id:'site-root',label:'OurStudio',sublabel:'Source-backed project',kind:'site',status:'warning',ownStatus:'warning',issues:[],issueCount:0,errorCount:0,warningCount:0,children:ourStudioSourceElements.map(dep)}
}

/** Build the full rendered element hierarchy from the actual preview document,
 * including elements that do not yet have a safe source write binding. */
export function deriveRenderedProjectGraph(document:Document,registered=ourStudioSourceElements,expectedFault?:SourceProjectElement):{root:DepNode;elements:SourceProjectElement[];missingBindings:string[]}{
 const original=flattenSourceProjectElements(registered),by=new Map(original.map(e=>[e.id,e]));if(expectedFault&&!by.has(expectedFault.id)){original.push(expectedFault);by.set(expectedFault.id,expectedFault)}
 const rendered:SourceProjectElement[]=[]
 const present=new Set<string>(),root=document.querySelector('[data-el="source-home"]')
 if(!root)return {root:sourceProjectDependencyRoot(),elements:[],missingBindings:original.map(e=>e.id)}
 const authoredCounts=new Map<string,number>();for(const el of [root,...Array.from(root.querySelectorAll('[data-el]'))]){const id=el.getAttribute('data-el');if(id)authoredCounts.set(id,(authoredCounts.get(id)??0)+1)}
 let count=0
 function walk(el:Element,indexPath:string):SourceProjectElement|null{
  if(++count>500||['script','style','link','meta','defs','path','rect','g'].includes(el.tagName.toLowerCase()))return null
  const originalDataEl=el.getAttribute('data-el');let id=originalDataEl??'source-rendered-'+indexPath
  if(!/^[a-z0-9_-]+$/i.test(id)||present.has(id))id='source-rendered-'+indexPath
  if(present.has(id))return null
  present.add(id);el.setAttribute('data-el',id)
  const binding=by.get(id),tag=el.tagName.toLowerCase(),literal=(el.getAttribute('aria-label')??(el.childElementCount===0?el.textContent:''))?.trim().slice(0,56)
  const label=binding?.label||literal||({'div':'Container','main':'Page','span':'Text','form':'Form','textarea':'Prompt input','canvas':'Canvas','svg':'Vector graphic','button':'Button'} as Record<string,string>)[tag]||tag
  el.setAttribute('data-label',label)
  const children=Array.from(el.children).flatMap((child,i)=>{const node=walk(child,indexPath+'-'+i);return node?[node]:[]})
  const actualValue=binding?.value?(binding.kind==='className'?el.getAttribute('class'):(el.childElementCount===0?el.textContent?.trim():undefined)):undefined
  const textValue=(el.getAttribute('aria-label')??(el.childElementCount===0?el.textContent:undefined))?.trim(),classValue=el.getAttribute('class')??undefined
  const node:SourceProjectElement={id,label,textValue,classValue,previewTag:tag,...(originalDataEl===id&&!id.startsWith('source-rendered-')&&authoredCounts.get(id)===1?{authoredDataEl:id}:{}),path:binding?.path??'Source binding not yet mapped',...(actualValue?{value:actualValue}:{}),...(binding?.kind?{kind:binding.kind}:{}),...(children.length?{children}:{})}
  rendered.push(node);return node
 }
 const view=walk(root,'0')
 const missingBindings=original.filter(e=>!present.has(e.id)).map(e=>e.id)
 const faults:DepNode[]=missingBindings.map(id=>{const e=by.get(id)!;return {id:'missing-'+id,label:e.label,sublabel:e.path,kind:'leaf',elementId:id,status:'error',ownStatus:'error',issues:[{id:'missing-'+id,severity:'error',code:'RENDERED_SOURCE_LEAF_MISSING',message:'Expected actual source element was not rendered.',fixLabel:'Restore exact leaf'}],issueCount:1,errorCount:1,warningCount:0,children:[]}})
 const children=[...(view?[dep(view)]:[]),...faults],warnings=children.reduce((n,c)=>n+c.warningCount,0)
 const actualRoot:DepNode={id:'site-root',label:'OurStudio',sublabel:'Actual rendered project element graph',kind:'site',status:faults.length?'error':warnings?'warning':'ok',ownStatus:'ok',issues:[],issueCount:faults.length+warnings,errorCount:faults.length,warningCount:warnings,children}
 return {root:actualRoot,elements:rendered,missingBindings}
}

/** Same dependency-map contract used by every ordinary project. */
export function sourceProjectCompileResult(root:DepNode):DependencyCompileResult{
 const nodeMap:Record<string,DepNode>={},parentMap:Record<string,string|null>={}
 const walk=(node:DepNode,parent:string|null)=>{nodeMap[node.id]=node;parentMap[node.id]=parent;node.children.forEach(child=>walk(child,node.id))}
 walk(root,null);const nodes=Object.values(nodeMap),errorCount=nodes.reduce((n,node)=>n+node.issues.filter(i=>i.severity==='error').length,0),warningCount=nodes.reduce((n,node)=>n+node.issues.filter(i=>i.severity==='warning').length,0)
 return {root,nodeMap,parentMap,totalNodes:nodes.length,errorCount,warningCount,okCount:nodes.filter(n=>n.status==='ok').length,compiled:false}
}
export function sourceProjectLogs(root:DepNode,compiled?:DependencyCompileResult):LogEntry[]{
 const t=compiled??sourceProjectCompileResult(root);return Object.values(t.nodeMap).flatMap(n=>n.issues.map(issue=>({level:issue.severity,source:'Dependency validation',message:n.label+': '+issue.message,time:'Current',depNodeId:n.id}))).map((row,id)=>({...row,id:id+1}))
}
/** Brand metadata read from the actual running app's CSS declarations, not
 * another customer's project. Only used with the shared Admin Site DNA UI. */
export function sourceProjectMetadata():Site{
 const css=getComputedStyle(document.documentElement),color=(name:string)=>{const c=css.getPropertyValue(name).trim();return /^#[0-9a-f]{3}$/i.test(c)?'#'+c.slice(1).split('').map(x=>x+x).join(''):c}
 const shell=color('--color-shell'),panel=color('--color-panel'),ink=color('--color-ink'),accent=color('--color-accent')
 const valid=(s:string)=>/^#[0-9a-f]{6}$/i.test(s)
 if(![shell,panel,ink,accent].every(valid))throw Error('OurStudio declared brand CSS tokens are unavailable.')
 return {title:'OurStudio',subtitle:'',accent,compact:false,about:false,sections:[],heroOrder:[],journeys:[],pages:[{id:'home',name:'Home',slug:'home',sections:[]}],activePageId:'home',textOverrides:{brand:'OurStudio'},styles:{body:{backgroundColor:shell,color:ink},header:{backgroundColor:panel,color:ink},'section-hero':{backgroundColor:shell,color:ink}},mediaOverrides:{},linkOverrides:{},branding:{wordmarkOnly:true,displayFontName:'Kodchasan',bodyFontName:'Inter',displayWeight:700},sourceKind:'axiom.local-text-site.v1'}
}
