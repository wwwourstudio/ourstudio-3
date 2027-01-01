import type {BlueprintRequest} from './graphBlueprintRegistry'
/** Axiom-only deterministic scoped retrieval and proposal, not learned reasoning. */
import {applyMatrixCommand,matrixDraftRows,validateMatrixDraft,type MatrixDraft,type MatrixGraphCommand} from './matrixGraphDraft'
import {canonicalMatrixContract} from './graphs/autonomous-planner-v1'
import {sha256} from './releaseProtocol'
import {generalNewSiteScope} from './generalDojoIntent'
import {GENERAL_CAPABILITIES,compileGeneralDojo} from './generalDojoGraph'
import {CAPABILITY_RECIPES} from './capabilityRegistry'
export type NaturalGraphIntent={goal:string;parent:string;reuse?:string;inputs:string[];outputs:string[];checks:string[]}
export type NaturalGraphRequest={kind:'natural-plan';intent:NaturalGraphIntent}|{kind:'natural-approve';digest:string}|{kind:'natural-cancel';digest:string}|{kind:'natural-help'}|{kind:'natural-site-suggestion';feature:string;site:string}
export type MatrixGraphRequest=MatrixGraphCommand|NaturalGraphRequest|BlueprintRequest
export type NaturalGraphReviewCard={digest:string;revision:number;goal:string;parent:{id:string;path:string};reuse:{id:string;path:string}|null;inputs:string[];outputs:string[];checks:string[];refineText:string;blueprint?:{id:string;version:number;records:number;depth:number;digest:string;branches:string[]}}
export type NaturalGraphReview={owner:string;revision:number;draftDigest:string;digest:string;command:Extract<MatrixGraphCommand,{kind:'create'|'create-many'}>;message:string;card:NaturalGraphReviewCard}
export type MatrixGraphResponse={id:string;created:number;revision:number;workerId:string;receiptDigest:string;rootIds?:string[]}|{message:string;review?:NaturalGraphReviewCard}
const clean=(s:string)=>s.trim().replace(/^["“]|["”]$/g,'').trim()
const fold=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/\s*(?:\/|→|>)\s*/g,' / ').replace(/\s+/g,' ').trim()
const words=(s:string)=>new Set(fold(s).match(/[\p{L}\p{N}]+/gu)?.filter(w=>w.length>2&&!['the','and','for','with','graph','workflow','build','create','plan'].includes(w))??[])
const safe=(s:string,max:number)=>s.length>0&&s.length<=max&&!/[\x00-\x1f\x7f]/.test(s)
export function parseNaturalGraphRequest(text:string):NaturalGraphRequest|null{
 const s=text.trim().replace(/^(?:hey )?dojo[,!: ]+/i,'')
 const cancellation=s.match(/^cancel graph plan\s+([a-f0-9]{64})$/i)
 if(cancellation)return {kind:'natural-cancel',digest:cancellation[1].toLowerCase()}
 if(/^cancel graph plan\b/i.test(s))return {kind:'natural-help'}
 const approval=s.match(/^approve graph plan\s+([a-f0-9]{64})$/i)
 if(approval)return {kind:'natural-approve',digest:approval[1].toLowerCase()}
 if(/^approve graph plan\b/i.test(s))return {kind:'natural-help'}
 // Narrow opt-in language: graph/workflow planning, explicit placement. Never
 // intercept ordinary build requests, exact JSON, or existing graph commands.
 const lead=/^(?:please\s+)?(?:plan|design|propose|build|create)\s+(?:a\s+|an\s+|new\s+|a new\s+)?(?:dependency\s+)?(?:graph|workflow)\s+(?:for|called|named)\s+/i.exec(s)
 if(!lead){
  // Ordinary feature request, no special command prefix. This is a suggestion
  // only because a customer project is not selected in Super Admin.
  const addition=/^(?:please\s+)?(?:(?:i want to|i would like to|i need to|can you|could you)\s+)?(?:add|include|install|enable|connect)\s+(.+?)\s+(?:to|in|on)\s+(?:my|the|our)\s+(.+?\b(?:website|web site|site|web app|app|application|portal|dashboard))\s*[.!?]?$/i.exec(s)
  if(!addition)return null
  const feature=clean(addition[1]),site=clean(addition[2])
  return safe(feature,160)&&safe(site,160)?{kind:'natural-site-suggestion',feature,site}:{kind:'natural-help'}
 }
 const body=s.slice(lead[0].length),chunks=body.split(';')
 const main=chunks.shift()??'',place=/\s+(?:under|inside|beneath)\s+/i.exec(main)
 if(!place)return {kind:'natural-help'}
 const goal=clean(main.slice(0,place.index)),tail=main.slice(place.index+place[0].length),withRef=/\s+(?:using|reusing)\s+/i.exec(tail)
 const parent=clean(withRef?tail.slice(0,withRef.index):tail),reuse=withRef?clean(tail.slice(withRef.index+withRef[0].length)):undefined
 if(!safe(goal,160)||!safe(parent,400)||reuse!==undefined&&!safe(reuse,400))return {kind:'natural-help'}
 const lists={inputs:[] as string[],outputs:[] as string[],checks:[] as string[]}
 for(const clause of chunks){const m=/^\s*(input|output|check)s?\s*[: ]\s*(.+)$/i.exec(clause);if(!m)return {kind:'natural-help'}
  const key=(m[1].toLowerCase()+'s') as keyof typeof lists,value=clean(m[2])
  if(!safe(value,160)||lists[key].includes(value)||lists[key].length>=8)return {kind:'natural-help'};lists[key].push(value)}
 return {kind:'natural-plan',intent:{goal,parent,...(reuse?{reuse}:{}),...lists}}
}
type Indexed={id:string;label:string;path:string;scope:string|null;parent:string|null;reference:string|null;contract:string}
function indexGraph(draft:MatrixDraft){
 const rows=matrixDraftRows(draft),by=new Map(rows.map(r=>[r[0],r])),local=new Map([...draft.records,...draft.overrides].map(r=>[r.id,r])),items:Indexed[]=[]
 function walk(id:string,parent:string|null,path:string,scope:string|null){
  const r=by.get(id)!;const current=id==='design-1'?'protected':id==='design-v2-10266'?'site-scoped':scope
  const full=path?path+' / '+r[1]:r[1],c=local.get(id)??canonicalMatrixContract(id)
  items.push({id,label:r[1],path:full,scope:current,parent,reference:r[4],contract:c?[c.purpose,...c.inputs,...c.outputs,...c.checks].join(' '):''})
  for(const child of r[3])walk(child,id,full,current)
 }
 walk('site-root',null,'',null);return items
}
function matches(items:Indexed[],query:string,scope?:string){
 const pool=scope?items.filter(i=>i.scope===scope):items
 const exact=pool.filter(i=>i.id===query);if(exact.length)return exact
 return pool.filter(i=>fold(i.label)===fold(query)||fold(i.path)===fold(query))
}
function suggestions(items:Indexed[],query:string,scope?:string){
 const q=words(query);if(!q.size)return []
 const scored=items.filter(i=>i.scope&&(scope===undefined||i.scope===scope)).map(i=>{
  const label=words(i.label),contract=words(i.contract);let score=0
  for(const token of q)score+=(label.has(token)?5:0)+(contract.has(token)?1:0)
  return {i,score}
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.i.id.localeCompare(b.i.id))
 return scored.slice(0,5).map(x=>x.i)
}
const choices=(rows:Indexed[])=>rows.length?' Candidates: '+rows.map(r=>r.path+' ['+r.id+']').join('; ')+'.':' No closely matching authorized graph found.'
/** Use existing typed site capability requirements and actual graph references.
 * No site access is assumed; no module activation or central Mutation. */
export function suggestNaturalSiteFeature(draft:MatrixDraft,feature:string,site:string){
 if(!validateMatrixDraft(draft)||!safe(feature,160)||!safe(site,160))throw Error('Owner graph or requested feature is unavailable.')
 const scope=generalNewSiteScope('I want a website with '+feature)
 const ids=scope?.requested??[],selected=GENERAL_CAPABILITIES.filter(c=>ids.includes(c.id))
 if(!scope||!selected.length||scope.excluded?.length||scope.uncertain?.length)return 'I need to clarify the exact capability for '+site+'. Tell me what it should do, what it receives and the expected result. No site or graph changed.'
 const graph=compileGeneralDojo(scope),items=indexGraph(draft)
 const candidates=selected.map(c=>{
  const ref=matches(items,c.label,'protected').map(r=>r.label+' ['+r.id+']')
  const recipe=CAPABILITY_RECIPES.find(r=>r.id===c.id&&r.scope==='generated-preview')
  return c.label+': '+[c.pages.length?'pages '+c.pages.join(', '):'',c.records.length?'records '+c.records.join(', '):'',c.endpoints.length?'required connections '+c.endpoints.join(', '):'',c.controls.length?'dashboard controls '+c.controls.join(', '):''].filter(Boolean).join('; ')+(ref.length?'. Shared planned reference: '+ref.join(', '):'')+(recipe?'. Existing local preview recipe '+recipe.id+'@'+recipe.version+' is not a production service.' : '')
 })
 return 'I found a useful starting plan for '+site+'. '+candidates.join('. ')+'. Required capabilities: '+graph.capabilities.join(', ')+'. Open the exact site Admin so its Dojo can review the site-specific dependencies and connections; this Super Admin does not assume access to that project. No graph or site changed.'
}
export async function proposeNaturalGraph(owner:string,draft:MatrixDraft,intent:NaturalGraphIntent):Promise<{message:string;review?:NaturalGraphReview}>{
 if(!owner||!validateMatrixDraft(draft)||!intent||typeof intent.goal!=='string'||!safe(intent.goal,160)||typeof intent.parent!=='string'||!safe(intent.parent,400)||intent.reuse!==undefined&&(typeof intent.reuse!=='string'||!safe(intent.reuse,400))||![intent.inputs,intent.outputs,intent.checks].every(a=>Array.isArray(a)&&a.length<=8&&a.every(v=>typeof v==='string'&&safe(v,160))&&new Set(a).size===a.length))throw Error('Current owner graph could not be validated.')
 const items=indexGraph(draft),parentMatches=matches(items,intent.parent)
 if(parentMatches.length!==1)return {message:'Choose the exact intended parent. '+(parentMatches.length?'More than one graph matches.':'No exact parent matched.')+choices(parentMatches.length?parentMatches:suggestions(items,intent.parent))}
 const parent=parentMatches[0];if(!parent.scope||parent.reference)return {message:'This parent is not an editable scoped branch. Choose its authorized underlying graph.'}
 const direct=items.find(i=>i.parent===parent.id&&fold(i.label)===fold(intent.goal))
 if(direct)return {message:'This graph already exists: '+direct.path+' ['+direct.id+']. Open or edit it instead of creating a duplicate.'}
 const query=intent.reuse??intent.goal,refs=matches(items,query,parent.scope)
 if(intent.reuse&&refs.length!==1)return {message:'Choose an exact reusable dependency in the same authorized scope.'+choices(refs.length?refs:suggestions(items,query,parent.scope))}
 const selected=refs.length===1?refs[0]:null
 // A close lexical hit is a suggestion, never automatic authority for reuse.
 if(!selected&&(!intent.inputs.length||!intent.outputs.length||!intent.checks.length)){
  return {message:'I cannot derive a qualified new capability from this request alone. Tell me its input, expected output and one check, or choose an existing exact dependency.'+choices(suggestions(items,query,parent.scope))}
 }
 if(selected&&(selected.id===parent.id||parent.path.startsWith(selected.path+' / ')))return {message:'This dependency would point back to the parent or ancestor. Choose a non-cyclic dependency.'}
 const spec={name:intent.goal,purpose:selected?'Use the existing planned dependency '+selected.label+' by exact reference; this does not implement or qualify it.':'Owner-defined new capability requirement; executable implementation and verification are not yet available.',inputs:intent.inputs.length?intent.inputs:['Authorized scoped request'],outputs:intent.outputs.length?intent.outputs:['Exact dependency reference'],checks:intent.checks.length?intent.checks:['Same-scope reference and valid graph structure'],requires:selected?[selected.id]:[]}
 const command:Extract<MatrixGraphCommand,{kind:'create'}>={kind:'create',parent:parent.id,spec}
 // Reuse the real structural validator before presenting any review. No mutation occurs.
 try{applyMatrixCommand(draft,command)}catch{return {message:'This proposed graph would violate scope, identity or dependency constraints. No graph changed.'}}
 const draftDigest=await sha256(JSON.stringify(draft)),digest=await sha256(JSON.stringify(['axiom-natural-graph-review-v1',owner,draftDigest,command]))
 const message='Plan only: '+intent.goal+' under '+parent.path+' ['+parent.id+']. '+(selected?'Reuse '+selected.path+' ['+selected.id+']. ':'New custom requirement; no existing implementation was qualified. ')+'Inputs: '+spec.inputs.join('; ')+'. Outputs: '+spec.outputs.join('; ')+'. Checks: '+spec.checks.join('; ')+'. No graph saved or runtime work started. To save the reviewed planned record, send Approve graph plan '+digest
 const card:NaturalGraphReviewCard={digest,revision:draft.revision,goal:intent.goal,parent:{id:parent.id,path:parent.path},reuse:selected?{id:selected.id,path:selected.path}:null,inputs:[...spec.inputs],outputs:[...spec.outputs],checks:[...spec.checks],refineText:'Plan a workflow called '+intent.goal+' under '+parent.id+(selected?' using '+selected.id:'')+spec.inputs.map(v=>'; input: '+v).join('')+spec.outputs.map(v=>'; output: '+v).join('')+spec.checks.map(v=>'; check: '+v).join('')}
 return {message,review:{owner,revision:draft.revision,draftDigest,digest,command,message,card}}
}
export async function admittedNaturalReview(review:NaturalGraphReview|null,owner:string,draft:MatrixDraft,digest:string){
 if(!review||owner!==review.owner||draft.revision!==review.revision||digest!==review.digest||await sha256(JSON.stringify(draft))!==review.draftDigest||await sha256(JSON.stringify(['axiom-natural-graph-review-v1',owner,review.draftDigest,review.command]))!==digest)throw Error('Reviewed graph plan is unavailable or stale. Prepare it again; no graph changed.')
 return structuredClone(review.command)
}
