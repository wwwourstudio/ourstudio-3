/** Protected generic architecture runtime, loaded only after owner scope admission.
 * No private records are acquired by importing these synchronous operations. */
export {buildMatrixGraph} from './matrixGraph'
export {inspectMatrixDraftGraph} from './matrixGraphDraft'
export {sourceProjectCompileResult,sourceProjectDependencyRoot,sourceProjectLogs,sourceProjectMetadata,sourceProjectEditPrompt,sourceProjectElement} from './sourceProjectGraph'
export {sourceProjectTaskGraph} from './sourceProjectTaskGraph'
export {sourceModulesAsDependencyTree,pathFromModuleId,sourceFunctionById} from './sourceModuleGraph'
