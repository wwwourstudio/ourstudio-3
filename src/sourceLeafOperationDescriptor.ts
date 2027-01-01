import {parseSourceLeafIntent,type LeafEditIntent} from './dojoSourceLeafPlan'

export const SOURCE_LEAF_OPERATION='axiom.source-leaf-replacement.v1' as const
export const SOURCE_LEAF_OPERATION_TARGET='matrix-v5-456' as const
export const SOURCE_LEAF_OPERATION_INPUT='ourstudio.source-leaf-replacement.v1' as const
export const SOURCE_LEAF_OPERATION_OUTPUT='ourstudio.graph-bound-source-leaf-candidate.v1' as const
export type SourceLeafOperationIntent={schema:typeof SOURCE_LEAF_OPERATION_INPUT;edits:[LeafEditIntent]}

/** Exactly one user-provided replacement in the audited source map. Never infer
 * missing code, invent a source range or grant compile/publish authority. */
export function validSourceLeafOperationIntent(raw:unknown):raw is SourceLeafOperationIntent{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).sort().join(',')!=='edits,schema')return false
 const x=raw as SourceLeafOperationIntent
 if(x.schema!==SOURCE_LEAF_OPERATION_INPUT||!Array.isArray(x.edits)||x.edits.length!==1)return false
 try{return Boolean(parseSourceLeafIntent('Edit source leaves: '+JSON.stringify({edits:x.edits})))}catch{return false}
}
export const SOURCE_LEAF_OPERATION_DESCRIPTOR={
 lane:'source-leaf-replacement',id:SOURCE_LEAF_OPERATION,leaf:SOURCE_LEAF_OPERATION_TARGET,project:'system:ourstudio',
 label:'Exact authorized TypeScript source range replacement',
 input:'ourstudio.source-leaf-replacement.v1 + one exact audited source leaf ID and supplied replacement',
 output:'Owner-local encrypted candidate and independently checked source leaf receipt; compilation/publication remain pending.',
 inputSchema:SOURCE_LEAF_OPERATION_INPUT,outputSchema:SOURCE_LEAF_OPERATION_OUTPUT,verifierId:'axiom.source-leaf-receipt-verifier.v1',
 state:'candidate-only',load:()=>import('./runGraphBoundSourceLeafOperation'),validate:validSourceLeafOperationIntent
} as const
