import assert from 'node:assert/strict'
import {test} from 'node:test'
import {admitProjectGraphAccess,assertProjectGraphAccess,projectGraphIdentity} from '../src/project-graph/identity'
import {emptyProjectGraph,applyProjectGraphCommand,validateProjectGraphDraft,resolveProjectGraphNode} from '../src/project-graph/draft'
import {parseMatrixGraphCommand,applyMatrixCommand,EMPTY_MATRIX_DRAFT,validateMatrixDraft} from '../src/matrixGraphDraft'
const proof=(projectId:string,ownerUid='fixture-owner',providerNamespace='fixture-db')=>({projectId,ownerUid,providerNamespace,revision:'a'.repeat(64)})
const create=(parent:string,name:string,requires:string[]=[])=>parseMatrixGraphCommand('Create graph: '+JSON.stringify({parent,graph:{name,requires}}))!
const edit=(target:string,label:string)=>parseMatrixGraphCommand('Edit node: '+JSON.stringify({target,patch:{label}}))!
test('project identities bind exact owner, provider and site root; no legacy root alias',async()=>{
 const a=await projectGraphIdentity(proof('proj-aaaa')),b=await projectGraphIdentity(proof('proj-bbbb')),other=await projectGraphIdentity(proof('proj-aaaa','other-owner')),provider=await projectGraphIdentity(proof('proj-aaaa','fixture-owner','other-db'))
 assert.deepEqual(a,await projectGraphIdentity(proof('proj-aaaa')))
 assert.equal(new Set([a,b,other,provider].map(s=>s.rootId)).size,4)
 assert.match(a.rootId,/^project-root:[a-f0-9]{64}$/)
 await assert.rejects(projectGraphIdentity(proof('ourstudio')))
 const x=applyProjectGraphCommand(emptyProjectGraph(a),a,create(a.rootId,'Content'))
 assert(validateProjectGraphDraft(x.draft,a));assert(!validateProjectGraphDraft(x.draft,b))
 assert.equal(resolveProjectGraphNode(x.draft,a,'Project graph / Content'),x.id)
 assert.throws(()=>applyProjectGraphCommand(x.draft,a,create(b.rootId,'Foreign')))
 assert.throws(()=>applyProjectGraphCommand(x.draft,a,create('design-1','Protected')))
 assert.throws(()=>applyProjectGraphCommand(x.draft,a,edit(a.rootId,'Root name')))
})
test('local graph references, sibling uniqueness, cycles, and exact identity are enforced',async()=>{
 const a=await projectGraphIdentity(proof('proj-aaaa')),b=await projectGraphIdentity(proof('proj-bbbb'))
 const x=applyProjectGraphCommand(emptyProjectGraph(a),a,create(a.rootId,'Content'))
 const y=applyProjectGraphCommand(x.draft,a,create(a.rootId,'Review',[x.id]))
 assert.equal(y.draft.records[1].requires[0],x.id)
 const z=applyProjectGraphCommand(y.draft,a,edit(x.id,'Edited'))
 assert.equal(z.draft.records[0].label,'Edited')
 assert.throws(()=>applyProjectGraphCommand(z.draft,a,create(a.rootId,'Review')))
 assert.throws(()=>applyProjectGraphCommand(z.draft,a,create(x.id,'Circular',[x.id])))
 const foreign=applyProjectGraphCommand(emptyProjectGraph(b),b,create(b.rootId,'Foreign'))
 assert.throws(()=>applyProjectGraphCommand(z.draft,a,create(a.rootId,'Cross project',[foreign.id])))
 const bad=structuredClone(z.draft);bad.records[0].parent=foreign.id
 assert(!validateProjectGraphDraft(bad,a))
 const legacy=applyMatrixCommand(EMPTY_MATRIX_DRAFT,parseMatrixGraphCommand('Add leaf Fixture under design-v2-10266')!)
 assert(validateMatrixDraft(legacy.draft));assert(!validateProjectGraphDraft(legacy.draft,a))
})
test('admission and revision revalidation refuse forged, revoked or wrong-project authority',async()=>{
 let current=true,live=proof('proj-aaaa')
 const port={current:()=>current,readProof:async()=>current?live:null}
 await assert.rejects(admitProjectGraphAccess(port,'proj-bbbb'))
 const access=await admitProjectGraphAccess(port,'proj-aaaa');assertProjectGraphAccess(access)
 assert.throws(()=>assertProjectGraphAccess({...access}))
 live={...live,revision:'b'.repeat(64)}
 await assert.rejects(access.revalidate())
 current=false;assert.throws(()=>assertProjectGraphAccess(access))
})
