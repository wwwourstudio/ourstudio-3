import {graphBlueprintDescriptors,loadGraphBlueprint,blueprintParentPath} from './graphBlueprintRegistry'
import {applyMatrixCommand,type MatrixDraft} from './matrixGraphDraft'
import {sha256} from './releaseProtocol'
import type {NaturalGraphReview,NaturalGraphReviewCard} from './naturalGraphPlanner'
export function listProtectedGraphBlueprints(filter?:string,page=1){
 const rows=graphBlueprintDescriptors('protected'),family=(d:typeof rows[number])=>d.family??'core',families=new Map<string,{blueprints:number;records:number}>()
 for(const d of rows){const f=family(d),prior=families.get(f)??{blueprints:0,records:0};families.set(f,{blueprints:prior.blueprints+1,records:prior.records+d.records})}
 if(!filter)return 'Available reusable Axiom blueprints (planned, not runtime-qualified): '+rows.length+' blueprints / '+rows.reduce((n,d)=>n+d.records,0)+' records. '+[...families].map(([id,v])=>id+' · '+v.blueprints+' blueprints, '+v.records+' records').join('; ')+'. Show graph blueprints <family or filter> to browse exact names; then Show graph blueprint <ID> to inspect one. No graph changed.'
 const term=filter.normalize('NFKC').toLowerCase().trim(),exactFamily=rows.filter(d=>family(d).toLowerCase()===term),matches=exactFamily.length?exactFamily:rows.filter(d=>[d.id,d.name,family(d)].some(s=>s.toLowerCase().includes(term)))
 if(!matches.length)return 'No authorized blueprint matched '+filter+'. Show graph blueprints to see available families. No graph changed.'
 const size=8,total=Math.ceil(matches.length/size),p=Math.max(1,Math.min(total,Math.floor(page)||1)),shown=matches.slice((p-1)*size,p*size)
 return 'Blueprints matching '+filter+' · Page '+p+' of '+total+' ('+matches.length+' found). '+shown.map(r=>r.name+' ['+r.id+'] · '+r.records+' records · '+r.depth+' layers'+(r.batch?' · batch '+r.batch+' of '+r.batchCount:'')).join('; ')+'. '+(p<total?'Show graph blueprints '+filter+' page '+(p+1)+' for more. ':'')+' Show graph blueprint <ID> to inspect one. No graph changed.'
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
