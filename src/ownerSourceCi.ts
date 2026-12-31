import type {SourceLabelRequest} from './dojoSourceLabelRequest'
/** Fixed public-source recipe: never dispatch arbitrary prompts, code, account identities or private graph data. */
export const ownerCiLabelRecipe={id:'account-history-label',path:'src/components/AccountSettingsMenu.tsx',before:'History changelog',after:'History'} as const
export const ownerCiWorkflowUrl='https://github.com/wwwourstudio/ourstudio-3/actions/workflows/qualify-source.yml'
export function matchingOwnerCiRecipe(request:SourceLabelRequest){return request.path===ownerCiLabelRecipe.path&&request.before===ownerCiLabelRecipe.before&&request.after===ownerCiLabelRecipe.after?ownerCiLabelRecipe:null}

/** Future dispatch controller admission. No arbitrary input, repo or ref is accepted.
 * An authenticated server would independently resolve current canonical main and require
 * a scoped GitHub Actions write grant before dispatch; this is not such a grant. */
export type OwnerCiDispatchRequest={recipe:typeof ownerCiLabelRecipe.id;base:string;candidateBranch?:true}
export function validOwnerCiDispatchRequest(x:unknown):x is OwnerCiDispatchRequest{
 if(!x||typeof x!=='object'||Array.isArray(x)||!['base,recipe','base,candidateBranch,recipe'].includes(Object.keys(x).sort().join(',')))return false
 const r=x as OwnerCiDispatchRequest;return (!('candidateBranch' in r)||r.candidateBranch===true)&&r.recipe===ownerCiLabelRecipe.id&&typeof r.base==='string'&&/^[a-f0-9]{40}$/.test(r.base)
}
