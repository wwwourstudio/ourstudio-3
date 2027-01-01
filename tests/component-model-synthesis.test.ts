import test from 'node:test'
import assert from 'node:assert/strict'
import {validComponentModelGoal,validComponentModelIntent,verifyComponentModelOutput,expectedComponentModel,type ComponentModelGoal} from '../src/componentModelSynthesis'
import {parseNewModuleCommand} from '../src/sourceModuleCreation'
const goal:ComponentModelGoal={schema:'ourstudio.component-model-goal.v1',name:'ReleaseSummaryCard',heading:'Release summary',rows:[
 {kind:'text',id:'name',field:'title',label:'Name',fallback:'Untitled'},
 {kind:'count',id:'issues',field:'issues',label:'Issues',fallback:'Unknown'},
 {kind:'state',id:'ready',field:'verified',label:'Ready',whenTrue:'Verified',whenFalse:'Pending'},
 {kind:'text',id:'duplicateTitle',field:'title',label:'Title again',fallback:'No title'}]}
const intent={goal,importerId:'source-region:src/components/Existing.ts:0'}
test('typed synthesis command admits novel compositions, exact source only, and no caller code',()=>{
 assert(validComponentModelIntent(intent));assert.deepEqual(parseNewModuleCommand('Synthesize component module: '+JSON.stringify(intent)),{kind:'synthesize',intent})
 const expected=expectedComponentModel(goal);assert(verifyComponentModelOutput(goal,expected));assert.equal(expected.path,'src/components/ReleaseSummaryCard.ts')
 assert.equal(expected.content.match(/  "title": string/g)?.length,1)
 assert(expected.content.includes('export type ReleaseSummaryCardModel'));assert(expected.content.includes('): ReleaseSummaryCardModel'))
 assert(expected.content.includes('Number.isSafeInteger(input["issues"])'))
 assert(expected.content.includes('input["verified"] ? "Verified" : "Pending"'))
 assert(!verifyComponentModelOutput(goal,{...expected,content:expected.content+'fetch("https://outside.invalid")'}))
 assert(!verifyComponentModelOutput(goal,{...expected,path:'src/components/Other.ts'}))
 assert(!validComponentModelGoal({...goal,code:'arbitrary code'}));assert(!validComponentModelGoal({...goal,name:'SecurityBypass'}))
 assert(!validComponentModelGoal({...goal,rows:[{...goal.rows[0],field:'constructor'}]}))
 assert(!validComponentModelGoal({...goal,rows:[...goal.rows,{...goal.rows[1],id:'another',field:'title'}]}))
 assert(!validComponentModelGoal({...goal,rows:[{...goal.rows[0],id:'a'},{...goal.rows[1],id:'A'}]}))
 assert(!validComponentModelGoal({...goal,rows:[{...goal.rows[0],label:'unsafe\nline'}]}))
 assert(!validComponentModelIntent({...intent,importerId:'source-region:src/components/Existing.ts:12'}));assert(!validComponentModelIntent({...intent,importerId:'source-region:src/components/AuthModal.tsx:0'}))
 assert.deepEqual(parseNewModuleCommand('Synthesize component module: {"content":"arbitrary"}'),{kind:'invalid'})
})
