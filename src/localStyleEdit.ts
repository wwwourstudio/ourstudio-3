import {getActivePage,type Site,type SelectedElement} from './builderData'
import {hiddenOnPage} from './elementVisibility'
import {checkedCssValue} from './graphParameterStyles'
import {copyDigest,type CopyScope} from './localCopyEdit'
export type StyleEdit={id:'hero-title'|'hero-subtitle';key:'color';value:string}
export type StyleAction={op:'style';scope:CopyScope;site:Site;selection:SelectedElement[];prompt:string}
export type StyleResult={scope:CopyScope;edit:StyleEdit;resultDigest:string}
export function literalStyleProposal(site:Site,selection:SelectedElement[],prompt:string):StyleEdit|null {
 const match=/^(?:please )?(?:set|change|update) (?:the )?(?:hero )?(headline|title|subtitle) colou?r to (#[a-f\d]{6})[.!]?$/i.exec(prompt)
 if(!match||selection.length>1)return null
 const id=match[1].toLowerCase()==='subtitle'?'hero-subtitle':'hero-title'
 if(selection.length&&(selection[0].id!==id||selection[0].kind!=='text'))return null
 const page=getActivePage(site),value=checkedCssValue('color',match[2].toLowerCase())
 if(!value||page.moduleId||hiddenOnPage(site,page.id).includes(id)||site.styles[id]?.contrastMode||site.styles[id]?.color?.toLowerCase()===value)return null
 return {id,key:'color',value}
}
export async function proposeLocalStyle(action:StyleAction):Promise<StyleResult>{
 const {site,scope}=action
 if(!/^proj-[a-z0-9-]{4,80}$/.test(scope.projectId)||!Number.isSafeInteger(scope.baseVersion)||scope.baseVersion<0||! /^[a-f0-9]{64}$/.test(scope.ownerScope)||scope.pageId!==getActivePage(site).id||scope.siteDigest!==await copyDigest(site))throw Error('Style revision changed')
 const edit=literalStyleProposal(site,action.selection,action.prompt);if(!edit)throw Error('Unqualified style edit')
 return {scope,edit,resultDigest:await copyDigest({scope,edit})}
}
export function applyStyleProposal(site:Site,edit:StyleEdit):Site{return {...site,styles:{...site.styles,[edit.id]:{...site.styles[edit.id],color:edit.value}}}}
export async function verifyLocalStyle(action:StyleAction,expected:StyleEdit,result:unknown){
 try{const x=result as StyleResult
 return Boolean(x&&Object.keys(x).sort().join(',')==='edit,resultDigest,scope'&&JSON.stringify(x.scope)===JSON.stringify(action.scope)&&JSON.stringify(x.edit)===JSON.stringify(expected)&&x.scope.siteDigest===await copyDigest(action.site)&&x.scope.pageId===getActivePage(action.site).id&&x.resultDigest===await copyDigest({scope:x.scope,edit:x.edit}))}catch{return false}
}
