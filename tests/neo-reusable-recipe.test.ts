import test from 'node:test'
import assert from 'node:assert/strict'
import {RECIPE_SCOPE,buildReusableRecipe,loadReusableRecipe,recipeApplicationRef,validRecipeApplicationRef} from '../src/neoReusableRecipe'
import {BROWSER_SKILL_IDS,planSkillGraph,retainSkillReceipt} from '../src/neoSkillRegistry'
import {executeSkill} from '../src/neoSkillKernels'
test('only exact fixed original recipes become reusable; a new site gets a distinct application reference, not a fabricated worker receipt',async()=>{
 const data=new Map<string,string>(),store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v)}}
 let calls=0
 const execute=(async(requests,scope)=>{calls++;assert.equal(scope,RECIPE_SCOPE);const request=requests[0],result=executeSkill(request),receipt=await retainSkillReceipt(scope,'test-worker-'+calls,request,result);return {graph:planSkillGraph(requests),outcomes:[{status:'fulfilled',value:{result,receipt}}]}}) as Parameters<typeof buildReusableRecipe>[3]
 for(const id of BROWSER_SKILL_IDS){const first=await buildReusableRecipe(id,store,undefined,execute);assert.equal(first.reused,false);const reused=await buildReusableRecipe(id,store,undefined,execute);assert.equal(reused.reused,true);assert.deepEqual(reused.recipe,first.recipe);const a=recipeApplicationRef(first.recipe,'a'.repeat(64),false),b=recipeApplicationRef(reused.recipe,'b'.repeat(64),true);assert.notEqual(a.siteScopeDigest,b.siteScopeDigest);assert.equal(a.recipeReceiptHash,b.recipeReceiptHash);assert(validRecipeApplicationRef(b,first.recipe.receipt));assert(!validRecipeApplicationRef({...b,recipeReceiptHash:'0'.repeat(64)},first.recipe.receipt));assert(!JSON.stringify(first.recipe).includes(a.siteScopeDigest))}
 assert.equal(calls,4)
 const key=[...data.keys()][0],tampered=JSON.parse(data.get(key)!);tampered.result={};data.set(key,JSON.stringify(tampered));assert.equal(await loadReusableRecipe('ghost-trails',store),null)
 await buildReusableRecipe('ghost-trails',store,undefined,execute);assert.equal(calls,5)
})
