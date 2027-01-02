import type {DepNode} from './dependencyMap'
import {isMatrixPlan} from './matrixPlanPresentation'

/** A source syntax check is not an executable architecture-graph qualification. */
export function protectedGraphCommand(mode:'audit'|'repair',id:string,node:DepNode|undefined,faultElement?:string|null){
 const diagnostic=id.match(/^candidate-diagnostics:([a-f0-9]{64})\/diagnostic\/0$/)
 if(mode==='repair'&&diagnostic&&node?.id===id&&node.kind==='leaf'&&node.status==='error'&&node.issues.length===1&&node.issues[0].severity==='error'&&node.issues[0].code==='TS2307'&&node.requirementIds?.length===2&&node.requirementIds.includes('matrix-v4-106')&&node.requirementIds.some(ref=>/^source-(?:region|function):src\/[A-Za-z0-9_./-]+:[0-9]+$/.test(ref)))return 'Fix source candidate: '+diagnostic[1]
 const task=id.match(/^owner-task:(task-[a-f0-9-]{36})\.1$/);if(mode==='repair'&&task)return 'Resolve task input: '+task[1]
 if(id==='site-root'||node&&isMatrixPlan(node)){return (mode==='repair'?(/^matrix-draft-[a-f0-9-]{36}$/.test(id)?'Repair executable graph ':'Check executable graph '):'Compile executable graph ')+id}
 if(/^source-(?:dir|module|function|region|regions|region-group):/.test(id))return (mode==='repair'?'Fix source scope: ':'Compile source scope: ')+id
 if(mode==='repair'&&faultElement===id)return 'Repair broken leaf'
 return 'Check graph '+id
}
