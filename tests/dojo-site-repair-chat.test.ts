import test from 'node:test'
import assert from 'node:assert/strict'
import {siteRepairChatIntent} from '../src/dojoQuality'
import {normalizeDojoAddress} from '../src/dojoEvidenceQuestion'

test('whole site repair requests resolve without a typed element or model',()=>{
 for(const prompt of ['Fix the site','Fix this website','Fix my site','Hey Dojo, fix those errors.','Check & Fix','Check and fix','Can you check and fix the whole site?','Review this site and fix all eligible issues','Repair all remaining errors','Resolve any problems on this site','Please fix all issues with my website','Review this site for incomplete content and layout issues and fix all eligible issues','Fix everything','Please fix the current draft.']){
  // The bounded grammar accepts whole-site synonyms; it must not invent a text edit.
  assert.equal(siteRepairChatIntent(normalizeDojoAddress(prompt)),'repair',prompt)
 }
})
test('review-only is read-only and unrelated exact edits, negation and mixed destructive requests are excluded',()=>{
 for(const prompt of ['Review this site for incomplete content and layout issues','Review for incomplete content and layout','Could you check my website?','Make this better','What is wrong with my website?'])assert.equal(siteRepairChatIntent(prompt),'audit',prompt)
 for(const prompt of ['Do not fix the site','Review and publish the site','Fix the site and delete the dashboard','Fix my contact page','Fix the selected element','Fix the font size','Change headline to "fix the site"','Build a new website','Fix this','Can you fix this page?','Add FAQ','Fix the website except the home page'])assert.equal(siteRepairChatIntent(prompt),null,prompt)
})
