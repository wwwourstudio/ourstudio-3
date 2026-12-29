import test from 'node:test'
import assert from 'node:assert/strict'
import { original, type Message } from '../src/builderData'
import { assistantPlainText, exactRewindVersion, messageTiming, reuseMessagePrompt, timestampAppendedMessages } from '../src/chatMessageActions'
const old:Message={prompt:'Previous task',reply:'Recorded response',todo:{steps:[],thoughts:[],durationMs:90000}}
test('timestamp only real newly appended turns, not imports or edits; legacy durations omit',()=>{
 const now=Date.now()
 const changed={...old,reply:'Edited reply'}
 const next=timestampAppendedMessages([old],[changed,{prompt:'New',reply:'Result',processingElapsedMs:1350}],now)
 assert.equal(next[0].recordedAtMs,undefined)
 assert.equal(next[1].recordedAtMs,now)
 assert.deepEqual(messageTiming(old,now),{relative:undefined,processing:undefined})
 assert.deepEqual(messageTiming(next[1],now+130000),{relative:'2m ago',processing:'1.4 s'})
 assert.equal(timestampAppendedMessages(next,[...next],now+1000)[1].recordedAtMs,now)
 assert.deepEqual(messageTiming({...old,recordedAtMs:now+10000,processingElapsedMs:-4},now),{relative:undefined,processing:undefined})
})
test('copy and reuse plain recorded text only with no speculative claims',()=>{
 assert.equal(assistantPlainText(old),'Recorded response')
 const reuse=reuseMessagePrompt(old)
 assert(reuse.includes('Previous task'));assert(reuse.includes('Recorded response'));assert(reuse.includes('current site'));assert(!reuse.includes('90000'))
})
test('rewind only exact retained revision; no message-index fallback and mismatched snapshot refused',()=>{
 const first={site:structuredClone(original),label:'First'}
 const second={site:{...structuredClone(original),title:'Second'},label:'Second'}
 assert.equal(exactRewindVersion(old,[first,second]),null)
 assert.equal(exactRewindVersion({...old,versionIndex:1,siteSnapshot:first.site},[first,second]),0)
 assert.equal(exactRewindVersion({...old,versionIndex:300},[first,second]),null)
 assert.equal(exactRewindVersion({...old,versionIndex:0,siteSnapshot:{...first.site,title:'Missing'}},[first,second]),null)
 assert.equal(exactRewindVersion({...old,versionIndex:1},[first,second]),1)
})
