import type {ProjectRecord} from './projectStorage'
import type {Message} from './builderData'
import type {NameEdit} from './localNameEdit'
import {applyNameProposal,literalNameProposal} from './localNameEdit'
import {copyDigest,copyScope} from './localCopyEdit'
import {preparePrivateProject} from './privateProjectManifest'
import {elementGraphReference} from './elementGraph'
import {timestampAppendedMessages} from './chatMessageActions'
export type NameExecution=NonNullable<Message['localNameExecution']>
/** Exact existing owner-direct manifest CAS, no authority acquisition. The caller
 * owns session and revision guards; the actual storage client verifies its owner. */
export async function saveVerifiedOwnerName(record:ProjectRecord,owner:string,edit:NameEdit,execution:NameExecution,prompt:string,scopeCurrent:()=>boolean,save:(next:ProjectRecord)=>Promise<{revision:string}>) {
 if(!scopeCurrent()||!record.cloudRevision||record.name!==edit.oldName)throw Error('Current private site is not confirmed. No rename was requested.')
 const site=record.versions[record.current]?.site,scope=await copyScope(site,record.id,record.current,owner)
 const {projectId,baseVersion,ownerScope,pageId,siteDigest}=execution
 if(JSON.stringify(literalNameProposal(site,record.name,[],prompt))!==JSON.stringify(edit)||JSON.stringify(scope)!==JSON.stringify({projectId,baseVersion,ownerScope,pageId,siteDigest})||execution.operation!=='name'||execution.device!=='local-cpu'||execution.graph.learnedModel!==false||execution.graph.notes.map(n=>n.node).join(',')!=='scope,literal-name,neo-name,independent-render-check'||execution.graph.notes.some(n=>n.state!=='verified'||! /^[a-f0-9]{64}$/.test(n.receipt??''))||execution.verified!==true||execution.graph.status!=='verified-to-commit'||execution.graph.recipe!=='ourstudio.dojo.name-graph.v1'||execution.resultDigest!==await copyDigest({scope,edit}))throw Error('The exact name receipt does not match the private revision.')
 const before=await preparePrivateProject(record)
 if(before.revision!==record.cloudRevision||!scopeCurrent())throw Error('The current private version has not been acknowledged. No rename was requested.')
 const nextSite=applyNameProposal(site,edit),previous=record.versions[record.current]?.capabilityBindings
 const nextVersions=[...record.versions,{site:nextSite,label:'Renamed site and brand',time:new Date().toISOString(),elementGraph:elementGraphReference(),...(previous?{capabilityBindings:previous}:{})}]
 const nextMessages=timestampAppendedMessages(record.messages,[...record.messages,{prompt,reply:`Renamed this draft and its text brand to ${edit.name}. The headline, page paths and any published link are unchanged. Local CPU Neo checked the name and Dojo verified its renderer.`,versionIndex:nextVersions.length-1,localNameExecution:execution}],Date.now())
 const next={...record,name:edit.name,versions:nextVersions,current:nextVersions.length-1,messages:nextMessages,updatedAt:new Date().toISOString()}
 const prepared=await preparePrivateProject(next)
 if(!scopeCurrent())throw Error('The private workspace changed before rename. No rename was requested.')
 const result=await save(next)
 if(result.revision!==prepared.revision)throw Error('Private rename readback could not be verified. Reopen the saved workspace before editing.')
 return {record:{...next,cloudRevision:result.revision},scopeCurrent:scopeCurrent()}
}
