import assert from 'node:assert/strict'
import test from 'node:test'
import {normalizeSite,original} from '../src/builderData'
import {createBuilderEditBrief,resolveBuilderEditBrief} from '../src/builderEditBrief'
import {isGraphPairRequest} from '../src/dojoGraphPair'
test('plain English builder brief preserves exact intent and refuses altered or stale context',()=>{
 const site=normalizeSite(structuredClone(original)),draft=createBuilderEditBrief('Make the headline blue',site,[]);assert(draft);assert.match(draft.text,/^Make the headline blue\. Focus on (?:the hero headline on )?the homepage\./i);assert.doesNotMatch(draft.text,/Edit requirements:|\[hero-title\]|#0000ff|dependency graph/);assert.deepEqual(resolveBuilderEditBrief(draft.text,site,[],draft),{text:'Make the headline blue'});assert(resolveBuilderEditBrief(draft.text+' Remove all pages.',site,[],draft).reason);assert(resolveBuilderEditBrief(draft.text,site,[],draft,false).reason);const page=site.pages?.find(p=>p.id!=='home');assert(page);assert(resolveBuilderEditBrief(draft.text,{...site,activePageId:page.id,sections:page.sections},[],draft).reason);assert.deepEqual(resolveBuilderEditBrief('Make the headline red',site,[],draft),{text:'Make the headline red'});assert(resolveBuilderEditBrief('Make the headline blue\n\nEdit requirements: Work on Home (home).',site,[]).reason)
})

test('site quality Enhance makes only actual current-page checks readable and keeps site-wide review intent',()=>{
 const site=normalizeSite({...structuredClone(original),journeys:[],textOverrides:{...original.textOverrides,'hero-title':''}});const draft=createBuilderEditBrief('Review this site for incomplete content and layout issues',site,[]);assert(draft);assert.match(draft.text,/starting with the homepage/i);assert.match(draft.text,/empty cards/);assert.match(draft.text,/missing copy/);assert.doesNotMatch(draft.text,/EMPTY_CARDS|EMPTY_COPY|TEXT_CONTRAST_UNVERIFIED|Edit requirements|\(home\)/);assert.equal(draft.original,'Review this site for incomplete content and layout issues');assert.deepEqual(resolveBuilderEditBrief(draft.text,site,[],draft),{text:draft.original});const healthy=normalizeSite(structuredClone(original));assert.doesNotMatch(createBuilderEditBrief(draft.original,healthy,[])!.text,/empty cards|missing copy/)
})

test('only explicit A/B comparisons dispatch a pair, not install or delete commands',()=>{for(const prompt of ['A/B AI Builder','Compare two site accent colors','Compare selected element style options'])assert(isGraphPairRequest(prompt));for(const prompt of ['Delete option B','Build a website','Change color to blue'])assert(!isGraphPairRequest(prompt))})
