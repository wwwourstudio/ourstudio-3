import {getActivePage,type Site,type SelectedElement} from './builderData'
import {literalCopyProposal} from './previewCopy'
export type CopyEdit = {id:string;text:string}
export type CopyScope = {projectId:string;baseVersion:number;ownerScope:string;pageId:string;siteDigest:string}
export type CopyAction = {op:'copy';scope:CopyScope;site:Site;selection:SelectedElement[];prompt:string}
export type CopyResult = {scope:CopyScope;edit:CopyEdit;resultDigest:string}
const hash=/^[a-f0-9]{64}$/
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
const exact=(v:object,keys:string[])=>Object.keys(v).sort().join(',')===keys.slice().sort().join(',')
export async function copyDigest(x:unknown){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x)))),b=>b.toString(16).padStart(2,'0')).join('')}
export async function copyScope(site:Site,projectId:string,baseVersion:number,owner:string|null):Promise<CopyScope>{
 if(!(projectId==='system:ourstudio'||/^proj-[a-z0-9-]{4,80}$/.test(projectId))||!Number.isSafeInteger(baseVersion)||baseVersion<0)throw Error('Invalid copy edit revision.')
 return {projectId,baseVersion,ownerScope:await copyDigest(['ourstudio-local-copy-v1',owner,projectId]),pageId:getActivePage(site).id,siteDigest:await copyDigest(site)}
}
/** Neo proposes only a literal replacement accepted by the existing typed editor grammar. */
export async function proposeLocalCopy(action:CopyAction):Promise<CopyResult>{
 const {scope,site}=action
 if(!/^proj-[a-z0-9-]{4,80}$/.test(scope.projectId)||!Number.isSafeInteger(scope.baseVersion)||scope.baseVersion<0||!hash.test(scope.ownerScope)||scope.pageId!==getActivePage(site).id||scope.siteDigest!==await copyDigest(site))throw Error('Copy revision changed.')
 const edit=literalCopyProposal(site,action.selection,action.prompt)
 if(!edit)throw Error('Unqualified copy edit.')
 return {scope,edit,resultDigest:await copyDigest({scope,edit})}
}
/** Dojo checks exact expected owner-supplied literal and scope, never trusts worker content. */
export async function verifyLocalCopy(action:CopyAction,expected:CopyEdit,result:unknown):Promise<boolean>{
 try{
 const x=result as CopyResult
 return !!x&&typeof x==='object'&&exact(x,['scope','edit','resultDigest'])&&same(x.scope,action.scope)&&!!x.edit&&typeof x.edit==='object'&&exact(x.edit,['id','text'])&&same(x.edit,expected)&&x.scope.siteDigest===await copyDigest(action.site)&&x.scope.pageId===getActivePage(action.site).id&&x.resultDigest===await copyDigest({scope:x.scope,edit:x.edit})
 }catch{return false}
}
