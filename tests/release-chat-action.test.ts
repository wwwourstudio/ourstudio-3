import test from 'node:test'
import assert from 'node:assert/strict'
import {detectReleaseChatAction,validReleaseChatAction} from '../src/releaseChatAction'
test('exact release shortcuts only open review, do not match compound or selected edits',()=>{
 assert.equal(detectReleaseChatAction('Please publish my site!',false),'publish')
 assert.equal(detectReleaseChatAction('Buy a domain',false),'domain')
 assert.equal(detectReleaseChatAction('One-click setup',false),'setup')
 for(const text of ['Publish my site and buy domain for $20','what does publish mean','publish a competitor site','connect a domain then remove a site'])assert.equal(detectReleaseChatAction(text,false),null)
 assert.equal(detectReleaseChatAction('Publish',true),null)
 assert(validReleaseChatAction({kind:'publish',projectId:'a',versionIndex:2},'a',2))
 assert(!validReleaseChatAction({kind:'publish',projectId:'a',versionIndex:2},'b',2))
 assert(!validReleaseChatAction({kind:'publish',projectId:'a',versionIndex:2},'a',3))
})
