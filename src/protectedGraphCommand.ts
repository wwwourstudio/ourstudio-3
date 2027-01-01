import type {DepNode} from './dependencyMap'
import {isMatrixPlan} from './matrixPlanPresentation'

/** A source syntax check is not an executable architecture-graph qualification. */
export function protectedGraphCommand(mode:'audit'|'repair',id:string,node:DepNode|undefined,faultElement?:string|null){
 if(id==='site-root'||node&&isMatrixPlan(node))
  return (mode==='repair'?'Check executable graph ':'Compile executable graph ')+id
 if(/^source-(?:dir|module|function|region|regions|region-group):/.test(id))
  return (mode==='repair'?'Fix source scope: ':'Compile source scope: ')+id
 if(mode==='repair'&&faultElement===id)return 'Repair broken leaf'
 return 'Check graph '+id
}
