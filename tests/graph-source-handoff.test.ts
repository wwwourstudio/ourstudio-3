import assert from 'node:assert/strict'
import {test} from 'node:test'
import {exactGraphHandoffRecipe} from '../src/graphBoundSourceHandoff'
import type {SourceFile} from '../src/protectedSystemProject'
const file=(text:string):SourceFile=>({schema:'ourstudio.protected-source-file.v1',revision:'a'.repeat(40),tree:'b'.repeat(40),path:'src/components/Label.tsx',blob:'c'.repeat(40),text})
test('exact static class or label replacement reconstructs entire reviewed candidate',()=>{
 const source='export function View(){return <h1 className="font-normal text-sm">OurStudio</h1>}'
 assert.deepEqual(exactGraphHandoffRecipe(file(source),source.replace('font-normal','font-bold')),{path:file(source).path,before:'font-normal text-sm',after:'font-bold text-sm',kind:'className'})
 assert.deepEqual(exactGraphHandoffRecipe(file(source),source.replace('OurStudio','OurStudio Editor')),{path:file(source).path,before:'OurStudio',after:'OurStudio Editor'})
 assert.equal(exactGraphHandoffRecipe(file(source),source.replace('font-normal','font-bold').replace('OurStudio','Other')),null)
 assert.equal(exactGraphHandoffRecipe(file(source),source.replace('className="font-normal text-sm"','className={evil()}')),null)
 assert.equal(exactGraphHandoffRecipe(file(source+'\n'+source),source.replace('font-normal','font-bold')+'\n'+source),null)
 assert.equal(exactGraphHandoffRecipe(file(source),source.replace('function View','function Other')),null)
})
