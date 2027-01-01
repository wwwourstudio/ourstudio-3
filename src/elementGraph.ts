/** Stable element graph API. Implementation is split by graph contract, rendered inputs,
 * inheritance, structural validation and diagnosis; caller identities remain unchanged. */
export {ELEMENT_GRAPH_RECIPE, elementGraphReference, MAX_DIAGNOSIS_DEPTH} from './element-graph/contracts'
export type {ElementGraphReference, RenderRule, ElementDefinition, ParameterInstance, ElementGraph, GraphDiagnosticCode, GraphDiagnosticIssue, InheritedPropertyEntry, NodeInheritanceSnapshot, ElementGraphDiagnosis} from './element-graph/contracts'
export {buildElementGraph, findGraphInstances} from './element-graph/build'
export {diagnoseElementGraph, verifyElementGraph} from './element-graph/diagnosis'
export {resolveInheritedProperties} from './element-graph/inheritance'
