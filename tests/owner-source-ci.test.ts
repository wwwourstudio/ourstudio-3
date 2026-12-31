import assert from 'node:assert/strict'
import {test} from 'node:test'
import {matchingOwnerCiRecipe,ownerCiLabelRecipe,ownerCiWorkflowUrl,ownerCiStaticRecipe,validOwnerCiDispatchRequest,ownerCiRequestIdentity} from '../src/ownerSourceCi'
import {parseSourceLabelRequest,bindSourceLabelRequest,validSourceLabelRequest} from '../src/dojoSourceLabelRequest'
import {applyScopedSourceChange} from '../src/protectedSystemProject'
import {verifyStaticJsxSourceLabel} from '../src/server/staticJsxSourceLabel'
const base='a'.repeat(40),tree='b'.repeat(40),blob='c'.repeat(40)
const file=(path:string,text:string)=>({schema:'ourstudio.protected-source-file.v1' as const,revision:base,tree,path,blob,text})
test('every safe exact public static label is admitted, arbitrary source is not',()=>{
 const label={path:'src/components/Other.tsx',before:'Open details',after:'See details'},typed=parseSourceLabelRequest(`Change UI label in ${label.path} from "${label.before}" to "${label.after}"`);assert.deepEqual(typed,label);assert.deepEqual(matchingOwnerCiRecipe(label),{id:ownerCiStaticRecipe,...label});assert.equal(matchingOwnerCiRecipe({...label,after:'<script>'}),null);assert.equal(matchingOwnerCiRecipe({...label,path:'src/server/Other.tsx'}),null);assert(!validSourceLabelRequest({...label,code:'fake'}));assert(!validSourceLabelRequest({...label,after:label.before}));assert(!validSourceLabelRequest({...label,path:'src/components/../Other.tsx'}))
 assert(validOwnerCiDispatchRequest({recipe:'static-label',base,label}));assert(!validOwnerCiDispatchRequest({recipe:'static-label',base:'main',label}));assert(!validOwnerCiDispatchRequest({recipe:'static-label',base,label,token:'fake'}));assert(!validOwnerCiDispatchRequest({recipe:'arbitrary',base,label}));assert(!validOwnerCiDispatchRequest({recipe:'static-label',base,label,candidateBranch:false}));assert(validOwnerCiDispatchRequest({recipe:ownerCiLabelRecipe.id,base}));assert.match(ownerCiWorkflowUrl,/^https:\/\/github\.com\/wwwourstudio\/ourstudio-3\/actions\/workflows\/qualify-source\.yml$/)
 assert.notEqual(ownerCiRequestIdentity({recipe:'static-label',base,label}),ownerCiRequestIdentity({recipe:'static-label',base,label:{...label,after:'New'}}));assert.notEqual(ownerCiRequestIdentity({recipe:'static-label',base,label}),ownerCiRequestIdentity({recipe:'static-label',base,label,candidateBranch:true}))
})
test('locked native JSX parser recognizes unique real text and static title/aria labels, denies JS strings/comments',()=>{
 const label={path:'src/components/Other.tsx',before:'Old label',after:'New label'}
 for(const source of ['const View=()=> <button>Old label</button>','const View=()=> <button title="Old label"/>','const View=()=> <button aria-label="Old label"/>']){const change=bindSourceLabelRequest(file(label.path,source),label);assert(change);assert(verifyStaticJsxSourceLabel(source,label,change));assert.equal(applyScopedSourceChange(source,change),source.replace('Old label','New label'))}
 for(const source of ['const s=">Old label<"','const s=`title="Old label"`','// >Old label<\nconst x=1','const x=<button>{">Old label<"}</button>']){const change=bindSourceLabelRequest(file(label.path,source),label);assert(change);assert(!verifyStaticJsxSourceLabel(source,label,change))}
 const duplicate='const View=()=> <><button>Old label</button><button title="Old label"/></>';assert.equal(bindSourceLabelRequest(file(label.path,duplicate),label),null)
})
