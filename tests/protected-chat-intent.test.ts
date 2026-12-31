import test from 'node:test'
import assert from 'node:assert/strict'
import {protectedChatIntent} from '../src/protectedChatIntent'
test('greetings and conversational input never admit a graph task',()=>{
 for(const text of ['hi dojo','Hello, Dojo!','Hey Dojo','Good evening Dojo','Hi Dojo, how are you?','How are you?','What can you do?','Thank you','OK','yes','No','Can you help me?','Can you do that?','I am confused','Nothing is working','What is the weather?','Fix it','Make it better','Fix this now','Fix the problem','Add a task','Make me laugh','Delete every project','Do not update the site']){
  const result=protectedChatIntent(text);assert.equal(result.kind,'local',text);assert(result.kind==='local'&&result.reply.length>0)
 }
})
test('status questions stay read-only; explicit work remains a planned task',()=>{
 for(const text of ['Platform status','Check platform status','What are you working on?','What are you doing?','How many tasks are done?','Show dependency graph','Review the dependency graph','What should we improve in OurStudio?','List errors','How is the platform doing?'])assert.equal(protectedChatIntent(text).kind,'status',text)
 for(const text of ['Add private task via Dojo','Fix the account form','Can you build a training graph?','Please update the publish panel','Dojo, improve the chat composer','Change UI label in src/components/Fixture.tsx from "Original label" to "Updated label"','Train using existing square lens recipe','I need you to implement the backup-email field'])assert.equal(protectedChatIntent(text).kind,'task',text)
})
