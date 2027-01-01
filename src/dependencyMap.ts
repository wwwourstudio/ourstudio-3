// Public dependency-map API; implementations are isolated by graph responsibility.
export type {DepStatus,DepIssue,DepNodeKind,AccountViewId,AccountDepContext,DepNode,DependencyCompileResult,DepMapAssumption,AutoCompileReport} from './dependency-map/types'
export {contrastRatio} from './dependency-map/diagnostics'
export {buildDojoRuntimeDiagnostic,findFailingLeafPath,getNodeAncestors,sectionLabelForNode} from './dependency-map/tree'
export {buildDependencyMap} from './dependency-map/build'
export {requiresOwnerInput,fixDependencyNode,canRequestOwnerAnswer,buildAssumptionFromNode,autoCompileSite} from './dependency-map/repair'
