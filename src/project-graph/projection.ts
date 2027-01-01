import type {DepNode,DependencyCompileResult} from '../dependencyMap'
import {validateProjectGraphDraft,type ProjectGraphDraft} from './draft'

/** Display only validated owner-local planned records. Never merge with source
 * or rendered site diagnostics; no successful compilation is inferred. */
export function projectGraphProjection(draft:ProjectGraphDraft,name:string):DependencyCompileResult{
 if(!validateProjectGraphDraft(draft,draft.identity)||typeof name!=='string'||!name.trim())throw Error('Current project graph unavailable.')
 const byParent=new Map<string,typeof draft.records>(),nodeMap:Record<string,DepNode>={},parentMap:Record<string,string|null>={}
 for(const r of draft.records){const a=byParent.get(r.parent)??[];a.push(r);byParent.set(r.parent,a)}
 const rootId=draft.identity.rootId,byId=new Map(draft.records.map(r=>[r.id,r]))
 function tree(id:string,parent:string|null):DepNode{
  const record=parent?byId.get(id):undefined,children=(byParent.get(id)??[]).map(r=>tree(r.id,id))
  const node:DepNode={id,label:record?.label??name,sublabel:record?'Planned owner dependency · implementation pending':'Owner-local planned workflows · revision '+draft.revision+' · not compiled',kind:parent?(children.length?'group':'leaf'):'site',status:'ok',ownStatus:'ok',issues:[],issueCount:0,errorCount:0,warningCount:0,children,requirementIds:record?.requires??[],...(record?{matrixContract:{purpose:record.purpose,inputs:record.inputs,outputs:record.outputs,checks:record.checks}}:{})}
  nodeMap[id]=node;parentMap[id]=parent;return node
 }
 const root=tree(rootId,null)
 return {root,nodeMap,parentMap,totalNodes:Object.keys(nodeMap).length,errorCount:0,warningCount:0,okCount:0,compiled:false}
}
