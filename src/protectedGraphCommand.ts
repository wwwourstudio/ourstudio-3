import type {DepNode} from './dependencyMap'
import {isMatrixPlan} from './matrixPlanPresentation'

/** A source syntax check is not an executable architecture-graph qualification. */
export function protectedGraphCommand(mode:'audit'|'repair',id:string,node:DepNode|undefined,faultElement?:string|null){
 const task=id.match(/^owner-task:(task-[a-f0-9-]{36})\.1$/);if(mode==='repair'&&task)return 'Resolve task input: '+task[1]
 if(id==='site-root'||node&&isMatrixPlan(node)){const exactDraft=/^matrix-draft-[a-f0-9-]{36}$/.test(id)&&node?.children.length===0;return (mode==='repair'?(exactDraft?'Repair executable graph ':'Check executable graph '):'Compile executable graph ')+id}
 if(/^source-(?:dir|module|function|region|regions|region-group):/.test(id))return (mode==='repair'?'Fix source scope: ':'Compile source scope: ')+id
 if(mode==='repair'&&faultElement===id)return 'Repair broken leaf'
 return 'Check graph '+id
}
