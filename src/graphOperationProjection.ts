import type {DepNode,DepIssue} from './dependencyMap'
import type {MatrixDraft} from './matrixGraphDraft'
import type {SourceModuleGraph} from './sourceModuleGraph'
import type {ArchivedModuleCreation} from './ownerModuleCreationArchive'
import {assertGraphBoundCandidateCurrent} from './graphExecutionAdmission'
import {validNewModuleReceipt} from './sourceModuleCreation'
export const GRAPH_OPERATION_RECEIPT_EVENT='ourstudio-graph-operation-receipt-changed'
function node(id:string,label:string,sublabel:string,status:DepNode['status'],children:DepNode[]=[],issues:DepIssue[]=[],requirementIds?:string[]):DepNode{
 const errorCount=issues.filter(i=>i.severity==='error').length+children.reduce((n,c)=>n+c.errorCount,0),warningCount=issues.filter(i=>i.severity==='warning').length+children.reduce((n,c)=>n+c.warningCount,0)
 return {id,label,sublabel,kind:children.length?'group':'leaf',status:errorCount?'error':warningCount?'warning':status,ownStatus:status,issues,errorCount,warningCount,issueCount:errorCount+warningCount,children,...(requirementIds?{requirementIds}:{})}
}
/** Only used after exact encrypted archive readback and current-scope admission.
 * The observed candidate has its own node. Canonical architecture remains planned. */
function project(record:ArchivedModuleCreation):DepNode{
 const b=record.binding!,base='graph-operation-evidence:'+record.candidateDigest,constReceipt=record.receipt
 const candidate=node(base+'/candidate','Candidate independently verified','Three verified worker outputs · not an executable release', 'ok')
 const issues:DepIssue[]=constReceipt?.status==='diagnostics'?constReceipt.diagnostics.map((d,i)=>({id:base+'/compile:'+i,severity:'error',code:'TS'+d.code,message:d.path+':'+d.line+':'+d.column+' · TS'+d.code,fixLabel:'Review exact candidate'})):[]
 const compile=constReceipt?node(base+'/compile',constReceipt.status==='clean'?'Exact candidate compiled':'Exact compile blocked · '+constReceipt.total+' errors',constReceipt.status==='clean'?'Confined TypeScript check passed; no publication capability':'Compiler receipt · '+constReceipt.diagnostics.length+' visible diagnostics of '+constReceipt.total,constReceipt.status==='clean'?'ok':'error',[],issues):node(base+'/compile','Exact compile pending','Candidate verification does not establish compiler success.','warning')
 const receiptNode=node(base+'/receipt','Verified operation receipt',b.receiptDigest+' · Matrix revision '+b.matrixRevision+' · Source revision '+b.sourceRevision,'ok')
 const release=node(base+'/release','Not published','No source write, main push or live release authorized by this receipt.','warning')
 const rollups=node(base+'/rollup','Candidate receipt rollup',b.rollups.length+' independently reconstructable ancestor steps; not branch compilation','ok',b.rollups.map((r,i)=>node(base+'/rollup/'+i,r.id,'Candidate receipt only · '+r.digest,'ok')))
 const result=node(base,'Graph operation · '+record.candidate.creation.path.split('/').at(-1),constReceipt?.status==='diagnostics'?'Compiler blocked · unpublished':constReceipt?.status==='clean'?'Exact candidate compiled · unpublished':'Candidate verified · compile pending · unpublished',constReceipt?.status==='diagnostics'?'error':'warning',[candidate,compile,release,receiptNode,rollups],[],[b.leaf])
 result.matrixContract={purpose:'Observed owner-local candidate evidence only. The reusable source operation and its ancestor architecture are not universally marked verified.',inputs:['Matrix revision '+b.matrixRevision,'Source revision '+b.sourceRevision,'Source tree '+b.sourceTree,'Exact leaf '+b.leaf],outputs:['Candidate '+b.candidateDigest,'Operation receipt '+b.receiptDigest,...(constReceipt?['Compiler output '+constReceipt.outputDigest]:[])],checks:['Current owner, project, Matrix digest, source tree and atomic operation independently reverified.','Candidate-only ancestor receipt chain retained. No release authority or publication proof.']}
 return result
}
/** Project only the latest encrypted candidate's exact compiler evidence. The
 * compiler receipt is diagnostic evidence, never permission to edit or deploy. */
export async function projectSourceCandidateDiagnostics(record:import('./ownerDojoTranscript').StoredLeafCandidate,ctx:{owner:string;draft:MatrixDraft;graph:SourceModuleGraph}):Promise<DepNode|null>{
 const {candidate:c,receipt:r}=record
 const [{validLeafCandidate,validLeafCompileReceipt,leafCandidateIdentity},{sha256},{sourceFunctionById,sourceModulePath},{candidateImportReplacement},{CANDIDATE_REPAIR_TARGET}]=await Promise.all([import('./dojoSourceLeafPlan'),import('./releaseProtocol'),import('./sourceModuleGraph'),import('./candidateImportRepairContract'),import('./candidateRepairOperationDescriptor')])
 if(!ctx.owner||!validLeafCandidate(c)||!r||!validLeafCompileReceipt(r)||r.revision!==ctx.graph.revision||r.tree!==ctx.graph.tree||c.revision!==r.revision||c.tree!==r.tree||r.candidateDigest!==await sha256(leafCandidateIdentity(c))||c.schema==='ourstudio.source-leaf-candidate.v2'&&c.ownerScope!==await sha256(ctx.owner))return null
 const p=r.candidateRepair,b=record.assemblyBinding??record.binding,base='candidate-diagnostics:'+r.candidateDigest
 const exact=p?sourceFunctionById(ctx.graph,p.leafId):null,edit=p?candidateImportReplacement(c,p):null
 const linked=Boolean(p&&edit&&exact&&exact.path===p.path&&exact.blob===edit.edit.blob&&exact.start===edit.edit.start&&exact.end===edit.edit.end&&exact.sha256===edit.edit.beforeSha256&&await sha256(record.before[edit.edit.id]??'')===edit.edit.beforeSha256)
 let eligible=false,verifiedBinding=false
 if(b&&b.matrixRevision===ctx.draft.revision&&b.matrixDigest===await sha256(JSON.stringify(ctx.draft))){
  try{
   const exact=c.edits.every(e=>{const f=sourceFunctionById(ctx.graph,e.id);return !!f&&f.path===e.path&&f.blob===e.blob&&f.start===e.start&&f.end===e.end&&f.sha256===e.beforeSha256})
   verifiedBinding=exact&&Boolean(record.assemblyBinding?await import('./sourceAssemblyReceipt').then(m=>m.verifySourceAssemblyBinding(ctx.owner,record,record.assemblyBinding!)):record.binding&&await import('./sourceLeafGraphOperationReceipt').then(m=>m.verifySourceLeafGraphBinding(ctx.owner,record,record.binding!)))
   if(verifiedBinding&&linked&&!record.candidateRepairLink){const admission=await import('./graphExecutionAdmission');await import('./candidateRepairGraphAdmission').then(m=>m.assertCandidateRepairGraphAdmission(ctx.draft,r.candidateDigest,admission.admitGraphExecutionClosure));eligible=true}
  }catch{/* No current executable repair admission. */}
 }
 if(r.status==='clean'){
  if(!verifiedBinding||record.candidateRepairLink&&!await import('./candidateRepairLink').then(m=>m.verifyCandidateRepairLink(ctx.owner,record,record.candidateRepairLink)))return null
  const build=r.productionBuild,buildId=base+'/production-build',buildIssues:DepIssue[]=build?.status==='failed'?[{id:buildId+':issue',severity:'error',code:'PRODUCTION_BUILD_FAILED',message:'Exact confined production Vite build exited '+build.exitCode,fixLabel:'Review exact build'}]:[]
  const buildNode=node(buildId,build?.status==='verified'?'Exact production build passed':build?.status==='failed'?'Exact production build failed':'Exact production build not qualified',build?.status==='verified'?build.files+' artifact files · '+build.artifactDigest:build?.status==='failed'?'Vite output digest '+build.outputDigest:'No bound production build receipt; release remains blocked',build?.status==='verified'?'ok':build?.status==='failed'?'error':'warning',[],buildIssues)
  const observed=node(base,'Exact candidate compiler passed','Candidate-only TypeScript noEmit · not published',build?.status==='verified'?'ok':build?.status==='failed'?'error':'warning',[buildNode])
  observed.matrixContract={purpose:'Observed clean compiler receipt for this exact owner-local candidate only. No architecture or release qualification inferred.',inputs:['Candidate '+r.candidateDigest,'Source revision '+r.revision,'Source tree '+r.tree],outputs:['Compiler output '+r.outputDigest,...(record.candidateRepairLink?['Repair lineage '+record.candidateRepairLink.receiptDigest]:[])],checks:['Current graph-bound candidate and exact compiler receipt match.','Main and public release remain unchanged.']}
  return observed
 }
 const children=r.diagnostics.map((d,i)=>{
  const id=base+'/diagnostic/'+i,path=sourceModulePath(d.path)&&ctx.graph.files.some(f=>f.path===d.path)?'source-module:'+d.path:null,loc=d.path+':'+d.line+':'+d.column+' · TS'+d.code
  const leaf=node(id,'TS'+d.code+' · '+(d.path.split('/').at(-1)??d.path),loc,'error',[],[{id:id+':issue',severity:'error',code:'TS'+d.code,message:loc,fixLabel:'Review exact candidate'}],linked&&i===0&&p?[p.leafId,...(eligible?[CANDIDATE_REPAIR_TARGET]:[])]:path?[path]:[])
  leaf.matrixContract={purpose:eligible&&i===0?'Qualified candidate import proposal is available for independent repair admission; no repair executed.':'Exact compiler diagnostic; no eligible source repair inferred.',inputs:['Candidate '+r.candidateDigest,'Compiler output '+r.outputDigest,'Source revision '+r.revision,'Source tree '+r.tree,loc],outputs:[linked&&i===0&&p?'Reviewed source leaf '+p.leafId:path?'Reported module '+path:'No tracked module reference',eligible&&i===0?'Existing bounded repair '+CANDIDATE_REPAIR_TARGET:'Blocked: no independently qualified current candidate repair'],checks:['Exact archived candidate identity and compiler receipt match pinned revision and tree.','Candidate remains blocked. No repair or release receipt inferred.']}
  return leaf
 })
 if(r.total>children.length){const id=base+'/omitted';children.push(node(id,'Additional compiler diagnostics','Compiler supplied '+r.diagnostics.length+' of '+r.total+' exact diagnostics; remaining positions unavailable.','error',[],[{id:id+':issue',severity:'error',code:'DIAGNOSTICS_TRUNCATED',message:(r.total-r.diagnostics.length)+' additional compiler diagnostics were not supplied.',fixLabel:'Review exact compiler output'}]))}
 return node(base,'Exact candidate diagnostics',r.total+' compiler errors · unpublished · candidate '+r.candidateDigest.slice(0,12),'error',children)
}
export async function readGraphOperationProjection(ctx:{owner:string;draft:MatrixDraft;graph:SourceModuleGraph;current:()=>boolean;signal?:AbortSignal}):Promise<DepNode[]>{
 const check=()=>{if(!ctx.current()||ctx.signal?.aborted)throw Error('Owner or graph scope changed.')};check()
 const nodes:DepNode[]=[]
 try{
  const {openOwnerModuleCreationArchive}=await import('./ownerModuleCreationArchive');check();const archive=await openOwnerModuleCreationArchive(ctx.owner,()=>ctx.current()&&!ctx.signal?.aborted,true)
  try{const h=await archive.history();check()
   for(const entry of h.records){if(!entry.graphOperation||entry.revision!==ctx.graph.revision||entry.tree!==ctx.graph.tree||entry.graphOperation.matrixRevision!==ctx.draft.revision)continue
    try{const record=await archive.read(entry.digest);check();if(!record?.binding||record.binding.receiptDigest!==entry.graphOperation.receiptDigest)continue
     await assertGraphBoundCandidateCurrent(record,{owner:ctx.owner,draft:ctx.draft,graph:ctx.graph});check()
     if(record.receipt!==undefined&&!validNewModuleReceipt(record.receipt,record.candidate,record.candidateDigest))continue
     nodes.push(project(record))
    }catch{check()}
   }
  }finally{archive.close()}
 }catch{check()}
 try{const {openOwnerDojoTranscript}=await import('./ownerDojoTranscript');check();const archive=await openOwnerDojoTranscript(ctx.owner,()=>ctx.current()&&!ctx.signal?.aborted,true)
  try{const record=await archive.loadCandidate();check();if(record){const failure=await projectSourceCandidateDiagnostics(record,ctx);check();if(failure)nodes.push(failure)}}finally{archive.close()}
 }catch{check()}
 check();return nodes
}
// Read-only qualified observation. It never binds, runs, repairs or qualifies the inspected target.
import {matrixDraftRows,matrixScope,validateMatrixDraft} from './matrixGraphDraft'
import {canonicalMatrixContract} from './graphs/canonicalContracts'
import {resolveReusableGraphBinding,type ReusableGraphOperation} from './graphExecutionAdmission'
import {canonicalJson,sha256} from './releaseProtocol'
export const GRAPH_BINDING_DIAGNOSIS='ourstudio.graph-binding-diagnosis.v1' as const
type Descriptor={id:string;inputSchema:string;outputSchema:string;verifierId:string}
type FixedDescriptor=Descriptor&{leaf:string}
const versioned=(v:string)=>/^[-A-Za-z0-9_.]+\.v[1-9][0-9]*$/.test(v)
function descriptor(d:Descriptor){return {operationId:d.id,inputSchema:d.inputSchema,outputSchema:d.outputSchema,verifierId:d.verifierId}}
const validDescriptor=(d:Descriptor)=>[d.id,d.inputSchema,d.outputSchema,d.verifierId].every(versioned)
type PublicBinding=ReturnType<typeof descriptor>
type BindingStatus='compound-or-alias'|'contract-unavailable'|'missing-declaration'|'ambiguous-declaration'|'unregistered-operation'|'ambiguous-operation'|'bound-input-not-admitted'
export type GraphBindingDiagnosisInput={schema:typeof GRAPH_BINDING_DIAGNOSIS;leaf:string;target:string}
export type GraphBindingDiagnosis={schema:'ourstudio.graph-binding-diagnosis-result.v1';ownerScope:string;revision:number;graphDigest:string;diagnosisLeaf:string;target:string;status:BindingStatus;missingFields:string[];declaredOperationIds:string[];binding:PublicBinding|null;exactReferences:{id:string;binding:PublicBinding}[];targetExecuted:false;targetQualified:false;graphChanged:false;sourceChanged:false;publishAuthorized:false}
export function validGraphBindingDiagnosisInput(v:unknown):v is GraphBindingDiagnosisInput{
 return !!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')==='leaf,schema,target'&&(v as GraphBindingDiagnosisInput).schema===GRAPH_BINDING_DIAGNOSIS&&typeof (v as GraphBindingDiagnosisInput).leaf==='string'&&/^[A-Za-z0-9_:-]{1,128}$/.test((v as GraphBindingDiagnosisInput).leaf)&&typeof (v as GraphBindingDiagnosisInput).target==='string'&&/^[A-Za-z0-9_:-]{1,128}$/.test((v as GraphBindingDiagnosisInput).target)
}
type Context={ownerScope:string;diagnosisLeaf:string;fixed:readonly FixedDescriptor[];registry:readonly ReusableGraphOperation[]}
function exactFacts(draft:MatrixDraft,target:string,c:Context){
 if(!validateMatrixDraft(draft)||!/^[a-f0-9]{64}$/.test(c.ownerScope)||target===c.diagnosisLeaf||matrixScope(target,draft)!=='protected'||matrixScope(c.diagnosisLeaf,draft)!=='protected')throw Error('Choose a separate exact same-owner protected diagnosis target.')
 const rows=matrixDraftRows(draft),row=rows.find(r=>r[0]===target),observer=rows.find(r=>r[0]===c.diagnosisLeaf)
 if(!row||!observer||observer[3].length||observer[4]||resolveReusableGraphBinding(draft,c.diagnosisLeaf,c.registry).operation.id!==GRAPH_BINDING_DIAGNOSIS)throw Error('Exact atomic diagnosis leaf unavailable.')
 const records=new Map([...draft.records,...draft.overrides].map(r=>[r.id,r])),contract=records.get(target)??canonicalMatrixContract(target)
 const missingFields=['purpose','inputs','outputs','checks'].filter(k=>!contract||(k==='purpose'?!contract.purpose.trim():!(contract[k as 'inputs'|'outputs'|'checks'].length)))
 const declarations=(id:string)=>draft.records.find(r=>r.id===id)?.checks.filter(s=>s.startsWith('operation:')).map(s=>s.slice(10))??[]
 function known(id:string){
  const ref=rows.find(r=>r[0]===id);if(!ref||ref[3].length||ref[4]||matrixScope(id,draft)!=='protected')return null
  const fixed=c.fixed.filter(o=>o.leaf===id)
  if(fixed.length===1&&c.fixed.filter(o=>o.id===fixed[0].id).length===1&&validDescriptor(fixed[0]))return descriptor(fixed[0])
  if(fixed.length)return null
  try{const op=resolveReusableGraphBinding(draft,id,c.registry).operation;return descriptor(op)}catch{return null}
 }
 return {row,missingFields,declaredOperationIds:declarations(target),known,exactReferences:row[5].flatMap(id=>{const binding=known(id);return binding?[{id,binding}]:[]})}
}
export async function diagnoseGraphBinding(draft:MatrixDraft,input:GraphBindingDiagnosisInput,c:Context):Promise<GraphBindingDiagnosis>{
 if(!validGraphBindingDiagnosisInput(input)||input.leaf!==c.diagnosisLeaf)throw Error('Exact diagnosis input required.')
 const {row,missingFields,declaredOperationIds,known,exactReferences}=exactFacts(draft,input.target,c),binding=known(input.target),fixed=c.fixed.filter(o=>o.leaf===input.target)
 let status:BindingStatus
 if(row[3].length||row[4])status='compound-or-alias'
 else if(binding)status='bound-input-not-admitted'
 else if(fixed.length>1||fixed.length===1&&c.fixed.filter(o=>o.id===fixed[0].id).length!==1)status='ambiguous-operation'
 else if(fixed.length===1)status='contract-unavailable'
 else if(declaredOperationIds.length>1)status='ambiguous-declaration'
 else if(!declaredOperationIds.length)status='missing-declaration'
 else{const matches=c.registry.filter(o=>o.id===declaredOperationIds[0]);status=matches.length>1?'ambiguous-operation':matches.length===0?'unregistered-operation':'contract-unavailable'}
 return {schema:'ourstudio.graph-binding-diagnosis-result.v1',ownerScope:c.ownerScope,revision:draft.revision,graphDigest:await sha256(JSON.stringify(draft)),diagnosisLeaf:c.diagnosisLeaf,target:input.target,status,missingFields,declaredOperationIds,binding,exactReferences,targetExecuted:false,targetQualified:false,graphChanged:false,sourceChanged:false,publishAuthorized:false}
}
/** Independent fresh graph lookup and exact status recomputation. Existing resolver
 * independently admits positive known declarations; missing records never turn green. */
export async function verifyGraphBindingDiagnosis(draft:MatrixDraft,input:GraphBindingDiagnosisInput,c:Context,result:unknown){
 try{
  const actual=await diagnoseGraphBinding(draft,input,c)
  if(canonicalJson(result)!==canonicalJson(actual))return false
  if(actual.binding&&actual.status!=='bound-input-not-admitted')return false
  if(actual.status==='bound-input-not-admitted'&&!actual.binding)return false
  if(actual.binding&&!c.fixed.some(o=>o.leaf===input.target)){
   const exact=resolveReusableGraphBinding(draft,input.target,c.registry).operation
   if(canonicalJson(descriptor(exact))!==canonicalJson(actual.binding))return false
  }
  return true
 }catch{return false}
}
/** Register only through the trusted compiled owner-local operation registry.
 * An actual authored diagnostic card must explicitly declare this operation.
 * The target is a separate original leaf, not a newly invented binding. */
export function graphBindingDiagnosisOperation(args:{ownerScope:string;fixed:readonly FixedDescriptor[];registry:()=>readonly ReusableGraphOperation[];readDraft:()=>Promise<MatrixDraft>;current:()=>boolean}):ReusableGraphOperation{
 const check=(s:AbortSignal)=>{if(s.aborted||!args.current())throw Error('Owner diagnosis scope changed.')}
 const context=(leaf:string):Context=>({ownerScope:args.ownerScope,diagnosisLeaf:leaf,fixed:args.fixed,registry:args.registry()})
 return {id:GRAPH_BINDING_DIAGNOSIS,inputSchema:GRAPH_BINDING_DIAGNOSIS,outputSchema:'ourstudio.graph-binding-diagnosis-result.v1',verifierId:'ourstudio.graph-binding-diagnosis-verifier.v1',validateInput:validGraphBindingDiagnosisInput,
  execute:async(v,s)=>{check(s);if(!validGraphBindingDiagnosisInput(v))throw Error('Exact diagnosis input required.');const d=await args.readDraft();check(s);return diagnoseGraphBinding(d,v,context(v.leaf))},
  verify:async(v,out,s)=>{check(s);if(!validGraphBindingDiagnosisInput(v))return false;const fresh=await args.readDraft();check(s);return verifyGraphBindingDiagnosis(fresh,v,context(v.leaf),out)}
 }
}

export async function observeUnboundGraphLeaf(draft:MatrixDraft,target:string,run:(id:string,input:unknown,mode:'run'|'check')=>Promise<{receipt:{receiptDigest:string;graphDigest:string;revision:number;operationId:string};output:unknown;input?:unknown}|null>,pin:()=>Promise<void>,report:(s:string)=>void,sourceReview?:{graph:SourceModuleGraph|null;readSourceMain:()=>Promise<string>;current:()=>boolean;onReview?:(review:import('./graphExecutionAdmission').BindingRegistrationReview)=>void}){
 const observers=draft.records.filter(r=>r.id!==target&&r.requires.length===0&&r.checks.includes('operation:'+GRAPH_BINDING_DIAGNOSIS))
 if(observers.length!==1){report('A separate qualified binding diagnosis leaf is required.');return}
 const leaf=observers[0].id,input={schema:GRAPH_BINDING_DIAGNOSIS,leaf,target}
 const digest=await sha256(JSON.stringify(draft)),match=(r:Awaited<ReturnType<typeof run>>)=>!!r&&r.receipt.graphDigest===digest&&r.receipt.revision===draft.revision&&r.receipt.operationId===GRAPH_BINDING_DIAGNOSIS&&/^[a-f0-9]{64}$/.test(r.receipt.receiptDigest)&&JSON.stringify(r.input)===JSON.stringify(input)
 await pin();let saved=await run(leaf,null,'check')
 if(!match(saved)){report('Dojo assigned exact binding diagnosis '+target+'.');const executed=await run(leaf,input,'run');await pin();if(!executed||executed.receipt.graphDigest!==digest||executed.receipt.revision!==draft.revision||executed.receipt.operationId!==GRAPH_BINDING_DIAGNOSIS||! /^[a-f0-9]{64}$/.test(executed.receipt.receiptDigest))throw Error('Exact diagnosis execution receipt missing.');saved=await run(leaf,{receiptDigest:executed.receipt.receiptDigest},'check')}
 if(!match(saved)||!saved)throw Error('Exact diagnosis receipt missing.')
 const result=saved.output as GraphBindingDiagnosis
 if(result.target!==target||result.diagnosisLeaf!==leaf||result.targetExecuted!==false||result.targetQualified!==false)throw Error('Diagnosis target differs.')
 await pin();report('Verified binding diagnosis '+target+' · '+result.status+' · '+saved.receipt.receiptDigest+'. Original error remains blocked.')
 if(sourceReview){
  if(!sourceReview.graph){report('Audit source code for an exact source-pinned binding review. Original leaf remains blocked.');return}
  const registration=await import('./graphExecutionAdmission'),readDraft=async()=>{await pin();return draft},readVerifiedDiagnosis=()=>run(leaf,{receiptDigest:saved!.receipt.receiptDigest},'check')
  const review=await registration.reviewMissingGraphBinding({ownerScope:result.ownerScope,target,diagnosisLeaf:leaf,diagnosisReceiptDigest:saved.receipt.receiptDigest,graph:sourceReview.graph,readDraft,readSourceMain:sourceReview.readSourceMain,readVerifiedDiagnosis,current:sourceReview.current})
  await pin();sourceReview.onReview?.(review)
  report('Exact source-pinned binding review '+review.reviewDigest+' · '+review.status+'. No execution or declaration.')
  report('Typed contract: '+(review.contract.inputSchema??'input schema missing')+' → '+(review.contract.outputSchema??'output schema missing')+' · verifier '+(review.contract.verifierId??'missing')+' · effect '+(review.contract.effectScope??'missing')+' · '+review.contract.requires.length+' prerequisites.')
  if(!review.declaration)report('Exact registration source anchor: '+review.anchors[0].id+' · source '+review.sourceRevision+'. Independent verification and owner review remain required.')
  if(review.declaration)report('One compatible existing observation: '+review.declaration.bindings[0].operationId+'. Declaration awaits explicit reviewed confirmation and independent graph CAS; no new capability inferred.')
  else if(review.requirements.length)report('Missing contract: '+review.requirements.join('; ')+'. Original target remains blocked.')
  return
 }
 const {GRAPH_OPERATION_CATALOG}=await import('./graphOperationCatalog');await pin()
 const recipes=result.exactReferences.flatMap(ref=>GRAPH_OPERATION_CATALOG.filter(op=>op.leaf===ref.id&&op.id===ref.binding.operationId&&op.inputSchema===ref.binding.inputSchema&&op.outputSchema===ref.binding.outputSchema&&op.verifierId===ref.binding.verifierId&&op.state==='candidate-only'))
 if(recipes.length===1){const recipe=recipes[0];report('One referenced source recipe is registered: '+recipe.label+'. It is not a binding for this blocked leaf. Required input: '+recipe.input+'. Supply the exact typed input before using Run graph operation for '+recipe.leaf+'. No automatic source change.')}
 else report(recipes.length?'Multiple referenced source recipes; choose one exact typed operation before dispatch.':'No qualified candidate recipe is directly referenced by this leaf. A new verified operation contract is required.')
}
