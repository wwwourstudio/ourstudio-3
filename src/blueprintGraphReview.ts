import {graphBlueprintDescriptors,loadGraphBlueprint,blueprintParentPath} from './graphBlueprintRegistry'
import {applyMatrixCommand,type MatrixDraft} from './matrixGraphDraft'
import {sha256} from './releaseProtocol'
import type {NaturalGraphReview,NaturalGraphReviewCard} from './naturalGraphPlanner'
export function listProtectedGraphBlueprints(){
 const rows=graphBlueprintDescriptors('protected')
 return 'Available reusable Axiom blueprints (planned, not runtime-qualified): '+rows.map(r=>r.name+' ['+r.id+'] · '+r.records+' records · '+r.depth+' layers').join('; ')+'. Show graph blueprint <exact name or ID> to inspect one blueprint. No graph changed.'
}
export async function proposeBlueprintGraph(owner:string,draft:MatrixDraft,query:string,current:()=>boolean):Promise<{message:string;review?:NaturalGraphReview}>{
 if(!owner||!current())throw Error('Protected owner graph authorization unavailable.')
 const {descriptor,command,parents}=await loadGraphBlueprint(query,draft,'protected',current)
 const parentPath=blueprintParentPath(draft,parents[0])+(parents.length>1?' and '+(parents.length-1)+' other exact parents':''),description=descriptor.name+' · version '+descriptor.version+' · '+descriptor.records+' planned records · '+descriptor.depth+' layers under '+parentPath
 try{const preview=applyMatrixCommand(draft,command);if(preview.created!==descriptor.records)throw Error('Blueprint record count differs.')}catch{return {message:description+'. This blueprint cannot be instantiated into the current draft (existing sibling, capacity or scope conflict). No graph changed.'}}
 const draftDigest=await sha256(JSON.stringify(draft)),digest=await sha256(JSON.stringify(['axiom-natural-graph-review-v1',owner,draftDigest,command]))
 if(!current())throw Error('Owner graph scope changed.')
 const spec=command.kind==='create'?command.spec:{inputs:['Exact selected catalog batch and authorized parent graphs'],outputs:[descriptor.records+' planned records'],checks:['Exact manifest digest, distinct parent identities and scope'],children:command.graphs.map(g=>({name:g.spec.name+' ['+g.parent+']'}))},message='Blueprint ready for inspection: '+description+'. No records were saved or executed. To instantiate these planned records, approve the exact review.'
 const card:NaturalGraphReviewCard={digest,revision:draft.revision,goal:descriptor.name,parent:{id:parents.length===1?parents[0]:parents.length+' exact parents',path:parentPath},reuse:null,inputs:[...(spec.inputs??[])],outputs:[...(spec.outputs??[])],checks:[...(spec.checks??[])],refineText:'Show graph blueprint '+descriptor.id,blueprint:{id:descriptor.id,version:descriptor.version,records:descriptor.records,depth:descriptor.depth,digest:descriptor.digest,branches:(spec.children??[]).map(c=>c.name)}}
 return {message,review:{owner,revision:draft.revision,draftDigest,digest,command,message,card}}
}
