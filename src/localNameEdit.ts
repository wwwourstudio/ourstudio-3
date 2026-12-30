import {getActivePage,type Site,type SelectedElement} from './builderData'
import {copyDigest,type CopyScope} from './localCopyEdit'
import {isPlaceholderProjectName} from './projectDisplayName'
export type NameEdit={oldName:string;name:string}
export type NameAction={op:'name';scope:CopyScope;site:Site;projectName:string;selection:SelectedElement[];prompt:string}
export type NameResult={scope:CopyScope;edit:NameEdit;resultDigest:string}
export function literalNameProposal(site:Site,projectName:string,selection:SelectedElement[],prompt:string):NameEdit|null{
 const match=/^(?:please )?rename (?:the )?site to (?:"([^"\n]+)"|“([^“”\n]+)”)[.!]?$/i.exec(prompt)
 if(!match||selection.length||site.logo||site.buildPhase==='awaiting-clarification')return null
 const name=(match[1]??match[2]).trim()
 if(name.length>80||! /^[\p{L}\p{N}][\p{L}\p{N} .&'’–-]*$/u.test(name)||isPlaceholderProjectName(name)||name===projectName&&site.textOverrides.brand===name&&site.textOverrides['footer-brand']===name)return null
 return {oldName:projectName,name}
}
export function applyNameProposal(site:Site,edit:NameEdit):Site{return {...site,textOverrides:{...site.textOverrides,brand:edit.name,'footer-brand':edit.name}}}
export async function proposeLocalName(action:NameAction):Promise<NameResult>{
 const {site,scope}=action
 if(!/^proj-[a-z0-9-]{4,80}$/.test(scope.projectId)||!Number.isSafeInteger(scope.baseVersion)||scope.baseVersion<0||! /^[a-f0-9]{64}$/.test(scope.ownerScope)||scope.pageId!==getActivePage(site).id||scope.siteDigest!==await copyDigest(site))throw Error('Name revision changed')
 const edit=literalNameProposal(site,action.projectName,action.selection,action.prompt);if(!edit)throw Error('Unqualified name edit')
 return {scope,edit,resultDigest:await copyDigest({scope,edit})}
}
export async function verifyLocalName(action:NameAction,expected:NameEdit,result:unknown){
 try{const x=result as NameResult;return Boolean(x&&Object.keys(x).sort().join(',')==='edit,resultDigest,scope'&&JSON.stringify(x.scope)===JSON.stringify(action.scope)&&JSON.stringify(x.edit)===JSON.stringify(expected)&&expected.oldName===action.projectName&&x.scope.siteDigest===await copyDigest(action.site)&&x.scope.pageId===getActivePage(action.site).id&&x.resultDigest===await copyDigest({scope:x.scope,edit:x.edit}))}catch{return false}
}
