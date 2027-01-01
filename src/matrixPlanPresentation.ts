import type {DepNode} from './dependencyMap'

/** Planned records describe the work; they are not executable or verified merely because they exist. */
export function isMatrixPlan(node:DepNode){return /^design-|^matrix-v[45]-|^matrix-draft-|^axiom-(?:image(?:20)?|audio)-v1-|^matrix-video-v[12]-|^matrix-native-compute-v1-|^project-(?:root|node):/.test(node.id)}
export function matrixPlanLabel(node:DepNode):string {
 if(node.errorCount)return node.errorCount+' '+(node.errorCount===1?'error':'errors')
 if(node.warningCount)return node.warningCount+' '+(node.warningCount===1?'warning':'warnings')
 return isMatrixPlan(node)||node.id==='site-root'&&node.label==='Matrix'?'Planned':node.status==='ok'?'Static checks clear':'Not verified'
}
