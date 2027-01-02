// Protected conversational turns are not dependency tasks. Only explicit,
// independently recognizable work requests may append a planned task.
export type ProtectedChatIntent={kind:'local';reply:string}|{kind:'status'}|{kind:'task'}
const greet='Hi! I’m Dojo. What would you like to work on in OurStudio?'
const capabilities='I can review the private dependency graph, show verified progress, and add a clearly requested improvement. Source changes only run through a verified, authorized workflow.'
const unclear='I haven’t added anything to the to-do list. Tell me what you would like to change in OurStudio, or ask for its current status.'
export function protectedChatIntent(text:string):ProtectedChatIntent{
 const raw=text.trim().replace(/\s+/g,' ').replace(/[?!.]+$/,'').trim()
 if(raw.toLowerCase()==='dojo'||/^(?:hi|hello|hey|good (?:morning|afternoon|evening))(?:[ ,]+(?:dojo|there))?(?:[ ,]+how are you)?$/i.test(raw))return {kind:'local',reply:greet}
 if(/^(?:thanks(?: you)?|thank you|okay|ok|got it|cool|great|yes|no|sounds good)(?:[ ,]+dojo)?$/i.test(raw))return {kind:'local',reply:'Understood. Let me know what you would like to work on next.'}
 const q=raw.replace(/^(?:(?:hey|hi|hello)\s+)?dojo[ ,!:]+/i,'').replace(/^(?:(?:please|(?:can|could|would|will) you|i (?:want|need) you to)\s+){1,2}/i,'').trim()
 if(/^(?:how are you|how is it going|how do you feel|are you there|are you ready|who are you|what are you|what can you do|what do you do|help|help me|tell me what you can do)$/i.test(q))return {kind:'local',reply:/^(?:how are you|how is it going|how do you feel|are you there|are you ready)$/i.test(q)?'I’m here and ready to work on OurStudio.':capabilities}
 const stateWords=/\b(?:status|queue|to-do|todo|tasks?|improve(?:ments?)?|ourstudio|graph|dependencies|working|doing|complete|completed|done|errors?|progress|compiler|hosting|release|platform|service connections|runtime|attention)\b/i
 if(/^(?:status|(?:platform|compiler|release|hosting|graph|task|queue|editor|planner|history|dojo runtime) status|service connections)$/i.test(q)||/^(?:what|how|where|why|when|which|who|show|list|tell|give|read|review|check|inspect|is|are|do|does|did|has|have)\b/i.test(q)&&stateWords.test(q))return {kind:'status'}
 if(/^(?:what|how|why|when|where|who|which|is|are|do|does|did|has|have|tell me|show me|explain)\b/i.test(q))return {kind:'local',reply:'I can answer questions about the current OurStudio dependency graph and verified platform progress. I don’t have a verified answer to that question yet.'}
 const action=/^(?:fix|repair|audit|improve|build|add|update|check|make|create|change|wire|connect|implement|test|teach|inspect|remove|train|learn|refactor|rename|move|sort|redesign|simplify|polish|review)\s+(.+)$/i.exec(q)
 if(action&&!/^(?:(?:the|this|that|a|an)\s+)?(?:it|this|that|everything|anything|something|all|please|now|more|stuff|thing|things|what|yes|no)$/i.test(action[1])&&!/^(?:it|this|that)(?: (?:now|please|better|good|great|work|working|right|again|look good|look better))?$/i.test(action[1])&&!/^(?:the |a |an )?(?:problem|issue|task|improvement)$/i.test(action[1])&&!/^(?:me )?(?:laugh|smile|a joke|a sandwich|coffee)$/i.test(action[1])&&action[1].length>=2)return {kind:'task'}
 return {kind:'local',reply:unclear}
}
export type GreetingStepInput={schema:'ourstudio.owner-greeting-step.v1';leaf:string;step:2|3|4;taskId:string;inputLeaf:string}
type Draft=import('./matrixGraphDraft').MatrixDraft;type User=import('firebase/auth').User
function greetingBinding(draft:Draft,leaf:string){const first=draft.records.find(r=>r.id===leaf),stage=Number(first?.checks.find(s=>s.startsWith('greeting-step:'))?.slice(14));if(![2,3,4].includes(stage))return null;let r=first;for(let step=stage;step>=2;step--){if(!r||!r.checks.includes('operation:ourstudio.owner-greeting-step.v1')||!r.checks.includes('greeting-step:'+step)||r.requires.length!==1)return null;r=draft.records.find(n=>n.id===r!.requires[0])}if(!r?.checks.includes('operation:ourstudio.owner-task-input.v1'))return null;return {step:stage as 2|3|4,inputLeaf:r.id}}
export function validGreetingStepInput(v:unknown,draft:Draft):v is GreetingStepInput{if(!v||typeof v!=='object'||Object.keys(v).sort().join(',')!=='inputLeaf,leaf,schema,step,taskId')return false;const i=v as GreetingStepInput,b=greetingBinding(draft,i.leaf);return i.schema==='ourstudio.owner-greeting-step.v1'&&/^task-[a-f0-9-]{36}$/.test(i.taskId)&&!!b&&b.step===i.step&&b.inputLeaf===i.inputLeaf}
export async function resolveGreetingStepInput(user:User,draft:Draft,leaf:string,current:()=>boolean){const b=greetingBinding(draft,leaf);if(!b)throw Error('Exact greeting dependency chain unavailable.');const q=await import('./firebaseOwnerAdminGraph'),p=await import('./privateAdminTaskPlanner'),queue=await q.readOwnerAdminGraph(user),signal=new AbortController().signal;let task:typeof queue.nodes[number]|undefined;for(const n of queue.nodes){if(!/^task-[a-f0-9-]{36}$/.test(n.id)||n.historical!==null||n.status==='verified')continue;if(!current())throw Error('Owner changed.');const receipt=await p.readOwnerTaskInputReceipt(queue,user.uid,n.id,current);if(receipt&&(await readGreetingCompletedLeaves(user,n.id,current,signal)).length===3)continue;task=n;break}if(!current()||!task||!await p.readOwnerTaskInputReceipt(queue,user.uid,task.id,current))throw Error('Original task input receipt is not ready.');return {schema:'ourstudio.owner-greeting-step.v1' as const,leaf,taskId:task.id,...b}}
export async function greetingStepEvidence(user:User,v:GreetingStepInput,current:()=>boolean,signal:AbortSignal,historicalWrapper?:{receipt:{receiptDigest:string};output:unknown}){const check=()=>{if(!current()||signal.aborted)throw Error('Owner scope changed.')};check();const q=await import('./firebaseOwnerAdminGraph'),p=await import('./privateAdminTaskPlanner'),queue=await q.readOwnerAdminGraph(user),first=await p.readOwnerTaskInputReceipt(queue,user.uid,v.taskId,current);check();if(!first||!p.verifyOwnerTaskInput(queue,first.result)||first.neoId===first.verifierId)throw Error('Verified original task input unavailable.');const task=queue.nodes.find(n=>n.id===v.taskId&&n.historical===null),leafId=v.taskId+'.'+v.step,leaf=queue.nodes.find(n=>n.id===leafId&&n.historical===null),expected=['Identify existing relevant graph branch and required owner inputs','Select an independently qualified execution recipe; no generic worker is admitted yet','Verify actual outcome and retain receipt only after a real execution'];if(!task||task.children.length!==4||task.children.some((id,i)=>id!==v.taskId+'.'+(i+1))||!leaf||leaf.label!==expected[v.step-2]||leaf.children.length||leaf.dependsOn.length!==1||leaf.dependsOn[0]!==v.taskId+'.'+(v.step-1))throw Error('Exact original dependency topology changed.');const route=protectedChatIntent(first.result.request);if(route.kind!=='local'||route.reply!==first.result.reply||first.result.affectedPrivateDependency!==null)throw Error('Existing conversation recipe did not match.');const base={schema:'ourstudio.owner-greeting-step-receipt.v1',taskId:v.taskId,leafId,step:v.step,inputReceipt:first.receiptDigest,branch:'protectedChatIntent:local-greeting',ownerInputs:[] as string[]};if(v.step===2)return base;const selected={...base,recipe:'ourstudio.owner-task-input.v1',neoId:first.neoId,verifierId:first.verifierId};if(v.step===3)return selected;
 const wrapped=historicalWrapper??await import('./graphOperationCatalog').then(catalog=>catalog.authoredGraphOperation(user,v.inputLeaf,{taskId:v.taskId},current,signal,'check'));if(!wrapped||JSON.stringify(wrapped.output)!==JSON.stringify(first))throw Error('Exact current task-input execution receipt unavailable.');const store=await import('./ownerDojoTranscript').then(m=>m.openOwnerDojoTranscript(user.uid,current,true));try{const rows=await store.load(),tag='Verified exact operation ourstudio.owner-task-input.v1 · '+wrapped.receipt.receiptDigest+'.';const matched=greetingDeliveryMatches(rows,tag,first.result.reply,v.taskId,v.inputLeaf);check();if(!matched)throw Error('Exact delivered reply not retained in owner conversation.');return {...selected,reply:first.result.reply,wrapperReceipt:wrapped.receipt.receiptDigest,transcriptDigest:await import('./releaseProtocol').then(m=>m.sha256(JSON.stringify([tag,first.result.reply,v.taskId])))}}finally{store.close()}}
export function greetingDeliveryMatches(rows:readonly {question:string;reply:string}[],tag:string,reply:string,taskId:string,inputLeaf:string){
 return rows.some((row,i)=>{
  if(row.reply!==tag||rows[i+1]?.reply!==reply)return false
  const q=rows.slice(0,i).reverse().find(r=>r.question)?.question
  if(q==='Repair executable graph '+inputLeaf)return true
  const branch=q?.match(/^Repair executable graph ([A-Za-z0-9_:-]{1,128})$/)
  if(branch&&rows[i-1]?.reply==='Verified branch task '+taskId+' · input '+inputLeaf+' · target '+branch[1]+'.')return true
  if(!q?.startsWith('Run graph operation: '))return false
  try{const x=JSON.parse(q.slice('Run graph operation: '.length));return x.leaf===inputLeaf&&x.input?.taskId===taskId}catch{return false}
 })
}
export async function readGreetingCompletedLeaves(user:User,taskId:string,current:()=>boolean,signal:AbortSignal){
 const alive=()=>current()&&!signal.aborted&&user.emailVerified,check=()=>{if(!alive())throw Error('Owner scope changed.')};check()
 if(!/^task-[a-f0-9-]{36}$/.test(taskId))return []
 const d=await import('./matrixGraphDraftStore').then(m=>m.openMatrixDraftStore(user.uid,alive,true))
 try{
  const draft=await d.read(),catalog=await import('./graphOperationCatalog'),done=new Set<string>()
  const candidates=draft.records.filter(r=>r.checks.includes('operation:ourstudio.owner-greeting-step.v1'))
  for(const record of candidates){
   check()
   try{const saved=await catalog.authoredGraphOperation(user,record.id,{taskId},alive,signal,'check'),result=saved?.output as {taskId?:string;leafId?:string;step?:number}|undefined
    if(result?.taskId===taskId&&[2,3,4].includes(result.step??0)&&result.leafId===taskId+'.'+result.step)done.add(result.leafId)
   }catch{check()}
  }
  if(done.size===3)return [...done]
  // Historical completion is read-only and task-specific, never current graph qualification.
  const [storage,protocol,m,g,p]=await Promise.all([import('idb'),import('./releaseProtocol'),import('./matrixGraphDraft'),import('./firebaseOwnerAdminGraph'),import('./privateAdminTaskPlanner')])
  const h=(v:unknown)=>protocol.sha256(JSON.stringify(v)),ownerScope=await protocol.sha256(user.uid),queue=await g.readOwnerAdminGraph(user),first=await p.readOwnerTaskInputReceipt(queue,user.uid,taskId,alive)
  check();if(!first||!p.verifyOwnerTaskInput(queue,first.result))return [...done]
  const finalLeaves=new Set(candidates.filter(r=>greetingBinding(draft,r.id)?.step===4).map(r=>r.id))
  if(!finalLeaves.size)return [...done]
  await import('./readOnlyHistoryDatabase').then(m=>m.requireExistingHistoryDatabase('ourstudio-reusable-graph-execution-v1'))
  const db=await storage.openDB('ourstudio-reusable-graph-execution-v1',1,{upgrade(_db,_old,_new,tx){void tx.done.catch(()=>{});tx.abort()}})
  try{
   const key:CryptoKey|undefined=await db.get('keys',ownerScope);check();if(!key)return [...done]
   type Receipt=import('./graphExecutionAdmission').ReusableGraphReceipt
   type Saved={receipt:Receipt;input:unknown;output:unknown}
   const decode=async(graphDigest:string,leaf:string,receiptDigest:string):Promise<Saved|null>=>{
    check();const row=await db.get('records',[ownerScope,graphDigest,leaf,receiptDigest]);if(!row)return null
    const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:new TextEncoder().encode(JSON.stringify([ownerScope,graphDigest,leaf]))},key,row.body);check()
    return JSON.parse(new TextDecoder().decode(bytes)) as Saved
   }
   const keys=await db.getAllKeys('records',IDBKeyRange.bound([ownerScope],[ownerScope,'\uffff']));check()
   for(const address of keys){
    check()
    if(!Array.isArray(address)||address.length!==4||address[0]!==ownerScope||typeof address[1]!=='string'||!/^[a-f0-9]{64}$/.test(address[1])||typeof address[2]!=='string'||!finalLeaves.has(address[2])||typeof address[3]!=='string'||!/^[a-f0-9]{64}$/.test(address[3]))continue
    const [,graphDigest,leaf,receiptDigest]=address
    try{
     const final=await decode(graphDigest,leaf,receiptDigest)
     if(!final||(final.input as {taskId?:unknown})?.taskId!==taskId||!Number.isSafeInteger(final.receipt?.revision))continue
     const archived=await d.readRevision(final.receipt.revision);check()
     if(!archived||await h(archived)!==graphDigest||greetingBinding(archived,leaf)?.step!==4)continue
     const verify=async(id:string,expected:string,seen=new Set<string>()):Promise<Saved|null>=>{
      if(seen.has(id)||seen.size>=4||!/^[a-f0-9]{64}$/.test(expected))return null
      const saved=await decode(graphDigest,id,expected);if(!saved)return null
      const r=saved.receipt,node=archived.records.find(n=>n.id===id);if(!r||!node||m.matrixScope(id,archived)!=='protected'||archived.records.some(n=>n.parent===id))return null
      const {receiptDigest:actual,...body}=r,ops=node.checks.filter(x=>x.startsWith('operation:')),task=(saved.input as {taskId?:unknown})?.taskId
      if(task!==taskId||ops.length!==1||ops[0]!=='operation:'+r.operationId||r.schema!=='ourstudio.reusable-graph-execution.v1'||r.ownerScope!==ownerScope||r.graphDigest!==graphDigest||r.revision!==archived.revision||r.leaf!==id||actual!==expected||actual!==await h(body)||r.inputDigest!==await h(saved.input)||r.outputDigest!==await h(saved.output)||!Array.isArray(r.prerequisites)||r.prerequisites.length!==node.requires.length)return null
      if(r.operationId==='ourstudio.owner-task-input.v1'){
       const input=saved.input as {schema?:unknown;taskId?:unknown}
       if(r.verifierId!=='ourstudio.owner-task-input-verifier.v1'||node.requires.length||Object.keys(input).sort().join(',')!=='schema,taskId'||input.schema!=='ourstudio.owner-task-input-request.v1'||JSON.stringify(saved.output)!==JSON.stringify(first))return null
       return saved
      }
      if(r.operationId!=='ourstudio.owner-greeting-step.v1'||r.verifierId!=='ourstudio.owner-greeting-step-verifier.v1'||!validGreetingStepInput(saved.input,archived)||saved.input.leaf!==id||node.requires.length!==1)return null
      const v=saved.input,next=new Set(seen).add(id),prior=await verify(node.requires[0],r.prerequisites[0],next)
      if(!prior)return null
      let wrapped:Saved|null=null
      if(v.step===4){
       const middle=await decode(graphDigest,node.requires[0],r.prerequisites[0]);if(!middle)return null
       const middleRecord=archived.records.find(n=>n.id===node.requires[0]),earlier=middleRecord&&await decode(graphDigest,middleRecord.requires[0],middle.receipt.prerequisites[0])
       const earlierRecord=middleRecord&&archived.records.find(n=>n.id===middleRecord.requires[0])
       if(!earlier||!earlierRecord||earlierRecord.requires[0]!==v.inputLeaf)return null
       wrapped=await verify(v.inputLeaf,earlier.receipt.prerequisites[0],next);if(!wrapped)return null
      }
      const output=await greetingStepEvidence(user,v,alive,signal,wrapped??undefined);check()
      return JSON.stringify(output)===JSON.stringify(saved.output)?saved:null
     }
     const verified=await verify(leaf,receiptDigest);check()
     if(verified&&(verified.input as GreetingStepInput).step===4){return [taskId+'.2',taskId+'.3',taskId+'.4']}
    }catch{check()}
   }
   return [...done]
  }finally{db.close()}
 }finally{d.close()}
}
