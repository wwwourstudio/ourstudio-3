import type {Topology,TopologyResult} from './ownerGraphAuditContract'

/** Neo checks all edges using queue-based topological elimination, and each
 * non-root node must have precisely one parent. No source mutation. */
export function neoAuditTopology(t:Topology):TopologyResult{
 const nodes=t.nodes,by=new Map(nodes.map(n=>[n.id,n]));if(by.size!==nodes.length||!by.has(t.root))throw Error('Missing or duplicate graph node.')
 let parentEdges=0,prerequisites=0,leaves=0
 const ensure=(kind:'children'|'dependsOn')=>{
  const incoming=new Map(nodes.map(n=>[n.id,0]));for(const n of nodes){const links=n[kind];if(new Set(links).size!==links.length)throw Error('Duplicate edge.');for(const id of links){if(!by.has(id))throw Error('Missing dependency.');incoming.set(id,incoming.get(id)!+1)}}
  if(kind==='children'){if(incoming.get(t.root)!==0||[...incoming].some(([id,n])=>id!==t.root&&n!==1))throw Error('Graph hierarchy is not a rooted tree.')}
  const ready=[...incoming].filter(([,n])=>n===0).map(([id])=>id);let count=0;for(let i=0;i<ready.length;i++){const n=by.get(ready[i])!;count++;for(const id of n[kind]){const d=incoming.get(id)!-1;incoming.set(id,d);if(d===0)ready.push(id)}}
  if(count!==nodes.length)throw Error('Graph cycle detected.')
 }
 ensure('children');ensure('dependsOn')
 for(const n of nodes){if(!n.children.length)leaves++;parentEdges+=n.children.length;prerequisites+=n.dependsOn.length}
 return {nodes:nodes.length,leaves,parentEdges,prerequisites}
}
