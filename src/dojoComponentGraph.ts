import {verifyDag} from './dagKernel'
import type {NeoDagNode} from './neoDependencyDag'
/** Reusable primitive leaf vocabulary, not a fixed layout catalog. Dojo
 * can compose any tree/DAG of these safe UI primitives. Neo emits new source
 * per leaf, independently of the renderer, current website or endpoint. */
export const COMPONENT_TAGS=['section','article','div','header','footer','main','aside','nav','h1','h2','h3','p','span','strong','em','ul','ol','li','button','label','input','a'] as const
export type ComponentTag=typeof COMPONENT_TAGS[number]
export type ComponentLeaf={id:string;tag:ComponentTag;text?:string;className?:string;ariaLabel?:string;href?:string;children:string[]}
export type DojoComponentGraph={schema:'ourstudio.component-graph.v1';component:string;root:string;leaves:ComponentLeaf[]}
export type ComponentCodeLeafInput={component:string;leaf:ComponentLeaf;root:string;sourceRevision?:string}
export type ComponentGraphDecision={kind:'plan';graph:DojoComponentGraph}|{kind:'clarify';question:string}
const safeId=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9]{0,45}$/.test(x)&&!['constructor','prototype','import','export','default','React'].includes(x)
const safeText=(x:unknown):x is string=>typeof x==='string'&&x.length<=2000&&!/[\x00-\x1f\x7f]/.test(x)
const classes=(x:unknown):x is string=>typeof x==='string'&&x.length<=220&&/^[A-Za-z0-9_!/:.#[\]%-]+(?: [A-Za-z0-9_!/:.#[\]%-]+)*$/.test(x)
const href=(x:unknown):x is string=>typeof x==='string'&&x.length<=250&&(/^#[A-Za-z0-9_-]+$/.test(x)||/^\/[A-Za-z0-9_/-]*$/.test(x)&&!x.startsWith('//'))
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)
export function validComponentGraph(x:unknown):x is DojoComponentGraph{
 if(!object(x)||Object.keys(x).sort().join(',')!=='component,leaves,root,schema'||x.schema!=='ourstudio.component-graph.v1'||!safeId(x.component)||! /^[A-Z]/.test(String(x.component))||!safeId(x.root)||!Array.isArray(x.leaves)||x.leaves.length<1||x.leaves.length>48)return false
 const g=x as DojoComponentGraph,ids=new Set(g.leaves.map(n=>n?.id))
 if(ids.size!==g.leaves.length||!ids.has(g.root)||new Set(g.leaves.map(n=>n.id.toLowerCase())).size!==g.leaves.length)return false
 for(const n of g.leaves){
  if(!object(n)||!Object.keys(n).every(k=>['id','tag','text','className','ariaLabel','href','children'].includes(k))||!safeId(n.id)||!COMPONENT_TAGS.includes(n.tag)||!Array.isArray(n.children)||new Set(n.children).size!==n.children.length||n.children.some(c=>!ids.has(c))||n.text!==undefined&&!safeText(n.text)||n.className!==undefined&&!classes(n.className)||n.ariaLabel!==undefined&&!safeText(n.ariaLabel)||n.href!==undefined&&(n.tag!=='a'||!href(n.href))||n.tag==='input'&&(n.children.length||n.text!==undefined))return false
 }
 if(!verifyDag(g.leaves.map(n=>({id:n.id,deps:n.children}))).ok)return false
 const by=new Map(g.leaves.map(n=>[n.id,n])),seen=new Set<string>()
 let expanded=0;function visit(id:string,depth:number){if(++expanded>500||depth>12)return false;seen.add(id);return by.get(id)!.children.every(child=>visit(child,depth+1))}
 return visit(g.root,0)&&seen.size===g.leaves.length
}
export function planComponentCodeRequest(prompt:string):ComponentGraphDecision|null{
 const text=prompt.trim().replace(/^(?:hey )?dojo[,!: ]+/i,'')
 if(!/^(?:create|build|make|write|generate)\s+(?:(?:a|an|new)\s+)*(?:react |typescript )?component\b/i.test(text))return null
 // A typed graph can express arbitrary nesting and shared leaf references;
 // the natural-language entry admits explicit named content, not assumptions.
 const json=text.match(/(?:from|using)\s+(?:this\s+)?graph\s*:\s*([\s\S]+)$/i)
 if(json){try{const parsed=JSON.parse(json[1]);return validComponentGraph(parsed)?{kind:'plan',graph:parsed}:{kind:'clarify',question:'The component graph needs a unique name, root and connected typed leaves.'}}catch{return {kind:'clarify',question:'The supplied component graph is not valid JSON.'}}}
 const name=/(?:component)\s+(?:(?:called|named)\s+)?([A-Z][A-Za-z0-9]{0,45})\b/i.exec(text)?.[1]
 if(!name||!safeId(name))return {kind:'clarify',question:'What should the component be called, and what elements should it contain?'}
 const pieces=[...text.matchAll(/\b(heading|title|paragraph|text|button|label)\s+(?:saying\s+|with\s+text\s+)?["“]([^"”]+)["”]/gi)]
 if(!pieces.length)return {kind:'clarify',question:'What should '+name+' contain? Describe headings, content, buttons or supply a component graph.'}
 const tags:Record<string,ComponentTag>={heading:'h2',title:'h2',paragraph:'p',text:'span',button:'button',label:'label'}
 const leaves:ComponentLeaf[]=pieces.map((m,i)=>({id:'Leaf'+(i+1),tag:tags[m[1].toLowerCase()],text:m[2],children:[]}))
 const root='Root',graph:DojoComponentGraph={schema:'ourstudio.component-graph.v1',component:name[0].toUpperCase()+name.slice(1),root,leaves:[...leaves,{id:root,tag:'section',children:leaves.map(n=>n.id)}]}
 return validComponentGraph(graph)?{kind:'plan',graph}:{kind:'clarify',question:'One or more requested leaf values are outside the supported component graph.'}
}
export function componentGraphPlan(graph:DojoComponentGraph,sourceRevision?:string):NeoDagNode<ComponentCodeLeafInput>[]{
 if(!validComponentGraph(graph))throw Error('Component graph did not qualify.')
 return graph.leaves.map(leaf=>({id:leaf.id,deps:leaf.children,recipe:'neo-component-code-leaf-v1',input:{component:graph.component,leaf,root:graph.root,...(sourceRevision?{sourceRevision}:{})}}))
}
export type ComponentCodeArtifact={path:string;code:string;leafId:string}

/** Reusable graph declaration persisted in the ordinary project's version.
 * A placement is an instance of the graph, not a template layout. */
export type ComponentPlacement={id:string;pageId:string;graph:DojoComponentGraph;receiptDigest:string}
export function validComponentPlacement(x:unknown):x is ComponentPlacement{
 if(!object(x)||Object.keys(x).sort().join(',')!=='graph,id,pageId,receiptDigest'||typeof x.id!=='string'||!/^generated-[a-z0-9]{1,46}$/.test(x.id)||typeof x.pageId!=='string'||!/^[-a-zA-Z0-9]{1,100}$/.test(x.pageId)||typeof x.receiptDigest!=='string'||! /^[a-f0-9]{64}$/.test(x.receiptDigest)||!validComponentGraph(x.graph))return false
 return x.id==='generated-'+x.graph.component.toLowerCase()
}
export function componentInstanceId(placement:string,path:string){let h=2166136261;for(let i=0;i<path.length;i++)h=Math.imul(h^path.charCodeAt(i),16777619);return placement+'-'+(h>>>0).toString(16).padStart(8,'0')}
export type ComponentInstance={id:string;leaf:ComponentLeaf;children:ComponentInstance[]}
export function componentInstances(placement:ComponentPlacement):ComponentInstance{
 const by=new Map(placement.graph.leaves.map(l=>[l.id,l]))
 function walk(id:string,path:string):ComponentInstance {const leaf=by.get(id)!;return {id:componentInstanceId(placement.id,path),leaf,children:leaf.children.map((child,i)=>walk(child,path+'.'+i))}}
 return walk(placement.graph.root,'root')
}
export function renderComponentPlacement(placement:ComponentPlacement,text:(id:string,value:string)=>string,style:(id:string)=>string){
 if(!validComponentPlacement(placement))return ''
 const escape=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]??c))
 type Instance=ReturnType<typeof componentInstances>
 function render(n:Instance):string{const l=n.leaf,attrs=' data-el="'+n.id+'" data-label="'+escape(l.id)+'"'+(l.className?' class="'+escape(l.className)+'"':'')+(l.ariaLabel?' aria-label="'+escape(l.ariaLabel)+'"':'')+(l.href?' href="'+escape(l.href)+'"':'')+(l.tag==='button'?' type="button"':'')+style(n.id)
 return '<'+l.tag+attrs+(l.tag==='input'?'>':'>'+escape(text(n.id,l.text??''))+n.children.map(render).join('')+'</'+l.tag+'>')}
 return render(componentInstances(placement))
}
