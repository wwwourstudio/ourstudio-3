import {getActivePage,type Site} from './builderData'
import type {DependencyCompileResult} from './dependencyMap'
import {isResearchRequest,parseResearchIntent,type ResearchIntent} from './neoResearch'
export type QuestionKind={kind:'site';question:string;repair?:'page'|'this'}|{kind:'greeting'}|{kind:'public';intent:ResearchIntent}|{kind:'blocked';reason:string}|{kind:'none'}
const question=/^(?:please\s+)?(?:what(?:\s+(?:is|are|was|were|does|do|can|should|will|did|pages?|sections?|problems?|issues?|needs)|['’]s)|how\s+(?:is|are|does|do|can|should|will|did|much|many|long)|why\s+(?:is|are|does|do|can|should|will|did)|who\s+(?:is|are|was|were)|when\s+(?:is|was|were|did)|where\s+(?:is|are|does|did)|tell\s+me\s+about|explain)\b/i
const scopeWords=/\b(?:my|mine|our|ours|your|this|these|here|current|selected|draft|workspace|account|project|preview|dashboard|github login|password|customer|patient|private)\b/i
const capabilityWords=/^(?:what|how|why)\s+(?:(?:is|are|does|do|can)\s+)?(?:you|dojo|neo|axiom)\b/i
const imperative=/\b(?:can|could|would|will)\s+you\s+(?:add|create|build|make|change|edit|fix|delete|remove|rename|move|set|update|publish|design|generate|repair|replace)\b/i
export function classifyEvidenceQuestion(prompt:string,site:Pick<Site,'title'|'pages'>,selected=false):QuestionKind{
 const raw=prompt.trim()
 if(/^(?:hi|hello|hey|good (?:morning|afternoon|evening))(?:[!,. ]+dojo)?[!?.]*$/i.test(raw))return {kind:'greeting'}
 const repair=/^(?:please\s+)?(?:fix|repair)\s+(?:(?:the|my|this)\s+)?(.+?)[.!]?$/i.exec(raw)
 if(repair&&(/^(?:this|it)$/i.test(repair[1])||/\bpage$/i.test(repair[1])))return {kind:'site',question:raw,repair:/\bpage$/i.test(repair[1])?'page':'this'}
 if(!question.test(raw)&&!isResearchRequest(raw)||imperative.test(raw))return {kind:'none'}
 if(raw.length>300)return {kind:'blocked',reason:'Dojo evidence question too long; enter a short public topic or ask about the current site.'}
 const low=raw.toLowerCase(),siteTitle=site.title.trim().toLowerCase()
 if(selected||(siteTitle.length>=3&&low.includes(siteTitle)))return {kind:'site',question:raw}
 if(/(?:\b(?:api[ -]?key|password|secret|private key|customer records?|patient records?|credit card|social security)\b|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|\b\d{3}[- ]\d{2}[- ]\d{4}\b)/i.test(raw))return {kind:'blocked',reason:'Dependency neo.public-source.scope unavailable: enter a public topic without personal or confidential information.'}
 // Never send current-site context (including exact site name) to an external source.
 if(selected||scopeWords.test(raw)||capabilityWords.test(raw)||(siteTitle.length>=3&&low.includes(siteTitle))||(site.pages??[]).some(p=>p.name.length>4&&low.includes(p.name.toLowerCase())))return {kind:'site',question:raw}
 const explicit=isResearchRequest(raw)
 const topic=explicit?raw:'Research '+raw.replace(question,'').trim().replace(/[?!.]+$/,'').trim()
 const intent=parseResearchIntent(topic)
 return intent?{kind:'public',intent:explicit?intent:{...intent,providers:['wikipedia','crossref','github']}}:{kind:'blocked',reason:'Dependency neo.public-source.scope unavailable: enter a public topic without personal or confidential information.'}
}
export type SiteEvidenceNode={id:string;label:string;kind:string;pageId?:string;elementId?:string;status:string;issues:{code:string;severity:string;message:string}[]}
export type SiteEvidenceSnapshot={title:string;totalNodes:number;errorCount:number;warningCount:number;compiled:boolean;nodes:SiteEvidenceNode[]}
export function snapshotSiteEvidence(title:string,graph:DependencyCompileResult):SiteEvidenceSnapshot{
 const nodes=Object.values(graph.nodeMap).filter(n=>!n.accountRoute).slice(0,1200).map(n=>({id:n.id,label:n.label,kind:n.kind,pageId:n.pageId,elementId:n.elementId,status:n.ownStatus,issues:n.issues.slice(0,8).map(i=>({code:i.code,severity:i.severity,message:i.message}))}))
 return {title,totalNodes:graph.totalNodes,errorCount:graph.errorCount,warningCount:graph.warningCount,compiled:graph.compiled,nodes}
}
export type SiteEvidenceResult={schema:'dojo.neo.site-evidence.v1';summary:string;nodes:SiteEvidenceNode[];missingLeaf:string|null;siteChanged:false}
const ignored=new Set('what is are how why which this that do does it on the of for in a an current my our site website should can we have has any please tell me about show'.split(' '))
export function lookupSiteEvidence(questionText:string,snapshot:SiteEvidenceSnapshot,selection:readonly string[]=[]):SiteEvidenceResult{
 const words=questionText.toLowerCase().match(/[a-z0-9]+/g)?.filter(x=>x.length>2&&!ignored.has(x))??[]
 const errors=/\b(?:broken|fails?|failing|errors?|issues?|missing|warnings?|offline|not working|wrong|verify|dependencies|dependency|graph)\b/i.test(questionText)
 const overview=/\b(?:overview|pages?|sections?|what is on|what.*site|how.*site)\b/i.test(questionText)&&!errors
 const ranked=snapshot.nodes.map(n=>({n,score:((selection.includes(n.id)||selection.includes(n.elementId??''))?50:0)+(errors&&n.issues.length?20:0)+(overview&&['page','section'].includes(n.kind)?5:0)+words.reduce((s,w)=>s+Number((n.id+' '+n.label+' '+n.issues.map(i=>i.code).join(' ')).toLowerCase().includes(w)),0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,8).map(x=>x.n)
 const missingLeaf=!ranked.length?'neo.site-graph.lookup':null
 const summary='The current draft has '+snapshot.totalNodes+' graph nodes, '+snapshot.errorCount+' errors and '+snapshot.warningCount+' warnings. '+(snapshot.compiled?'The dependency compiler passes.':'The dependency compiler reports unresolved work.')+(missingLeaf?' No matching dependency was found for this exact question.':' These are the matching current dependencies.')
 return {schema:'dojo.neo.site-evidence.v1',summary,nodes:ranked,missingLeaf,siteChanged:false}
}
export function verifySiteEvidence(question:string,snapshot:SiteEvidenceSnapshot,selection:readonly string[],result:unknown):result is SiteEvidenceResult{
 return JSON.stringify(result)===JSON.stringify(lookupSiteEvidence(question,snapshot,selection))
}

/** Resolve page/selected repair target using only actual graph topology. No guess
 * between multiple matches or change to unrelated pages. */
export function resolveEvidenceRepair(question:string,mode:'page'|'this',site:Site,graph:DependencyCompileResult,selection:string[]){
 const pages=site.pages??[getActivePage(site)]
 if(mode==='this'&&selection.length){
  return {pageName:null,nodeIds:Object.values(graph.nodeMap).filter(n=>!n.accountRoute&&n.issues.length&&(selection.includes(n.id)||selection.includes(n.elementId??''))).map(n=>n.id),ambiguous:false}
 }
 const raw=question.replace(/^(?:please\s+)?(?:fix|repair)\s+(?:(?:the|my)\s+)?/i,'').replace(/\s+page[.!]?$/i,'').trim().toLowerCase()
 const matches=mode==='this'||raw==='this'||raw==='current'?pages.filter(p=>p.id===getActivePage(site).id):pages.filter(p=>p.name.toLowerCase()===raw||p.slug.toLowerCase()===raw||p.id.toLowerCase()===raw)
 if(matches.length!==1)return {pageName:null,nodeIds:[],ambiguous:true}
 const page=matches[0]
 const isInside=(id:string)=>{const seen=new Set<string>();let key:string|null=id;while(key&&!seen.has(key)){seen.add(key);const n=graph.nodeMap[key];if(n?.pageId===page.id||n?.id===page.id)return true;key=graph.parentMap[key]??null}return false}
 return {pageName:page.name,nodeIds:Object.values(graph.nodeMap).filter(n=>!n.accountRoute&&n.issues.length&&isInside(n.id)).map(n=>n.id),ambiguous:false}
}

export function compoundRepairIntent(text:string){
 const raw=text.trim()
 if(!/^(?:please\s+)?(?:fix|repair)\s+(?:all|those|these|the)\s+(?:errors?|issues?|leaves)\b/i.test(raw))return null
 const brand=/\buse\s+([^.!?\n]{1,100}?)\s+as\s+(?:the\s+)?brand name\b/i.exec(raw)?.[1]?.trim().replace(/^[“"]|[”"]$/g,'')
 const needs:{leaf:string;goal:string}[]=[]
 if(/\b(?:logo|logo mark)\b/i.test(raw))needs.push({leaf:'axiom.text_to_vector_logo',goal:'distinctive new logo'})
 if(/\bgallery\b/i.test(raw))needs.push({leaf:'axiom.text_to_image',goal:'new gallery imagery'})
 if(/\babout\b/i.test(raw))needs.push({leaf:'axiom.website_copy',goal:'new About copy'})
 if(/\b(?:headline|subtitle)\b/i.test(raw))needs.push({leaf:'axiom.website_copy',goal:'original headline and subtitle'})
 return {brand:brand??null,needs}
}

/** Preserve all quoted edit values; only remove a leading conversational address. */
export function normalizeDojoAddress(text:string){return text.trim().replace(/^(?:(?:hey|hi|hello)\s+)?dojo\s*[,!:]\s*/i,'').trim()}
export function isNextPillQuestion(text:string){return /^(?:(?:what|how|why).{0,80}\bprompt pills?\b|what do you think (?:i|we) should do next|what should (?:i|we) do next|what about the suggestions)/i.test(text.trim())}

/** Classifies only a verified current graph admission blocker. This operation
 * observes evidence; it neither asks the owner nor grants permission. */
export function createClarificationBlockerClassification(context:{
 ownerScope:string;draft:import('./matrixGraphDraft').MatrixDraft;graphDigest:string;current:()=>boolean
 readCurrent:()=>Promise<import('./matrixGraphDraft').MatrixDraft>
 readVerifiedPrior:(leaf:string,receiptDigest:string,signal:AbortSignal)=>Promise<{receipt:import('./graphExecutionAdmission').ReusableGraphReceipt;input:unknown;output:unknown}|null>
}):import('./graphExecutionAdmission').ReusableGraphOperation{
 const id='ourstudio.graph-blocker-classification.v1',verifierId='ourstudio.graph-blocker-classification-verifier.v1',outputSchema='ourstudio.graph-blocker-classification-result.v1'
 const priorOperation='ourstudio.graph-blocked-leaf-observation.v1',priorVerifier='ourstudio.graph-blocked-leaf-observation-verifier.v1'
 const hash=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
 const key=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9_:-]{1,128}$/.test(x)
 type Input={schema:typeof id;leaf:string;observationLeaf:string;observationReceipt:string}
 const validateInput=(x:unknown):x is Input=>{
  if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join(',')!=='leaf,observationLeaf,observationReceipt,schema')return false
  const v=x as Input,record=context.draft.records.find(r=>r.id===v.leaf),prior=context.draft.records.find(r=>r.id===v.observationLeaf)
  return v.schema===id&&key(v.leaf)&&key(v.observationLeaf)&&hash(v.observationReceipt)&&record?.label==='Continuous clarification v1 - Classify missing evidence'&&record.checks.includes('operation:'+id)&&record.requires.length===1&&record.requires[0]===v.observationLeaf&&prior?.label==='Continuous clarification v1 - Resolve exact blocked leaf'&&prior.checks.includes('operation:'+priorOperation)
 }
 async function observe(value:unknown,signal:AbortSignal){
  const check=()=>{if(!context.current()||signal.aborted)throw Error('Clarification scope changed.')}
  check();if(!validateInput(value)||!hash(context.ownerScope)||!hash(context.graphDigest))throw Error('Exact prior blocker receipt required.')
  const [g,a,p]=await Promise.all([import('./matrixGraphDraft'),import('./graphExecutionAdmission'),import('./releaseProtocol')]),h=(x:unknown)=>p.sha256(JSON.stringify(x))
  const fresh=async()=>{check();const d=await context.readCurrent();check();if(d.revision!==context.draft.revision||await h(d)!==context.graphDigest||!g.validateMatrixDraft(d))throw Error('Clarification graph changed.');check();return d}
  const d=await fresh()
  if(g.matrixScope(value.leaf,d)!=='protected'||g.matrixScope(value.observationLeaf,d)!=='protected')throw Error('Protected clarification scope required.')
  const saved=await context.readVerifiedPrior(value.observationLeaf,value.observationReceipt,signal);check()
  if(!saved)throw Error('Verified prerequisite unavailable.')
  const {receipt,input,output}=saved,{receiptDigest,...body}=receipt
  if(receipt.schema!=='ourstudio.reusable-graph-execution.v1'||receiptDigest!==value.observationReceipt||receiptDigest!==await h(body)||receipt.inputDigest!==await h(input)||receipt.outputDigest!==await h(output)||receipt.ownerScope!==context.ownerScope||receipt.revision!==d.revision||receipt.graphDigest!==context.graphDigest||receipt.leaf!==value.observationLeaf||receipt.operationId!==priorOperation||receipt.verifierId!==priorVerifier||receipt.prerequisites.length!==0)throw Error('Prerequisite receipt identity mismatch.')
  if(!output||typeof output!=='object'||!input||typeof input!=='object')throw Error('Blocked observation missing.')
  const prior=output as {schema?:unknown;leaf?:unknown;root?:unknown;target?:unknown;revision?:unknown;graphDigest?:unknown;ownerScope?:unknown;issue?:import('./graphExecutionAdmission').GraphExecutionIssue;targetQualified?:unknown;graphChanged?:unknown;sourceChanged?:unknown;publishAuthorized?:unknown}
  const original=input as {schema?:unknown;leaf?:unknown;root?:unknown;target?:unknown;revision?:unknown;graphDigest?:unknown;reason?:unknown}
  if(prior.schema!=='ourstudio.graph-blocked-leaf-observation-result.v1'||prior.ownerScope!==context.ownerScope||prior.graphDigest!==context.graphDigest||prior.revision!==d.revision||prior.leaf!==value.observationLeaf||!key(prior.root)||!key(prior.target)||prior.targetQualified!==false||prior.graphChanged!==false||prior.sourceChanged!==false||prior.publishAuthorized!==false||original.schema!==priorOperation||original.leaf!==prior.leaf||original.root!==prior.root||original.target!==prior.target||original.revision!==prior.revision||original.graphDigest!==prior.graphDigest||original.reason!==prior.issue?.reason)throw Error('Prior blocker evidence is not exact.')
  const admission=a.admitGraphExecutionClosure(d,prior.root,new Map()),issue=admission.issues.find(i=>i.id===prior.target&&i.reason===prior.issue?.reason)
  if(!issue||!admission.requiredIds.includes(prior.target)||JSON.stringify(issue)!==JSON.stringify(prior.issue))throw Error('Current actual blocker could not be independently observed.')
  const kinds:Partial<Record<import('./graphExecutionAdmission').GraphExecutionIssue['reason'],string>>={'unbound-leaf':'binding-unavailable-in-selected-gate','contract-unavailable':'contract-unavailable','ambiguous-binding':'binding-ambiguity','invalid-input':'typed-input-unresolved'}
  const kind=kinds[issue.reason];if(!kind)throw Error('Unsupported blocker classification.')
  await fresh()
  return {schema:outputSchema,ownerScope:context.ownerScope,revision:d.revision,graphDigest:context.graphDigest,leaf:value.leaf,observationLeaf:value.observationLeaf,observationReceipt:value.observationReceipt,target:prior.target,issue,kind,observationKind:'static-admission-without-supplied-input',ownerQuestionRequired:false,targetQualified:false,graphChanged:false,sourceChanged:false,publishAuthorized:false}
 }
 return {id,inputSchema:id,outputSchema,verifierId,validateInput,execute:observe,verify:async(value,output,signal)=>{try{return JSON.stringify(await observe(value,signal))===JSON.stringify(output)}catch{return false}}}
}
