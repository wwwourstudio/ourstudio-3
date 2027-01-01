import assert from 'node:assert/strict'
import {test} from 'node:test'
import {protectedChatRollup,rollupPrompt,siteChatRollup} from '../src/chatHistoryRollup'
import type {Row} from '../src/components/AdminDojoPresentation'
import type {Message} from '../src/builderData'
import type {PrivateMemoryProjection} from '../src/privateChatMemory'
const row=(i:number):Row=>({question:'request '+i,reply:'response '+i,nodes:[]})
test('historical protected traces collapse together while pending worker, review and current entries remain visible',()=>{
 const rows=Array.from({length:75},(_,i)=>row(i)),trace={id:'source-region:src/App.tsx:0',kind:'leaf',state:'running',runId:'run-1',revision:'a'.repeat(40),at:100,speaker:'Neo',message:'Started'} as const
 rows[1].trace=trace; rows[2].trace={...trace,kind:'compile',id:'run',state:'verified',candidateDigest:'b'.repeat(64)}
 rows[5].trace={...trace,runId:'run-2'}; rows[5].question='';rows[6].graphReview={} as Row['graphReview']
 const r=protectedChatRollup(rows)!;assert(r.indices.has(1)&&r.indices.has(2));assert(!r.indices.has(4)&&!r.indices.has(5)&&!r.indices.has(6));assert(!r.indices.has(74));assert(r.read(2).evidence.includes('Source revision '+'a'.repeat(40)));assert(rollupPrompt([r.read(2)],'OurStudio').includes('Do not publish automatically.'));assert.equal(rows[5].reply,'response 5')
})
test('ordinary projection does not hide pending decisions or recent messages',()=>{
 const messages:Message[]=Array.from({length:90},(_,i)=>({prompt:'prompt '+i,reply:'reply '+i}));messages[1].planReview={status:'pending'} as Message['planReview'];messages[2].dependencyTimeline={state:'working',steps:['working']};const memory={artifact:{recent:{start:66},events:[],facts:[]}} as unknown as PrivateMemoryProjection
 const r=siteChatRollup(messages,memory)!;assert(r.indices.has(0)&&!r.indices.has(1)&&!r.indices.has(2)&&!r.indices.has(89));assert.equal(r.read(0).status,'Historical conversation · unverified');assert.equal(messages.length,90)
})
