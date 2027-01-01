import assert from 'node:assert/strict'
import {test} from 'node:test'
import {projectGraphIdentity} from '../src/project-graph/identity'
import {emptyProjectGraph,applyProjectGraphCommand,validateProjectGraphDraft} from '../src/project-graph/draft'
import {SITE_BLUEPRINT_CARDS,projectBlueprintCommand} from '../src/project-graph/blueprint'
import {GENERAL_CAPABILITIES} from '../src/generalDojoGraph'
import {original} from '../src/builderData'
const proof=(projectId:string)=>({projectId,ownerUid:'fixture-owner',providerNamespace:'fixture-db',revision:'a'.repeat(64)})
test('nine true direct cards with actual scope and only selected feature closure',async()=>{
 const a=await projectGraphIdentity(proof('alpha')),b=await projectGraphIdentity(proof('beta')),draft=emptyProjectGraph(a)
 const command=projectBlueprintCommand(draft,{...original,dojoIntent:{kind:'website',requested:['store'],installed:[],reviewIntent:false}})
 const x=applyProjectGraphCommand(draft,a,command)
 assert.equal(x.draft.revision,1)
 assert.deepEqual(x.draft.records.filter(r=>r.parent===a.rootId).map(r=>r.label),SITE_BLUEPRINT_CARDS)
 const selected=x.draft.records.find(r=>r.label==='Selected site features')!
 assert.deepEqual(x.draft.records.filter(r=>r.parent===selected.id).map(r=>r.label),['Catalog','Payments','Checkout','Store'])
 assert(validateProjectGraphDraft(x.draft,a));assert(!validateProjectGraphDraft(x.draft,b))
 assert.throws(()=>applyProjectGraphCommand(emptyProjectGraph(b),b,command))
 assert.throws(()=>applyProjectGraphCommand(x.draft,a,command))
 assert.throws(()=>applyProjectGraphCommand(x.draft,a,{kind:'create',parent:a.rootId,spec:{name:'Tenth card'}}))
 assert.throws(()=>applyProjectGraphCommand(x.draft,a,{kind:'edit',target:x.rootIds![0],patch:{label:'Project details'}}))
})
test('baseline only and full selected catalogue bounded; existing graphs preserved',async()=>{
 const a=await projectGraphIdentity(proof('alpha')),draft=emptyProjectGraph(a)
 const baseline=applyProjectGraphCommand(draft,a,projectBlueprintCommand(draft,{...original,dojoIntent:undefined}))
 assert.equal(baseline.draft.records.length,86)
 assert(!baseline.draft.records.some(r=>r.label==='Selected site features'))
 const all=applyProjectGraphCommand(draft,a,projectBlueprintCommand(draft,{...original,dojoIntent:{kind:'website',requested:GENERAL_CAPABILITIES.map(c=>c.id),installed:[],reviewIntent:false}}))
 assert(all.created<=199);assert(validateProjectGraphDraft(all.draft,a))
 const legacy=applyProjectGraphCommand(draft,a,{kind:'create',parent:a.rootId,spec:{name:'Existing owner graph'}})
 assert.throws(()=>projectBlueprintCommand(legacy.draft,original));assert.equal(legacy.draft.records[0].label,'Existing owner graph')
 console.log('BASELINE',baseline.created,'ALL SELECTED',all.created)
})
