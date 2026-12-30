import assert from 'node:assert/strict'
import {test} from 'node:test'
import {bindSourceLabelRequest,parseSourceLabelRequest} from '../src/dojoSourceLabelRequest'
import {applyScopedSourceChange,type SourceFile} from '../src/protectedSystemProject'
const path='src/components/Fixture.tsx',req=parseSourceLabelRequest('Change UI label in '+path+' from "Original" to "Updated"')!
const file=(text:string):SourceFile=>({schema:'ourstudio.protected-source-file.v1',revision:'a'.repeat(40),tree:'b'.repeat(40),path,blob:'c'.repeat(40),text})
test('source chat binds only exact unique visible label on pinned source, never arbitrary code',()=>{
 assert(req);const f=file('export const View=()=> <button>Original</button>'),change=bindSourceLabelRequest(f,req);assert(change);assert.equal(applyScopedSourceChange(f.text,change),'export const View=()=> <button>Updated</button>')
 assert.equal(bindSourceLabelRequest(file('<div>Original</div><span>Original</span>'),req),null)
 assert.equal(bindSourceLabelRequest(file('<button aria-label="Original">Original</button>'),req),null)
 assert.equal(bindSourceLabelRequest(file('const Original=42'),req),null)
 assert.equal(parseSourceLabelRequest('Change UI label in '+path+' from "Original" to "{danger()}"'),null)
 assert.equal(parseSourceLabelRequest('Change UI label in src/server/adminRoutes.ts from "Original" to "Updated"'),null)
})
