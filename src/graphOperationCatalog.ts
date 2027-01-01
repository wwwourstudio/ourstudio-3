import {validComponentModelIntent,type ComponentModelIntent} from './componentModelSynthesis'

/** Exact operation bindings are versioned and opt-in; this is not a universal graph executor. */
export const GRAPH_OPERATION_CATALOG=[{
 id:'axiom.component-model-candidate.v1',leaf:'design-26',project:'system:ourstudio',
 label:'Code synthesis · typed component model',input:'ourstudio.component-model-goal.v1 + exact first importer leaf',
 output:'owner-local verified new-module candidate; compilation and publication not granted',
 inputSchema:'ourstudio.component-model-goal.v1',outputSchema:'ourstudio.source-module-creation.v1',verifierId:'axiom.exact-component-model-verifier.v1',
 state:'candidate-only',load:()=>import('./runNeoComponentModel'),validate:validComponentModelIntent
}] as const
export type GraphOperationDescriptor=typeof GRAPH_OPERATION_CATALOG[number]
export type GraphOperationRequest={kind:'graph-operation-list'}|{kind:'graph-operation-check';target:string}|{kind:'graph-operation-help';request:string}|{kind:'graph-operation-run';leaf:string;input:unknown}|{kind:'graph-operation-invalid'}
export const graphOperationFor=(leaf:string)=>GRAPH_OPERATION_CATALOG.find(o=>o.leaf===leaf)
export function parseGraphOperationRequest(text:string):GraphOperationRequest|null{
 const s=text.trim().replace(/^dojo[,!:]\s*/i,'')
 if(/^show graph operations$/i.test(s))return {kind:'graph-operation-list'}
 const check=s.match(/^(?:check|compile) executable graph:?\s+([A-Za-z0-9_:-]{1,128})$/i);if(check)return {kind:'graph-operation-check',target:check[1]}
 const confirmation=s.match(/^(?:i\s+)?confirm(?: and run)? (?:this|the) component view[- ]model:\s*([\s\S]+)$/i)
 if(confirmation){try{if(new TextEncoder().encode(confirmation[1]).length>20000)throw Error();const input:unknown=JSON.parse(confirmation[1]);const entry=GRAPH_OPERATION_CATALOG.find(o=>o.validate(input));return entry?{kind:'graph-operation-run',leaf:entry.leaf,input}:{kind:'graph-operation-invalid'}}catch{return {kind:'graph-operation-invalid'}}}
 const m=s.match(/^run graph operation:\s*([\s\S]+)$/i)
 if(!m){if(/^run graph operation\b/i.test(s))return {kind:'graph-operation-invalid'};if(s.length<=400&&/\b(?:build|create|make|generate|synthesize)\b/i.test(s)&&/\b(?:component model|component view model|view[- ]model|summary card|status card)\b/i.test(s))return {kind:'graph-operation-help',request:s};return null}
 try{if(new TextEncoder().encode(m[1]).length>20000)throw Error();const o:unknown=JSON.parse(m[1]);if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).sort().join(',')!=='input,leaf')throw Error();const r=o as {leaf:unknown;input:unknown};if(typeof r.leaf!=='string'||!r.leaf.trim()||r.leaf.length>128)throw Error();return {kind:'graph-operation-run',leaf:r.leaf,input:r.input}}catch{return {kind:'graph-operation-invalid'}}
}
export function requireGraphOperationInput(leaf:string,input:unknown):{descriptor:GraphOperationDescriptor;intent:ComponentModelIntent}{
 const descriptor=graphOperationFor(leaf);if(!descriptor)throw Error('This exact graph leaf has no qualified operation binding. It remains planned or unavailable; no worker was assigned.')
 if(!descriptor.validate(input))throw Error('The typed input does not satisfy the exact operation contract. No worker was assigned.')
 return {descriptor,intent:{goal:structuredClone(input.goal),importerId:input.importerId}}
}
export function graphOperationListMessage(){return GRAPH_OPERATION_CATALOG.map(o=>`${o.leaf} · ${o.label} (${o.state}). Input: ${o.input}. Output: ${o.output}.`).join('\n')+'\nAll unlisted graph leaves are not bound to an executable operation. Run graph operation: {"leaf":"exact ID","input":{...}}. No automatic publication.'}

export function graphOperationHelpMessage(){return 'I found a qualified candidate-only operation for typed component data. It can create a new TypeScript view model, not a complete visual component. Tell me the component name, heading, each text/count/boolean status row, and the exact first source region of the importer. I will need that typed contract before any worker can run. Once the details are complete, explicitly reply I confirm this component view model: followed by the typed JSON {goal:{schema,name,heading,rows},importerId}. The goal schema is ourstudio.component-model-goal.v1. Rows are text/count with id,label,field,fallback or state with id,label,field,whenTrue,whenFalse. This confirmation selects the exact qualified operation without needing its graph ID. Use Show graph operations for technical details. No source changed.'}
