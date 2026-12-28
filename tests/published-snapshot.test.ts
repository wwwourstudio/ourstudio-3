import { test } from 'node:test'
import assert from 'node:assert/strict'
import { matchesPublishedSnapshot } from '../src/publishedSnapshot'
const expected = {ownerId:'owner',slug:'site-v2',title:'Sample',versionLabel:'V2',siteState:{title:'Sample',content:['a','b'],style:{color:'#123',size:12}}}
test('only exact readback qualifies, ignoring object key order and server timestamps',()=>{
  assert(matchesPublishedSnapshot({...expected,siteState:{style:{size:12,color:'#123'},content:['a','b'],title:'Sample'},updatedAt:'fixture timestamp'},expected))
})
test('missing or different owner, route, title and version fail closed',()=>{
  assert(!matchesPublishedSnapshot(undefined,expected))
  for (const key of ['ownerId','slug','title','versionLabel'] as const) assert(!matchesPublishedSnapshot({...expected,[key]:'different'},expected))
})
test('stale or corrupted snapshot cannot qualify',()=>{
  assert(!matchesPublishedSnapshot({...expected,siteState:{...expected.siteState,title:'stale'}},expected))
  assert(!matchesPublishedSnapshot({...expected,siteState:{...expected.siteState,content:['b','a']}},expected))
  assert(!matchesPublishedSnapshot({...expected,siteState:undefined},expected))
})
