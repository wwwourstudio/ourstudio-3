/** Public, original deterministic recipe cache. It contains only the fixed demo
 * inputs, their verified output and pinned source receipt; never owner/site data,
 * tutorial text, downloaded code, third-party assets, or learned model weights. */
import {BROWSER_SKILL_IDS,SOURCE_PINS,demoSkillRequest,planSkillGraph,retainSkillReceipt,type BrowserSkillId,type SkillReceipt,type SkillGraphNode} from './neoSkillRegistry'
import {verifySkillResult} from './neoSkillVerifier'
import {runDojoSkillGraph} from './neoSkillClient'
import {sha256} from './releaseProtocol'
export const RECIPE_SCOPE='62f37624a488be6b90a266e7bc366e08279ab3e63cd55bb94498704abff084e8'
export const RECIPE_STORAGE_PREFIX='ourstudio.neo.original-recipe.v1:'
export type ReusableRecipe={schema:'ourstudio.neo.original-recipe.v1';id:BrowserSkillId;sourcePin:string;provenance:'independently-authored-original';license:'OurStudio original';graph:SkillGraphNode[];receipt:SkillReceipt;result:unknown;recipeDigest:string;fullTutorialVerified:false}
type Store=Pick<Storage,'getItem'|'setItem'>
const key=(id:BrowserSkillId)=>RECIPE_STORAGE_PREFIX+id+':'+SOURCE_PINS[id]
const validId=(id:unknown):id is BrowserSkillId=>BROWSER_SKILL_IDS.includes(id as BrowserSkillId)
export async function verifyReusableRecipe(id:BrowserSkillId,recipe:unknown):Promise<boolean>{
 try{
  const r=recipe as ReusableRecipe,request=demoSkillRequest(id)
  if(!validId(id)||!r||r.schema!=='ourstudio.neo.original-recipe.v1'||r.id!==id||r.sourcePin!==SOURCE_PINS[id]||r.provenance!=='independently-authored-original'||r.license!=='OurStudio original'||r.fullTutorialVerified!==false||JSON.stringify(r.graph)!==JSON.stringify(planSkillGraph([request]))||r.receipt.scopeDigest!==RECIPE_SCOPE||JSON.stringify(r.receipt.request)!==JSON.stringify(request)||!verifySkillResult(request,r.result))return false
  if(JSON.stringify(await retainSkillReceipt(RECIPE_SCOPE,r.receipt.instanceId,request,r.result))!==JSON.stringify(r.receipt))return false
  const {recipeDigest,...body}=r
  return recipeDigest===await sha256(JSON.stringify(body))
 }catch{return false}
}
export async function loadReusableRecipe(id:BrowserSkillId,storage:Store):Promise<ReusableRecipe|null>{
 try{const v=storage.getItem(key(id));if(!v||v.length>1_000_000)return null;const r=JSON.parse(v);return await verifyReusableRecipe(id,r)?r:null}catch{return null}
}
export async function buildReusableRecipe(id:BrowserSkillId,storage:Store,signal?:AbortSignal,execute=runDojoSkillGraph):Promise<{recipe:ReusableRecipe;reused:boolean}>{
 if(!validId(id)||signal?.aborted)throw Error('Original recipe unavailable.')
 const saved=await loadReusableRecipe(id,storage)
 if(saved){if(signal?.aborted)throw Error('Recipe application stopped.');return {recipe:saved,reused:true}}
 const request=demoSkillRequest(id),run=await execute([request],RECIPE_SCOPE,signal)
 if(JSON.stringify(run.graph)!==JSON.stringify(planSkillGraph([request])))throw Error('Original recipe graph mismatch.')
 const outcome=run.outcomes[0]
 if(signal?.aborted||!outcome||outcome.status!=='fulfilled')throw Error('Original Neo recipe qualification failed.')
 const body={schema:'ourstudio.neo.original-recipe.v1' as const,id,sourcePin:SOURCE_PINS[id],provenance:'independently-authored-original' as const,license:'OurStudio original' as const,graph:run.graph,receipt:outcome.value.receipt,result:outcome.value.result,fullTutorialVerified:false as const}
 const recipe={...body,recipeDigest:await sha256(JSON.stringify(body))}
 if(!await verifyReusableRecipe(id,recipe)||signal?.aborted)throw Error('Original recipe verification failed.')
 storage.setItem(key(id),JSON.stringify(recipe))
 const readback=await loadReusableRecipe(id,storage)
 if(!readback||readback.recipeDigest!==recipe.recipeDigest)throw Error('Original recipe storage verification failed.')
 return {recipe:readback,reused:false}
}
export type RecipeApplicationRef={schema:'ourstudio.neo.recipe-application.v1';id:BrowserSkillId;sourcePin:string;recipeDigest:string;recipeReceiptHash:string;siteScopeDigest:string;reuse:'qualified-now'|'retained-recipe'}
export function recipeApplicationRef(recipe:ReusableRecipe,scope:string,reused:boolean):RecipeApplicationRef{
 if(!/^[a-f0-9]{64}$/.test(scope)||scope===RECIPE_SCOPE)throw Error('Exact private site scope required.')
 return {schema:'ourstudio.neo.recipe-application.v1',id:recipe.id,sourcePin:recipe.sourcePin,recipeDigest:recipe.recipeDigest,recipeReceiptHash:recipe.receipt.receiptHash,siteScopeDigest:scope,reuse:reused?'retained-recipe':'qualified-now'}
}
export async function verifyRecipeApplicationRef(value:RecipeApplicationRef,receipt:SkillReceipt,result:unknown){
 if(!validRecipeApplicationRef(value,receipt))return false
 const body={schema:'ourstudio.neo.original-recipe.v1' as const,id:value.id,sourcePin:value.sourcePin,provenance:'independently-authored-original' as const,license:'OurStudio original' as const,graph:planSkillGraph([demoSkillRequest(value.id)]),receipt,result,fullTutorialVerified:false as const}
 return value.recipeDigest===await sha256(JSON.stringify(body))
}
export function validRecipeApplicationRef(value:unknown,receipt:SkillReceipt){const r=value as RecipeApplicationRef;return !!r&&r.schema==='ourstudio.neo.recipe-application.v1'&&r.id===receipt.request.id&&r.sourcePin===receipt.sourcePin&&r.recipeReceiptHash===receipt.receiptHash&&receipt.scopeDigest===RECIPE_SCOPE&&/^[a-f0-9]{64}$/.test(r.recipeDigest)&&/^[a-f0-9]{64}$/.test(r.siteScopeDigest)&&r.siteScopeDigest!==RECIPE_SCOPE&&['qualified-now','retained-recipe'].includes(r.reuse)}
