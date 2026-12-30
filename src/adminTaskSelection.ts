import type {QueueView} from './server/adminWorkQueue'
/** Select only the exact newly observed task. Ambiguity never chooses a sibling. */
export function addedAdminTask(before:QueueView,after:QueueView,label:string){
 const ids=new Set(before.nodes.map(n=>n.id)),matches=after.nodes.filter(n=>!ids.has(n.id)&&n.label===label.trim())
 if(matches.length!==1)return null
 const node=matches[0],by=new Map(after.nodes.map(n=>[n.id,n]))
 const seen=new Set<string>()
 function find(id:string,trail:string[]):string[]|null{if(seen.has(id))return null;seen.add(id);const n=by.get(id);if(!n)return null;const path=[...trail,id];if(id===node.id)return path;for(const child of n.children){const found=find(child,path);if(found)return found}return null}
 const path=find(after.root,[]);if(!path)return null
 const counted=new Set<string>();function leaves(id:string):number{if(counted.has(id))return 0;counted.add(id);const n=by.get(id);if(!n)return 0;return n.children.length?n.children.reduce((sum,c)=>sum+leaves(c),0):n.status==='planned'?1:0}
 return {node,path,plannedLeaves:node.children.reduce((sum,c)=>sum+leaves(c),0)}
}
