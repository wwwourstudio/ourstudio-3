import {validSourceLabelRequest,type SourceLabelRequest} from './dojoSourceLabelRequest.ts'
import {ownerCiImportPath} from './ownerCiImport.ts'
import {SYSTEM_PROJECT_REPO} from './protectedSystemProject.ts'
export const ownerCiLabelRecipe={id:'account-history-label',path:'src/components/AccountSettingsMenu.tsx',before:'History changelog',after:'History'} as const
export const ownerCiStaticRecipe='static-label' as const
export const ownerCiClassRecipe='static-class' as const
export const isOwnerCiStaticRecipe=(recipe:unknown):recipe is typeof ownerCiStaticRecipe|typeof ownerCiClassRecipe=>recipe===ownerCiStaticRecipe||recipe===ownerCiClassRecipe
export const ownerCiImportRecipe='repair-import' as const
export const ownerCiWorkflowUrl='https://github.com/wwwourstudio/ourstudio-3/actions/workflows/qualify-source.yml'
/** Exact inert public source label data only, never raw prompts or executable source. */
export function matchingOwnerCiRecipe(request:SourceLabelRequest){return validSourceLabelRequest(request)?{id:request.kind==='className'?ownerCiClassRecipe:ownerCiStaticRecipe,...request}:null}
export type OwnerCiDispatchRequest=({recipe:typeof ownerCiLabelRecipe.id;label?:never;path?:never}|{recipe:typeof ownerCiStaticRecipe|typeof ownerCiClassRecipe;label:SourceLabelRequest;path?:never}|{recipe:typeof ownerCiImportRecipe;path:string;label?:never})&{base:string;candidateBranch?:true}
export function validOwnerCiDispatchRequest(x:unknown):x is OwnerCiDispatchRequest{
 if(!x||typeof x!=='object'||Array.isArray(x))return false
 const r=x as OwnerCiDispatchRequest,k=Object.keys(x).sort().join(',');if(typeof r.base!=='string'||!/^[a-f0-9]{40}$/.test(r.base)||('candidateBranch' in r&&r.candidateBranch!==true))return false
 return r.recipe===ownerCiLabelRecipe.id?['base,recipe','base,candidateBranch,recipe'].includes(k):(r.recipe===ownerCiStaticRecipe||r.recipe===ownerCiClassRecipe)?['base,label,recipe','base,candidateBranch,label,recipe'].includes(k)&&validSourceLabelRequest(r.label)&&(r.recipe===ownerCiClassRecipe?r.label.kind==='className':r.label.kind===undefined):r.recipe===ownerCiImportRecipe&&['base,path,recipe','base,candidateBranch,path,recipe'].includes(k)&&ownerCiImportPath(r.path)
}
export function ownerCiLabelFor(r:OwnerCiDispatchRequest):SourceLabelRequest{if(r.recipe===ownerCiImportRecipe)throw Error('Not a label request.');return (r.recipe===ownerCiStaticRecipe||r.recipe===ownerCiClassRecipe)?r.label:{path:ownerCiLabelRecipe.path,before:ownerCiLabelRecipe.before,after:ownerCiLabelRecipe.after}}
export function ownerCiSourcePath(r:OwnerCiDispatchRequest):string{return r.recipe===ownerCiImportRecipe?r.path:ownerCiLabelFor(r).path}
export function ownerCiRequestIdentity(r:OwnerCiDispatchRequest):string{if(!validOwnerCiDispatchRequest(r))throw Error('Invalid source request.');return JSON.stringify([SYSTEM_PROJECT_REPO,r.recipe,r.base,...((r.recipe===ownerCiStaticRecipe||r.recipe===ownerCiClassRecipe)?[r.label.path,r.label.before,r.label.after]:r.recipe===ownerCiImportRecipe?[r.path]:[]),...(r.candidateBranch===true?['candidate-branch']:[])])}
