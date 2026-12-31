import assert from 'node:assert/strict'
import {test} from 'node:test'
import {matchingOwnerCiRecipe,ownerCiLabelRecipe,ownerCiWorkflowUrl,validOwnerCiDispatchRequest} from '../src/ownerSourceCi'
import {parseSourceLabelRequest,bindSourceLabelRequest} from '../src/dojoSourceLabelRequest'
import {applyScopedSourceChange} from '../src/protectedSystemProject'
test('only fixed public source recipe is forwarded to owner-run CI',()=>{
 const {path,before,after}=ownerCiLabelRecipe
 const typed=parseSourceLabelRequest(`Change UI label in ${path} from "${before}" to "${after}"`)
 assert(typed);assert.equal(matchingOwnerCiRecipe(typed),ownerCiLabelRecipe);assert.equal(matchingOwnerCiRecipe({...typed,after:'Other label'}),null);assert.equal(matchingOwnerCiRecipe({...typed,path:'src/components/Other.tsx'}),null)
 const text=`<button>${before}</button>`,file={schema:'ourstudio.protected-source-file.v1' as const,revision:'a'.repeat(40),tree:'b'.repeat(40),blob:'c'.repeat(40),path,text},change=bindSourceLabelRequest(file,typed)
 assert(change);assert.equal(applyScopedSourceChange(text,change),text.replace('>'+before+'<','>'+after+'<'))
 assert(validOwnerCiDispatchRequest({recipe:ownerCiLabelRecipe.id,base:'a'.repeat(40)}));assert(!validOwnerCiDispatchRequest({recipe:ownerCiLabelRecipe.id,base:'main'}));assert(!validOwnerCiDispatchRequest({recipe:ownerCiLabelRecipe.id,base:'a'.repeat(40),token:'fake'}));assert(!validOwnerCiDispatchRequest({recipe:'arbitrary',base:'a'.repeat(40)}));
 assert.match(ownerCiWorkflowUrl,/^https:\/\/github\.com\/wwwourstudio\/ourstudio-3\/actions\/workflows\/qualify-source\.yml$/)
})
