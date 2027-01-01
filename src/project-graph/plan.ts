import {parseSiteOperationRequest} from './site-operation-contract'
import {SITE_BLUEPRINT_CARDS} from './blueprint'
import {parseNaturalGraphRequest,type NaturalGraphIntent} from '../naturalGraphIntent'
import {GENERAL_CAPABILITIES} from '../generalDojoGraph'
import {generalNewSiteScope} from '../generalDojoIntent'
import type {MatrixGraphCommand} from '../matrixGraphDraft'
import {sha256} from '../releaseProtocol'
import {applyProjectGraphCommand,resolveProjectGraphNode,validateProjectGraphDraft,type ProjectGraphDraft} from './draft'

export type ProjectGraphReview={scopeDigest:string;revision:number;draftDigest:string;digest:string;command:Extract<MatrixGraphCommand,{kind:'create'}>;message:string}
export function parseProjectGraphRequest(text:string){
 const site=parseSiteOperationRequest(text);if(site)return site
 const request=parseNaturalGraphRequest(text)
 return request&&request.kind!=='natural-site-suggestion'?request:null
}
const safe=(v:unknown,max:number):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\x00-\x1f\x7f]/.test(v)
const fold=(s:string)=>s.normalize('NFKC').trim().toLowerCase()
function recognizedRequirement(goal:string){
 const scope=generalNewSiteScope('I want a website with '+goal)
 if(!scope||scope.requested.length!==1||scope.excluded?.length||scope.uncertain?.length)return null
 const c=GENERAL_CAPABILITIES.find(x=>x.id===scope.requested[0]);if(!c)return null
 return {inputs:['Owner-approved '+c.label+' requirements'],outputs:[...c.pages.map(x=>'Planned page: '+x),...c.records.map(x=>'Planned record: '+x),...c.endpoints.map(x=>'Required connection: '+x),...c.controls.map(x=>'Planned owner control: '+x)].slice(0,8),checks:['Exact project authorization','Actual implementation, provider and rendered verification still required']}
}
export async function proposeProjectGraphPlan(draft:ProjectGraphDraft,projectName:string,intent:NaturalGraphIntent):Promise<{message:string;review?:ProjectGraphReview}>{
 const scope=draft.identity
 if(!validateProjectGraphDraft(draft,scope)||!safe(projectName,100)||!intent||!safe(intent.goal,160)||!safe(intent.parent,400)||intent.reuse!==undefined&&!safe(intent.reuse,400)||![intent.inputs,intent.outputs,intent.checks].every(a=>Array.isArray(a)&&a.length<=8&&a.every(v=>safe(v,160))&&new Set(a).size===a.length))throw Error('Exact project graph or request invalid.')
 const parent=fold(intent.parent)===fold(projectName)?scope.rootId:resolveProjectGraphNode(draft,scope,intent.parent)
 if(!parent)return {message:'I cannot identify that parent in '+projectName+'. Use Project graph, the exact local node ID, or its unique name. No graph changed.'}
 if(parent===scope.rootId&&SITE_BLUEPRINT_CARDS.every(label=>draft.records.some(r=>r.parent===scope.rootId&&r.label===label)))return {message:'Choose one of the nine permanent site cards as the parent. Open its current branch or use its exact local ID. No graph changed.'}
 if(draft.records.some(r=>r.parent===parent&&fold(r.label)===fold(intent.goal)))return {message:'That branch already exists in '+projectName+'. Open its current planned record instead.'}
 const reference=intent.reuse?resolveProjectGraphNode(draft,scope,intent.reuse):null
 if(intent.reuse&&!reference)return {message:'Reusable dependencies must be exact nodes in '+projectName+'. No protected or other-site reference is admitted.'}
 const known=recognizedRequirement(intent.goal)
 if(!reference&&(!intent.inputs.length||!intent.outputs.length||!intent.checks.length)&&!known)return {message:'I need the input, expected output, and a check for this new requirement. For example: Plan a workflow for Contact form under Project graph; input owner-approved contact fields; output planned inquiry record; check approved field list. No graph changed.'}
 const spec={name:intent.goal,purpose:reference?'Reuse an existing planned record by exact local reference; implementation remains unqualified.':'Owner-approved project requirement; executable implementation is not qualified by this plan.',inputs:intent.inputs.length?intent.inputs:known?.inputs??['Authorized local dependency reference'],outputs:intent.outputs.length?intent.outputs:known?.outputs??['Exact local dependency reference'],checks:intent.checks.length?intent.checks:known?.checks??['Verify same-scope graph reference'],requires:reference?[reference]:[]}
 const command:Extract<MatrixGraphCommand,{kind:'create'}>={kind:'create',parent,spec}
 try{applyProjectGraphCommand(draft,scope,command)}catch{return {message:'This proposal violates local graph identity, references, or cycle constraints. No graph changed.'}}
 const draftDigest=await sha256(JSON.stringify(draft)),digest=await sha256(JSON.stringify(['ourstudio.project-graph-review.v1',scope.scopeDigest,draftDigest,command]))
 const message='Plan for '+projectName+': '+intent.goal+' · parent '+(parent===scope.rootId?'Project graph':draft.records.find(x=>x.id===parent)?.label??parent)+'. Inputs: '+spec.inputs.join('; ')+'. Outputs: '+spec.outputs.join('; ')+'. Checks: '+spec.checks.join('; ')+'. This is a planned graph record only. No source, site, service or provider changed. To save it with Neo, send Approve graph plan '+digest
 return {message,review:{scopeDigest:scope.scopeDigest,revision:draft.revision,draftDigest,digest,command,message}}
}
export async function admitProjectGraphReview(review:ProjectGraphReview|null,draft:ProjectGraphDraft,digest:string){
 if(!review||!validateProjectGraphDraft(draft,draft.identity)||review.scopeDigest!==draft.identity.scopeDigest||review.revision!==draft.revision||review.digest!==digest||await sha256(JSON.stringify(draft))!==review.draftDigest||await sha256(JSON.stringify(['ourstudio.project-graph-review.v1',draft.identity.scopeDigest,review.draftDigest,review.command]))!==digest)throw Error('Reviewed graph plan is unavailable or stale for this project. Prepare it again.')
 return structuredClone(review.command)
}
