/** Scope-neutral data and command grammar; no graph seed or protected runtime. */
export type MatrixDraftRecord={id:string;parent:string;label:string;purpose:string;inputs:string[];outputs:string[];checks:string[];requires:string[]}
export type MatrixDraftOverride={id:string;label:string;purpose:string;inputs:string[];outputs:string[];checks:string[]}
export type MatrixDraft={schema:'ourstudio.matrix-draft.v1';revision:number;records:MatrixDraftRecord[];overrides:MatrixDraftOverride[]}
export const EMPTY_MATRIX_DRAFT:MatrixDraft={schema:'ourstudio.matrix-draft.v1',revision:0,records:[],overrides:[]}
export type Spec={name:string;purpose?:string;inputs?:string[];outputs?:string[];checks?:string[];requires?:string[];children?:Spec[]}
export const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)
export const text=(x:unknown,max=160):x is string=>typeof x==='string'&&x.trim().length>0&&x.length<=max&&!/[\x00-\x1f\x7f]/.test(x)
export const strings=(x:unknown,max=160):x is string[]=>Array.isArray(x)&&x.length<=32&&x.every(s=>text(s,max))&&new Set(x).size===x.length

function isSpec(raw:unknown,depth=0,budget={count:0}):raw is Spec{
 if(depth>12||++budget.count>200||!object(raw)||!Object.keys(raw).every(k=>['name','purpose','inputs','outputs','checks','requires','children'].includes(k))||!text(raw.name)||raw.name!==raw.name.trim()||raw.purpose!==undefined&&!text(raw.purpose,1000))return false
 for(const k of ['inputs','outputs','checks','requires'])if(raw[k]!==undefined&&!strings(raw[k],k==='requires'?128:160))return false
 return raw.children===undefined||Array.isArray(raw.children)&&raw.children.every(c=>isSpec(c,depth+1,budget))
}
type MatrixCreateGroup={parent:string;spec:Spec}
export const validCreateGroups=(groups:unknown,bulk=false):groups is MatrixCreateGroup[]=>{const budget={count:0};return Array.isArray(groups)&&groups.length>=1&&groups.length<=50&&groups.every(g=>object(g)&&Object.keys(g).sort().join(',')==='parent,spec'&&text(g.parent,400)&&isSpec(g.spec,0,budget))&&new Set(groups.map(g=>g.parent)).size===groups.length&&(!bulk||new TextEncoder().encode(JSON.stringify(groups)).length<=192000)}
export type MatrixGraphCommand={kind:'create';parent:string;spec:Spec}|{kind:'create-many';graphs:MatrixCreateGroup[]}|{kind:'edit';target:string;patch:Partial<Omit<MatrixDraftRecord,'id'|'parent'|'requires'>>}|BindingDeclarationBatch|{kind:'invalid';reason:string}
export function parseMatrixGraphCommand(prompt:string):MatrixGraphCommand|null{
 const q=prompt.trim().replace(/^(?:hey )?dojo[,!: ]+/i,'')
 const declarations=q.match(/^declare graph bindings\s*:\s*([\s\S]+)$/i)
 if(declarations){try{if(new TextEncoder().encode(declarations[1]).length>64000)throw Error();const v=JSON.parse(declarations[1]);if(!object(v)||Object.keys(v).sort().join(',')!=='bindings,graphDigest,revision')throw Error();const command={kind:'declare-bindings',...v};if(!validBindingDeclarationBatch(command))throw Error();return command}catch{return {kind:'invalid',reason:'Provide Declare graph bindings: {"revision":0,"graphDigest":"exact current draft SHA256","bindings":[{"target":"exact authored protected ID","label":"exact current label","operationId":"qualified operation ID","inputSchema":"exact schema","outputSchema":"exact schema","verifierId":"exact verifier","requires":[]}]}. One to 100; no partial changes or execution.'}}}
 if(/^declare graph bindings\b/i.test(q))return {kind:'invalid',reason:'Exact pinned binding declaration JSON required. No graph changed.'}
 const many=q.match(/^create (?:matrix |dependency )?graphs\s*:\s*([\s\S]+)$/i)
 if(many){try{if(new TextEncoder().encode(many[1]).length>192000)throw Error();const v=JSON.parse(many[1]);if(!object(v)||Object.keys(v).join()!=='graphs'||!Array.isArray(v.graphs)||!v.graphs.every(g=>object(g)&&Object.keys(g).sort().join(',')==='graph,parent'))throw Error();const graphs=v.graphs.map(g=>({parent:g.parent,spec:g.graph}));if(!validCreateGroups(graphs,true))throw Error();return {kind:'create-many',graphs}}catch{return {kind:'invalid',reason:'Provide Create graphs: {"graphs":[{"parent":"exact existing branch ID","graph":{"name":"Name","children":[]}}]}. Up to 50 distinct existing parents and 200 total records; no partial changes.'}}}
 const create=q.match(/^create (?:matrix |dependency )?graph\s*:\s*([\s\S]+)$/i)
 if(create){try{const v=JSON.parse(create[1]);if(!object(v)||!text(v.parent,400)||!isSpec(v.graph))throw Error();return {kind:'create',parent:v.parent,spec:v.graph}}catch{return {kind:'invalid',reason:'Provide Create graph: {"parent":"unique branch ID or full path","graph":{"name":"Name","children":[{"name":"Function","purpose":"...","inputs":["..."],"outputs":["..."],"checks":["..."]}]}}.'}}}
 const add=q.match(/^add (?:a |new )?(?:branch|leaf|function)\s+["“]?(.+?)["”]?\s+under\s+(.+?)\.?$/i)
 if(add&&text(add[1])&&text(add[2],400))return {kind:'create',parent:add[2],spec:{name:add[1]}}
 const edit=q.match(/^edit (?:matrix |dependency )?(?:node|leaf|branch)\s*:\s*([\s\S]+)$/i)
 if(edit){try{const v=JSON.parse(edit[1]);if(!object(v)||!text(v.target,400)||!object(v.patch)||!Object.keys(v.patch).length||!Object.keys(v.patch).every(k=>['label','purpose','inputs','outputs','checks'].includes(k)))throw Error();return {kind:'edit',target:v.target,patch:v.patch}}catch{return {kind:'invalid',reason:'Provide Edit node: {"target":"draft node ID","patch":{"label":"Name","purpose":"...","inputs":[],"outputs":[],"checks":[]}}.'}}}
 return null
}
/** Graph manifests are inert local data until the owner explicitly requests import. */
export const MATRIX_GRAPH_MANIFEST_LIMIT=192000
export const MATRIX_GRAPH_MANIFEST_ACCEPT='application/json,.json'
export const isMatrixGraphManifestFile=(file:Pick<File,'name'>)=>/\.json$/i.test(file.name)
export function validMatrixGraphManifestFile(file:Pick<File,'name'|'type'|'size'>){
 if(!isMatrixGraphManifestFile(file)||!['','application/json','text/json','text/plain','application/octet-stream'].includes(file.type))return 'Choose a local .json graph manifest.'
 if(!Number.isSafeInteger(file.size)||file.size<=0||file.size>MATRIX_GRAPH_MANIFEST_LIMIT)return 'Choose a nonempty graph manifest up to 192,000 bytes.'
 return null
}
export const wantsMatrixGraphManifestImport=(text:string)=>/^(?:import dependency graph manifest|import graph manifest)$/i.test(text.trim().replace(/^\[Dot\]\s+/i,''))
export function parseMatrixGraphManifest(bytes:ArrayBuffer):Extract<MatrixGraphCommand,{kind:'create-many'}>{
 if(bytes.byteLength<1||bytes.byteLength>MATRIX_GRAPH_MANIFEST_LIMIT)throw Error('Choose a nonempty graph manifest up to 192,000 bytes.')
 let body:unknown
 try{body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}catch{throw Error('The graph manifest must be valid UTF-8 JSON.')}
 const command=parseMatrixGraphCommand('Create graphs: '+JSON.stringify(Array.isArray(body)?{graphs:body}:body))
 if(command?.kind!=='create-many')throw Error(command?.kind==='invalid'?command.reason:'Choose a valid bulk graph manifest.')
 return command
}

/** Shared compiled descriptors for the already implemented authored operations.
 * No graph payload supplies code, adapters, authority or verification results. */
export const DIAGNOSTIC_TRANSITION_OPERATIONS={normalize:'ourstudio.normalize-diagnostic-identity.v1',origin:'ourstudio.disambiguate-diagnostic-origin.v1',range:'ourstudio.resolve-diagnostic-source-range.v1',fingerprint:'ourstudio.fingerprint-diagnostic-lineage.v1',baseline:'ourstudio.select-baseline-import-recipe.v1',candidate:'ourstudio.select-candidate-import-recipe.v1',unsupported:'ourstudio.identify-unsupported-diagnostic-contract.v1'} as const
export const diagnosticLabels={normalize:['Normalize diagnostic identity','Identify exact prior diagnostic leaf'],origin:['Disambiguate source origin'],range:['Resolve source range against AST'],fingerprint:['Fingerprint failure lineage'],baseline:['Select unique baseline import repair'],candidate:['Select unique candidate import repair'],unsupported:['Identify unsupported diagnostic contract']} as const
const diagnosticStages=Object.keys(DIAGNOSTIC_TRANSITION_OPERATIONS) as (keyof typeof DIAGNOSTIC_TRANSITION_OPERATIONS)[]
const diagnosticBindingRules=[...diagnosticStages.map(stage=>({id:DIAGNOSTIC_TRANSITION_OPERATIONS[stage],labels:diagnosticLabels[stage] as readonly string[],prior:stage==='normalize'?null:DIAGNOSTIC_TRANSITION_OPERATIONS[stage==='origin'?'normalize':stage==='range'?'origin':stage==='fingerprint'?'range':'fingerprint']})),{id:'ourstudio.source-recipe-descriptor-match.v1',labels:['Match trusted adapter descriptor'],prior:null},{id:'ourstudio.source-candidate-identity-compare.v1',labels:['Compare candidate identities'],prior:null}]
export const isDiagnosticBinding=(id:string)=>diagnosticBindingRules.some(r=>r.id===id)
export function validDiagnosticBindingRecord(record:MatrixDraftRecord,operationId:string,prior?:MatrixDraftRecord,priorOperation?:string){
 if(operationId==='ourstudio.source-target-grounding.v1')return record.label==='Unfamiliar source v1 - Ground exact source target'&&record.checks.includes('effect:read-only-observation')&&record.requires.length===0
 const rule=diagnosticBindingRules.find(r=>r.id===operationId)
 if(!rule)return true
 if(!rule.labels.some(label=>record.label==='Executable transition v2 - '+label)||!record.checks.includes('effect:read-only-observation')||record.requires.length!==(rule.prior?1:0))return false
 if(!rule.prior)return true
 const expected=diagnosticBindingRules.find(r=>r.id===rule.prior)
 return Boolean(prior&&prior.id===record.requires[0]&&priorOperation===rule.prior&&prior.checks.includes('effect:read-only-observation')&&expected?.labels.some(label=>prior.label==='Executable transition v2 - '+label))
}
const diagnosticBindingDescriptors=diagnosticBindingRules.map(r=>({id:r.id,inputSchema:r.id,outputSchema:r.id.replace('.v1','-result.v1'),verifierId:r.id.replace('.v1','-verifier.v1')}))
export const REUSABLE_BINDING_CONTRACTS=[
 {id:'ourstudio.clarification-existing-answer.v1',inputSchema:'ourstudio.clarification-existing-answer.v1',outputSchema:'ourstudio.clarification-existing-answer-result.v1',verifierId:'ourstudio.clarification-existing-answer-verifier.v1'},
 {id:'ourstudio.clarification-minimal-question.v1',inputSchema:'ourstudio.clarification-minimal-question.v1',outputSchema:'ourstudio.clarification-minimal-question-result.v1',verifierId:'ourstudio.clarification-minimal-question-verifier.v1'},
 {id:'ourstudio.catalog-lookup.v1',inputSchema:'ourstudio.catalog-lookup.v1',outputSchema:'ourstudio.catalog-lookup-result.v1',verifierId:'ourstudio.catalog-lookup-verifier.v1'},
 {id:'ourstudio.owner-task-input.v1',inputSchema:'ourstudio.owner-task-input-request.v1',outputSchema:'ourstudio.owner-task-input-receipt.v1',verifierId:'ourstudio.owner-task-input-verifier.v1'},
 {id:'ourstudio.owner-greeting-step.v1',inputSchema:'ourstudio.owner-greeting-step.v1',outputSchema:'ourstudio.owner-greeting-step-receipt.v1',verifierId:'ourstudio.owner-greeting-step-verifier.v1'},
 {id:'ourstudio.graph-binding-diagnosis.v1',inputSchema:'ourstudio.graph-binding-diagnosis.v1',outputSchema:'ourstudio.graph-binding-diagnosis-result.v1',verifierId:'ourstudio.graph-binding-diagnosis-verifier.v1'},
 {id:'ourstudio.graph-blocked-leaf-observation.v1',inputSchema:'ourstudio.graph-blocked-leaf-observation.v1',outputSchema:'ourstudio.graph-blocked-leaf-observation-result.v1',verifierId:'ourstudio.graph-blocked-leaf-observation-verifier.v1'},
 {id:'ourstudio.graph-atomic-inventory.v1',inputSchema:'ourstudio.graph-atomic-inventory.v1',outputSchema:'ourstudio.graph-atomic-inventory-result.v1',verifierId:'ourstudio.graph-atomic-inventory-verifier.v1'},
 {id:'ourstudio.graph-closure-pin.v1',inputSchema:'ourstudio.graph-closure-pin.v1',outputSchema:'ourstudio.graph-closure-pin-result.v1',verifierId:'ourstudio.graph-closure-pin-verifier.v1'},
 {id:'ourstudio.graph-blocker-classification.v1',inputSchema:'ourstudio.graph-blocker-classification.v1',outputSchema:'ourstudio.graph-blocker-classification-result.v1',verifierId:'ourstudio.graph-blocker-classification-verifier.v1'},
 {id:'ourstudio.neo-logical-leaf-identity.v1',inputSchema:'ourstudio.neo-logical-leaf-identity.v1',outputSchema:'ourstudio.neo-logical-leaf-identity-result.v1',verifierId:'ourstudio.neo-logical-leaf-identity-verifier.v1'},
 {id:'ourstudio.neo-leaf-readiness.v1',inputSchema:'ourstudio.neo-leaf-readiness.v1',outputSchema:'ourstudio.neo-leaf-readiness-result.v1',verifierId:'ourstudio.neo-leaf-readiness-verifier.v1'},
 {id:'ourstudio.original-task-identity.v1',inputSchema:'ourstudio.original-task-identity.v1',outputSchema:'ourstudio.original-task-identity-result.v1',verifierId:'ourstudio.original-task-identity-verifier.v1'},
 {id:'ourstudio.original-task-input-readback.v1',inputSchema:'ourstudio.original-task-input-readback.v1',outputSchema:'ourstudio.original-task-input-readback-result.v1',verifierId:'ourstudio.original-task-input-readback-verifier.v1'},
 {id:'ourstudio.original-task-source-recipe.v1',inputSchema:'ourstudio.original-task-source-recipe.v1',outputSchema:'ourstudio.original-task-source-recipe-result.v1',verifierId:'ourstudio.original-task-source-recipe-verifier.v1'},
 {id:'ourstudio.history-task-dispatch-candidate.v1',inputSchema:'ourstudio.history-task-dispatch-candidate.v1',outputSchema:'ourstudio.history-task-dispatch-candidate-result.v1',verifierId:'ourstudio.history-task-dispatch-candidate-verifier.v1'},
 {id:'ourstudio.history-task-compile-candidate.v1',inputSchema:'ourstudio.history-task-compile-candidate.v1',outputSchema:'ourstudio.history-task-compile-candidate-result.v1',verifierId:'ourstudio.history-task-compile-candidate-verifier.v1'},
 {id:'ourstudio.history-task-rollup.v1',inputSchema:'ourstudio.history-task-rollup.v1',outputSchema:'ourstudio.history-task-rollup-result.v1',verifierId:'ourstudio.history-task-rollup-verifier.v1'},
 {id:'ourstudio.graph-source-publication-review.v1',inputSchema:'ourstudio.graph-source-publication-review.v1',outputSchema:'ourstudio.graph-source-publication-review-result.v1',verifierId:'ourstudio.graph-source-publication-review-verifier.v1'},
 {id:'ourstudio.source-target-grounding.v1',inputSchema:'ourstudio.source-target-grounding.v1',outputSchema:'ourstudio.source-target-grounding-result.v1',verifierId:'ourstudio.source-target-grounding-verifier.v1'},
...diagnosticBindingDescriptors,
] as const
export type BindingDeclaration={target:string;label:string;operationId:string;inputSchema:string;outputSchema:string;verifierId:string;requires:string[]}
export type BindingDeclarationBatch={kind:'declare-bindings';revision:number;graphDigest:string;bindings:BindingDeclaration[]}
export const isObservationBinding=(operationId:string)=>['ourstudio.clarification-existing-answer.v1','ourstudio.clarification-minimal-question.v1','ourstudio.graph-blocked-leaf-observation.v1','ourstudio.graph-atomic-inventory.v1','ourstudio.graph-closure-pin.v1','ourstudio.graph-blocker-classification.v1','ourstudio.neo-logical-leaf-identity.v1','ourstudio.neo-leaf-readiness.v1','ourstudio.original-task-identity.v1','ourstudio.original-task-input-readback.v1','ourstudio.original-task-source-recipe.v1','ourstudio.history-task-rollup.v1','ourstudio.graph-source-publication-review.v1','ourstudio.source-target-grounding.v1'].includes(operationId)||isDiagnosticBinding(operationId)
export function reusableBindingContract(operationId:string){const matches=REUSABLE_BINDING_CONTRACTS.filter(r=>r.id===operationId);return matches.length===1?matches[0]:null}
export function validBindingDeclarationBatch(x:unknown):x is BindingDeclarationBatch{
 if(!object(x)||Object.keys(x).sort().join(',')!=='bindings,graphDigest,kind,revision'||x.kind!=='declare-bindings'||!Number.isSafeInteger(x.revision)||Number(x.revision)<0||typeof x.graphDigest!=='string'||!/^[a-f0-9]{64}$/.test(x.graphDigest)||!Array.isArray(x.bindings)||x.bindings.length<1||x.bindings.length>100)return false
 const ids=new Set<string>();for(const r of x.bindings){if(!object(r)||Object.keys(r).sort().join(',')!=='inputSchema,label,operationId,outputSchema,requires,target,verifierId'||typeof r.target!=='string'||!/^matrix-draft-[a-f0-9-]{36}$/.test(r.target)||ids.has(r.target)||!text(r.label)||r.label.trim()!==r.label||typeof r.operationId!=='string'||!strings(r.requires,128))return false;ids.add(r.target);const op=reusableBindingContract(r.operationId);if(!op||r.inputSchema!==op.inputSchema||r.outputSchema!==op.outputSchema||r.verifierId!==op.verifierId)return false}
 return true
}

/** Check that every batch-admissible descriptor exists exactly once in the
 * actual compiled authored runtime registry. No fake registry or graph code. */
export function assertReusableBindingRegistry(registry:readonly {id:string;inputSchema:string;outputSchema:string;verifierId:string;execute:unknown;verify:unknown;validateInput:unknown}[],diagnosticContextAvailable=false){for(const d of REUSABLE_BINDING_CONTRACTS){const matches=registry.filter(r=>r.id===d.id);if(!diagnosticContextAvailable&&isDiagnosticBinding(d.id)&&matches.length===0)continue;if(matches.length!==1||matches[0].inputSchema!==d.inputSchema||matches[0].outputSchema!==d.outputSchema||matches[0].verifierId!==d.verifierId||['execute','verify','validateInput'].some(k=>typeof matches[0][k as 'execute'|'verify'|'validateInput']!=='function'))throw Error('Compiled reusable declaration contract unavailable: '+d.id)}}

/** Exact original-task chain; declaration of an effect does not approve its execution. */
export const ORIGINAL_TASK_BINDING_CHAIN=[
 ['ourstudio.original-task-identity.v1','Original continuation v1 - Resolve next owner task identity'],
 ['ourstudio.original-task-input-readback.v1','Original continuation v1 - Verify original input receipt'],
 ['ourstudio.original-task-source-recipe.v1','Original continuation v1 - Bind qualified source recipe'],
 ['ourstudio.history-task-dispatch-candidate.v1','Original continuation v1 - Dispatch isolated Neo candidate'],
 ['ourstudio.history-task-compile-candidate.v1','Original continuation v1 - Compile exact task candidate'],
 ['ourstudio.history-task-rollup.v1','Original continuation v1 - Reconcile and roll up original task'],
] as const
export const isOriginalTaskBinding=(operationId:string)=>ORIGINAL_TASK_BINDING_CHAIN.some(row=>row[0]===operationId)
export const originalTaskEffectMarker=(operationId:string)=>operationId===ORIGINAL_TASK_BINDING_CHAIN[3][0]?'effect:explicit-source-candidate':operationId===ORIGINAL_TASK_BINDING_CHAIN[4][0]?'effect:explicit-candidate-compiler':null
