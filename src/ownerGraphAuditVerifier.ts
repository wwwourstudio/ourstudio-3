import type {Topology,TopologyResult} from './ownerGraphAuditContract'
/** Independent depth-first verifier. Unlike Neo's in-degree elimination, this
 * visits the hierarchy from its root and checks dependency DFS colours. */
export function independentlyAuditTopology(t:Topology):TopologyResult{
 const by=Object.create(null) as Record<string,Topology['nodes'][number]>,treeSeen=new Set<string>()
 for(const n of t.nodes){if(by[n.id])throw Error('Duplicate graph node.');by[n.id]=n}
 if(!by[t.root])throw Error('Missing root.')
 let leaves=0,parentEdges=0,prerequisites=0
 const stack=[t.root];while(stack.length){const id=stack.pop()!,n=by[id];if(!n||treeSeen.has(id))throw Error('Missing, shared or cyclic child.');treeSeen.add(id);if(!n.children.length)leaves++;for(const ref of n.children){parentEdges++;stack.push(ref)}}
 if(treeSeen.size!==t.nodes.length)throw Error('Disconnected hierarchy.')
 const complete=new Set<string>(),visiting=new Set<string>()
 for(const n of t.nodes){
  if(new Set(n.dependsOn).size!==n.dependsOn.length)throw Error('Duplicate dependency.');prerequisites+=n.dependsOn.length
  const work:[string,boolean][]=[[n.id,false]]
  while(work.length){const [id,exit]=work.pop()!;if(!by[id])throw Error('Missing prerequisite.');if(exit){visiting.delete(id);complete.add(id);continue}if(complete.has(id))continue;if(visiting.has(id))throw Error('Cyclic prerequisite.');visiting.add(id);work.push([id,true]);for(const ref of by[id].dependsOn)work.push([ref,false])}
 }
 return {nodes:treeSeen.size,leaves,parentEdges,prerequisites}
}
