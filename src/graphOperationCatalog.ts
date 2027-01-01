import {OWNER_REVOCATION_DESCRIPTOR,OWNER_REVOCATION_TARGET,OWNER_REVOCATION_INPUT} from './ownerRevocationContract'
import {CANDIDATE_REPAIR_DESCRIPTOR} from './candidateRepairOperationDescriptor'
import {SOURCE_ASSEMBLY_DESCRIPTOR,SOURCE_ASSEMBLY_TARGET,SOURCE_ASSEMBLY_INPUT,validSourceAssemblyIntent,type SourceAssemblyIntent} from './sourceAssemblyOperationDescriptor'
import {DIAGNOSTIC_REPAIR_DESCRIPTOR} from './diagnosticRepairOperationDescriptor'
import {SOURCE_LEAF_OPERATION_DESCRIPTOR,SOURCE_LEAF_OPERATION_TARGET,validSourceLeafOperationIntent} from './sourceLeafOperationDescriptor'
import {validComponentModelIntent,type ComponentModelIntent} from './componentModelSynthesis'

/** Exact operation bindings are versioned and opt-in; this is not a universal graph executor. */
export const GRAPH_OPERATION_CATALOG=[{
 lane:'component-model',id:'axiom.component-model-candidate.v1',leaf:'design-26',project:'system:ourstudio',
 label:'Code synthesis · typed component model',input:'ourstudio.component-model-goal.v1 + exact first importer leaf',
 output:'owner-local verified new-module candidate; compilation and publication not granted',
 inputSchema:'ourstudio.component-model-goal.v1',outputSchema:'ourstudio.source-module-creation.v1',verifierId:'axiom.exact-component-model-verifier.v1',
 state:'candidate-only',load:()=>import('./runNeoComponentModel'),validate:validComponentModelIntent
},SOURCE_LEAF_OPERATION_DESCRIPTOR,DIAGNOSTIC_REPAIR_DESCRIPTOR,SOURCE_ASSEMBLY_DESCRIPTOR,CANDIDATE_REPAIR_DESCRIPTOR,OWNER_REVOCATION_DESCRIPTOR] as const
export type GraphOperationDescriptor=typeof GRAPH_OPERATION_CATALOG[number]
export type ComponentGraphOperationDescriptor=Extract<GraphOperationDescriptor,{lane:'component-model'}>
export type GraphOperationRequest={kind:'graph-operation-list'}|{kind:'graph-operation-check';target:string}|{kind:'graph-operation-help';request:string;leaf?:'design-26'|typeof SOURCE_LEAF_OPERATION_TARGET|typeof SOURCE_ASSEMBLY_TARGET}|{kind:'graph-operation-run';leaf:string;input:unknown}|{kind:'graph-operation-review-assembly';input:SourceAssemblyIntent}|{kind:'graph-operation-confirm-assembly';input:SourceAssemblyIntent;reviewDigest:string}|{kind:'graph-operation-repair-source';digest:string}|{kind:'graph-operation-compile-source';digest:string}|{kind:'graph-operation-invalid'}
export const graphOperationFor=(leaf:string)=>GRAPH_OPERATION_CATALOG.find(o=>o.leaf===leaf)
const sourceHelp=(s:string)=>/\b(?:edit|change|replace|update|modify|rewrite)\b/i.test(s)&&/\b(?:source (?:leaf|range|function|region)|source code (?:leaf|range|function|region)|typescript (?:leaf|range|function|region))\b/i.test(s)&&!/^edit source leaves?\s*[:\n]/i.test(s)
export function parseGraphOperationRequest(text:string):GraphOperationRequest|null{
 const s=text.trim().replace(/^dojo[,!:]\s*/i,'')
 if(/^(?:check|verify|fix) (?:design-635(?: \[unbound-leaf\])?|(?:current owner )?revocation)[.!]?$/i.test(s))return {kind:'graph-operation-run',leaf:OWNER_REVOCATION_TARGET,input:{schema:OWNER_REVOCATION_INPUT}}
 if(/^show graph operations$/i.test(s))return {kind:'graph-operation-list'}
 const assembly=s.match(/^(review|confirm) source assembly:\s*([\s\S]+)$/i);if(assembly){try{if(new TextEncoder().encode(assembly[2]).length>20000)throw Error();const raw=JSON.parse(assembly[2]),review=assembly[1].toLowerCase()==='review',children=review?raw:raw?.children,input={schema:SOURCE_ASSEMBLY_INPUT,children:Array.isArray(children)?children.map(digest=>({kind:'source-leaf',digest})):[]};if(!validSourceAssemblyIntent(input)||!review&&(!raw||Object.keys(raw).sort().join(',')!=='children,reviewDigest'||typeof raw.reviewDigest!=='string'||!/^([a-f0-9]{64})$/.test(raw.reviewDigest)))throw Error();return review?{kind:'graph-operation-review-assembly',input}:{kind:'graph-operation-confirm-assembly',input,reviewDigest:raw.reviewDigest}}catch{return {kind:'graph-operation-invalid'}}}
 if(/^(?:review|confirm) source assembly\b/i.test(s))return {kind:'graph-operation-invalid'}
 if(/^(?:assemble|combine|merge) (?:the |my )?(?:verified )?(?:source candidates|source leaves|source edits|source changes)[.!]?$/i.test(s))return {kind:'graph-operation-help',request:s,leaf:SOURCE_ASSEMBLY_TARGET}
 const repairSource=s.match(/^(?:fix|repair) source candidate:\s*([a-f0-9]{64})$/i);if(repairSource)return {kind:'graph-operation-repair-source',digest:repairSource[1].toLowerCase()}
 if(/^(?:fix|repair) source candidate\b/i.test(s))return {kind:'graph-operation-invalid'}
 const compileSource=s.match(/^compile source candidate:\s*([a-f0-9]{64})$/i);if(compileSource)return {kind:'graph-operation-compile-source',digest:compileSource[1].toLowerCase()}
 if(/^compile source candidate\b/i.test(s))return {kind:'graph-operation-invalid'}
 const check=s.match(/^(?:check|compile) executable graph:?\s+([A-Za-z0-9_:-]{1,128})$/i);if(check)return {kind:'graph-operation-check',target:check[1]}
 const leafConfirmation=s.match(/^(?:i\s+)?confirm(?: and run)? (?:this|the) source leaf replacement:\s*([\s\S]+)$/i)
 if(leafConfirmation){try{if(new TextEncoder().encode(leafConfirmation[1]).length>20000)throw Error();const input:unknown=JSON.parse(leafConfirmation[1]);return validSourceLeafOperationIntent(input)?{kind:'graph-operation-run',leaf:SOURCE_LEAF_OPERATION_TARGET,input}:{kind:'graph-operation-invalid'}}catch{return {kind:'graph-operation-invalid'}}}
 const confirmation=s.match(/^(?:i\s+)?confirm(?: and run)? (?:this|the) component view[- ]model:\s*([\s\S]+)$/i)
 if(confirmation){try{if(new TextEncoder().encode(confirmation[1]).length>20000)throw Error();const input:unknown=JSON.parse(confirmation[1]);return validComponentModelIntent(input)?{kind:'graph-operation-run',leaf:'design-26',input}:{kind:'graph-operation-invalid'}}catch{return {kind:'graph-operation-invalid'}}}
 const m=s.match(/^run graph operation:\s*([\s\S]+)$/i)
 if(!m){if(/^run graph operation\b/i.test(s))return {kind:'graph-operation-invalid'};if(s.length<=400&&sourceHelp(s))return {kind:'graph-operation-help',request:s,leaf:SOURCE_LEAF_OPERATION_TARGET};if(s.length<=400&&/\b(?:build|create|make|generate|synthesize)\b/i.test(s)&&/\b(?:component model|component view model|view[- ]model|summary card|status card)\b/i.test(s))return {kind:'graph-operation-help',request:s,leaf:'design-26'};return null}
 try{if(new TextEncoder().encode(m[1]).length>20000)throw Error();const o:unknown=JSON.parse(m[1]);if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).sort().join(',')!=='input,leaf')throw Error();const r=o as {leaf:unknown;input:unknown};if(typeof r.leaf!=='string'||!r.leaf.trim()||r.leaf.length>128)throw Error();return {kind:'graph-operation-run',leaf:r.leaf,input:r.input}}catch{return {kind:'graph-operation-invalid'}}
}
export function requireGraphOperationInput(leaf:string,input:unknown):{descriptor:ComponentGraphOperationDescriptor;intent:ComponentModelIntent}{
 const descriptor=graphOperationFor(leaf);if(!descriptor)throw Error('This exact graph leaf has no qualified operation binding. It remains planned or unavailable; no worker was assigned.')
 if(descriptor.lane==='owner-revocation')throw Error('This read-only owner observation cannot assign a source or module worker.')
 if(descriptor.lane!=='component-model')throw Error('This exact graph operation uses the separate source replacement lane. No module worker was assigned.')
 if(!validComponentModelIntent(input))throw Error('The typed input does not satisfy the exact operation contract. No worker was assigned.')
 return {descriptor,intent:{goal:structuredClone(input.goal),importerId:input.importerId}}
}
export function graphOperationListMessage(){return GRAPH_OPERATION_CATALOG.map(o=>`${o.leaf} · ${o.label} (${o.state}). Input: ${o.input}. Output: ${o.output}.`).join('\n')+'\nAll unlisted graph leaves are not bound to an executable operation. Run graph operation: {"leaf":"exact ID","input":{...}}. No automatic publication.'}

export function graphOperationHelpMessage(request='',leaf?:string){if(leaf===SOURCE_ASSEMBLY_TARGET)return 'Choose at least two exact saved source candidate digests from your own Neo receipts. Review source assembly: ["first digest","second digest"] will check their exact ranges, owner, Matrix and source revision, without saving or compiling. Confirm the returned review before compiling. Mixed new-file candidates cannot be combined.';if(leaf===SOURCE_LEAF_OPERATION_TARGET||sourceHelp(request))return 'I can prepare one exact existing TypeScript source function or region replacement as an encrypted, independently verified candidate. Audit source code and find the exact source leaf, then tell me the precise replacement code. I cannot invent missing source or source ranges. To run, reply I confirm this source leaf replacement: followed by JSON {schema:"ourstudio.source-leaf-replacement.v1",edits:[{id:"exact audited source leaf ID",code:"exact replacement code"}]}. No compilation or publication is requested.';return 'I found a qualified candidate-only operation for typed component data. It can create a new TypeScript view model, not a complete visual component. Tell me the component name, heading, each text/count/boolean status row, and the exact first source region of the importer. I will need that typed contract before any worker can run. Once the details are complete, explicitly reply I confirm this component view model: followed by the typed JSON {goal:{schema,name,heading,rows},importerId}. The goal schema is ourstudio.component-model-goal.v1. Rows are text/count with id,label,field,fallback or state with id,label,field,whenTrue,whenFalse. This confirmation selects the exact qualified operation without needing its graph ID. Use Show graph operations for technical details. No source changed.'}
