import type {SourceLabelRequest} from './dojoSourceLabelRequest'
/** Fixed public-source recipe: never dispatch arbitrary prompts, code, account identities or private graph data. */
export const ownerCiLabelRecipe={id:'account-history-label',path:'src/components/AccountSettingsMenu.tsx',before:'History changelog',after:'History'} as const
export const ownerCiWorkflowUrl='https://github.com/wwwourstudio/ourstudio-3/actions/workflows/qualify-source.yml'
export function matchingOwnerCiRecipe(request:SourceLabelRequest){return request.path===ownerCiLabelRecipe.path&&request.before===ownerCiLabelRecipe.before&&request.after===ownerCiLabelRecipe.after?ownerCiLabelRecipe:null}
