import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createHash} from 'node:crypto'
import {createAdminWorkQueue} from '../src/server/adminWorkQueue'
import {projectQueue,workerName} from '../src/components/adminWorkQueue/queuePresentation'
test('queue projection never converts imported plan history into worker execution, and keeps exact IDs/prerequisites after a verified structure check',async()=>{
 const bytes=Buffer.from(JSON.stringify({root:'root',nodes:[{id:'root',label:'Root',state:'L',children:['item'],dependsOn:['item']},{id:'item',label:'Historical item',state:'L',children:[],dependsOn:[]}]}))
 let saved:string|null=null
 const queue=createAdminWorkQueue(bytes,createHash('sha256').update(bytes).digest('hex'),{load:()=>saved,save:s=>saved=s})
 const graph=queue.read(),initial=projectQueue(graph,['root'],false,false),item=initial.by.get('item')!
 assert.equal(initial.state(item),'planned')
 assert.equal(initial.worker(item),'Planned (not dispatched)')
 assert.equal(initial.adapt(initial.by.get('root')!).children[0].id,'item')
 const timeline=initial.timelineStatus(graph)
 assert.equal(timeline.item.checked,false);assert.equal(timeline.item.workerObserved,false)
 assert.equal(timeline.item.neoId,item.workerId);assert.equal(timeline.item.workerAlias,workerName(item.workerId))
 const next=await queue.add('Check scoped editor')
 const completed=next.nodes.find(n=>n.receipt)!
 assert(completed);const visible=projectQueue(next,['root'],true,true),status=visible.timelineStatus(next)[completed.id]
 assert.equal(visible.stateLabel(completed),'Structure checked')
 assert.equal(status.receiptDigest,completed.receipt!.digest)
 assert.match(status.summary,/no source execution/)
 assert.deepEqual(visible.pathTo(visible.by.get(next.root)!,[next.root],completed.id)?.at(-1),completed.id)
})
