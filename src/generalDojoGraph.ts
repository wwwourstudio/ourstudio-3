/** Axiom General Dojo v1. Pure, site-independent functional contract planner.
 * Language/model proposals are NOT authority, and no operation is executed here.
 * The caller supplies requested and installed capability IDs. Installed does not
 * imply verified; each leaf needs its own real receipt before it can execute. */
export const GENERAL_DOJO_VERSION = 'axiom.general-dojo.v1' as const
export type Requirement = { id: string; label: string; dependsOn: readonly string[]; state: 'declared'|'owner-input'|'unqualified'|'verified'; kind: 'decision'|'design'|'page'|'data'|'endpoint'|'control'|'release' }
/** Evidence is supplied only by the independent verifier, never by brief text or
 * a browser flag. Pure graph state does not grant publication authority. */
export type GeneralDojoEvidence={verifiedRequirements:readonly string[];release?:{authority:'server';phase:'compiled';ownerApproved:true;revisionDigest:string;expectedRevisionDigest:string;artifactDigest:string;provenanceDigest:string}}
export type Capability = { id: string; label: string; dependsOn: readonly string[]; pages: readonly string[]; records: readonly string[]; endpoints: readonly string[]; controls: readonly string[] }
export type GoalScope = { kind: 'website'|'app'; requested: string[]; installed: string[]; reviewIntent: boolean; excluded?: string[]; uncertain?: string[]; answers?: {id:string;decision:'include'|'exclude'}[] }
const c=(id:string,label:string,pages:string[],records:string[],endpoints:string[],controls:string[],dependsOn:string[]=[]):Capability=>({id,label,pages,records,endpoints,controls,dependsOn})
export const GENERAL_CAPABILITIES: readonly Capability[] = [
 c('gallery','Gallery',['Gallery'],['Images'],[],['Gallery images']),
 c('portfolio','Portfolio',['Portfolio'],['Projects'],[],['Portfolio projects']),
 c('services','Services',['Services'],['Services'],[],['Services']),
 c('catalog','Catalog',['Products','Categories','Product details'],['Products','Categories'],[],['Products','Categories']),
 c('checkout','Checkout',['Checkout'],['Checkout status'],['Checkout confirmation'],['Checkout settings'],['catalog','payments']),
 c('store','Store',['Cart','Order confirmation'],['Orders','Customers'],['Authoritative inventory','Order fulfillment'],['Orders','Customers'],['checkout']),
 c('booking','Booking',['Availability','Reservation'],['Availability','Reservations'],['Authoritative availability','Reservation confirmation'],['Availability','Reservations']),
 c('rentals','Rentals',['Rental listings','Rental details','Rental quote'],['Inventory','Rental terms','Quotes'],['Date availability','Quote or reservation'],['Rental inventory','Quotes'],['booking']),
 c('listings','Listings',['Listings','Listing details'],['Listings'],[],['Listings']),
 c('blog','Blog',['Articles','Article details'],['Posts','Categories'],[],['Posts','Categories']),
 c('newsletter','Newsletter',['Subscribe'],['Subscribers'],['Consent and subscription delivery'],['Subscribers']),
 c('pricing','Pricing',['Pricing'],['Plans'],[],['Plans']),
 c('faq','FAQ',['FAQ'],['Questions'],[],['Questions']),
 c('workspace','Application workspace',['Workspace'],['Application records'],['Application data and authorization'],['Application records']),
 c('sign-in','Visitor accounts',['Sign in','Account'],['Visitor account'],['Visitor authentication and authorization'],['Accounts']),
 c('contact-form','Contact form',['Contact'],['Messages'],['Authorized contact delivery'],['Messages']),
 c('payments','Payments',[],['Payment status'],['Authorized payment and verified receipt'],['Payment status']),
 c('subscriptions','Subscriptions',[],['Subscription state'],['Authorized subscription management'],['Subscriptions']),
 c('database','Connected data',[],['Application records'],['Owner-approved data source'],['Data connections']),
 c('ai-tool','AI tool',['Tool workspace'],['Tool settings','Accepted outputs'],['Qualified local inference or explicit provider permission'],['AI tool settings']),
 c('scene-3d','3D experience',['Interactive experience'],['3D assets'],[],['3D assets']),
 c('video','Video',['Video experience'],['Video clips'],[],['Video clips']),
]
const safeId=(x:unknown):x is string=>typeof x==='string'&&/^[a-z][a-z0-9-]{0,47}$/.test(x)
const safeLabel=(s:unknown):s is string=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=90&&!/[<>\x00-\x1f]/.test(s)
const unique=(a:readonly string[])=>new Set(a).size===a.length
const slug=(label:string)=>label.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
function catalogFor(catalog:readonly Capability[]){
 if(!Array.isArray(catalog)||catalog.length>128)throw Error('Invalid capability registry')
 const map=new Map<string,Capability>()
 for(const r of catalog){
  if(!r||!safeId(r.id)||!safeLabel(r.label)||map.has(r.id)||!Array.isArray(r.dependsOn)||!r.dependsOn.every(safeId)||!unique(r.dependsOn))throw Error('Invalid capability declaration')
  for(const a of [r.pages,r.records,r.endpoints,r.controls])if(!Array.isArray(a)||a.length>32||!a.every(safeLabel)||a.some(x=>!slug(x))||!unique(a.map(slug)))throw Error('Invalid requirement declaration')
  map.set(r.id,r)
 }
 const done=new Set<string>(),busy=new Set<string>()
 const visit=(id:string)=>{if(done.has(id))return;if(busy.has(id)||!map.has(id))throw Error('Invalid capability dependency');busy.add(id);map.get(id)!.dependsOn.forEach(visit);busy.delete(id);done.add(id)}
 for(const id of map.keys())visit(id)
 return map
}
export function compileGeneralDojo(scope:GoalScope,catalog:readonly Capability[]=GENERAL_CAPABILITIES,evidence?:GeneralDojoEvidence):{version:typeof GENERAL_DOJO_VERSION; nodes:Requirement[]; capabilities:string[]; dashboardControls:string[]; releaseReady:boolean}{
 const map=catalogFor(catalog)
 if(!scope||!['website','app'].includes(scope.kind)||typeof scope.reviewIntent!=='boolean'||!Array.isArray(scope.requested)||!Array.isArray(scope.installed))throw Error('Invalid Dojo scope')
 for(const a of [scope.requested,scope.installed,scope.excluded??[],scope.uncertain??[]])if(a.length>64||!a.every(id=>safeId(id)&&map.has(id))||!unique(a))throw Error('Unknown or duplicate capability')
 const excluded=new Set(scope.excluded??[]),uncertain=new Set(scope.uncertain??[])
 if([...excluded].some(id=>scope.requested.includes(id)||uncertain.has(id))||[...uncertain].some(id=>scope.requested.includes(id)))throw Error('Contradictory explicit intent decisions')
 const answers=new Map<string,'include'|'exclude'>()
 if(scope.answers!==undefined){if(!Array.isArray(scope.answers)||scope.answers.length>64)throw Error('Invalid owner answers')
  for(const a of scope.answers){if(!a||!safeId(a.id)||answers.has(a.id)||!(a.decision==='include'&&scope.requested.includes(a.id)||a.decision==='exclude'&&excluded.has(a.id)))throw Error('Owner answer does not match current signed intent');answers.set(a.id,a.decision)}
 }
 const active=new Set<string>(),installed=new Set(scope.installed)
 const visit=(id:string)=>{if(active.has(id))return;map.get(id)!.dependsOn.forEach(visit);active.add(id)}
 ;[...scope.requested,...scope.installed].sort().forEach(visit)
 const nodes:Requirement[]=[],seen=new Set<string>(),verified=new Set(evidence?.verifiedRequirements??[])
 if(verified.size>2048||[...verified].some(id=>typeof id!=='string'||id.length>160||id==='release'))throw Error('Invalid requirement evidence identity')
 function n(id:string,label:string,kind:Requirement['kind'],state:Requirement['state'],dependsOn:string[]=[]){
  if(seen.has(id)||dependsOn.some(d=>!seen.has(d))||!unique(dependsOn)||nodes.length>=2048)throw Error('Invalid requirement order or size')
  seen.add(id);const canVerify=verified.has(id)&&!(id==='brief'&&scope.reviewIntent)&&!id.startsWith('intent:ask:')&&!id.startsWith('pending:')&&!(id.startsWith('intent:exclude:')&&state==='owner-input');nodes.push({id,label,kind,state:canVerify?'verified':state,dependsOn})
 }
 n('brief','Project brief','decision',scope.reviewIntent?'owner-input':'declared')
 const decisionFor=new Map<string,string>()
 for(const id of [...excluded].sort()){
  const node='intent:exclude:'+id;n(node,'− '+map.get(id)!.label+(active.has(id)?' · conflicts with required prerequisite':answers.has(id)?' · owner answered no':' · explicitly excluded'),'decision',active.has(id)?'owner-input':'declared',['brief']);decisionFor.set(id,node)
 }
 for(const id of [...uncertain].sort()){const node='intent:ask:'+id;n(node,'? '+map.get(id)!.label+' · confirm with owner','decision','owner-input',['brief']);decisionFor.set(id,node)}
 for(const id of scope.requested.slice().sort()){const node='intent:include:'+id;n(node,'+ '+map.get(id)!.label+(answers.has(id)?' · owner answered yes':' · explicitly requested'),'decision','declared',['brief']);decisionFor.set(id,node)}
 // The decision (including the answered question) is a prerequisite of
 // every descendant recipe, not merely a note displayed alongside the graph.
 for(const id of active)if(!decisionFor.has(id)){const node='intent:required:'+id;n(node,map.get(id)!.label+' · required by a requested feature','decision','declared',['brief']);decisionFor.set(id,node)}
 for(const id of [...uncertain].sort())if(!active.has(id))n('pending:'+id,map.get(id)!.label+' · waits for owner answer','design','unqualified',[decisionFor.get(id)!])

 n('brand','Brand palette and visual direction','design','owner-input',['brief'])
 n('identity','Public identity','decision','owner-input',['brief'])
 n('contact','Public contact','decision','owner-input',['identity'])
 n('shell','Custom site structure and navigation','design','declared',['brand','identity'])
 n('home','Home or app entry','page','declared',['shell'])
 n('owner-auth','Owner dashboard authentication and roles','endpoint','unqualified',['identity'])
 n('owner-data','Owner-controlled operational data','endpoint','unqualified',['owner-auth'])
 n('dashboard-content','Content management','control','unqualified',['owner-auth','owner-data','home'])
 n('dashboard-analytics','Site analytics and usage','control','unqualified',['owner-auth','owner-data'])
 const controlIds=['dashboard-content','dashboard-analytics'],branches:string[]=[]
 for(const id of active){
  const r=map.get(id)!,base='feature:'+id, prereqs=r.dependsOn.map(d=>'feature:'+d), decision=decisionFor.get(id)!
  const leaves:string[]=[]
  for(const label of r.records){const key=base+':data:'+slug(label);n(key,label,'data','owner-input',['brief','owner-data',decision,...prereqs]);leaves.push(key)}
  for(const label of r.endpoints){const key=base+':endpoint:'+slug(label);n(key,label,'endpoint','unqualified',['owner-data',decision,...prereqs,...leaves.filter(x=>x.includes(':data:'))]);leaves.push(key)}
  for(const label of r.pages){const key=base+':page:'+slug(label);n(key,label,'page','declared',['shell',decision,...prereqs,...leaves.filter(x=>!x.includes(':page:'))]);leaves.push(key)}
  n(base,r.label+(installed.has(id)?' · installed, not qualified':' · planned'),'design','unqualified',['shell',decision,...prereqs,...leaves]);branches.push(base)
  for(const label of r.controls){const key='dashboard:'+id+':'+slug(label);n(key,label+(installed.has(id)?' · installed capability':' · planned capability'),'control','unqualified',['owner-auth','owner-data',base]);controlIds.push(key)}
 }
 n('dashboard','Owner dashboard','page','unqualified',['owner-auth','owner-data',...controlIds])
 n('responsive','Responsive geometry of rendered pages','design','unqualified',['home',...nodes.filter(node=>node.id.includes(':page:')).map(node=>node.id)])
 const proof=evidence?.release,hex=(x:unknown)=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
 const releaseReady=Boolean(proof?.authority==='server'&&proof.phase==='compiled'&&proof.ownerApproved===true&&hex(proof.revisionDigest)&&proof.revisionDigest===proof.expectedRevisionDigest&&hex(proof.artifactDigest)&&hex(proof.provenanceDigest)&&!scope.reviewIntent&&nodes.every(node=>node.state==='verified'))
 n('release','Owner-approved independent publication','release',releaseReady?'verified':'unqualified',['contact','responsive','dashboard',...branches])
 if([...verified].some(id=>!seen.has(id)))throw Error('Unknown requirement receipt identity')
 return {version:GENERAL_DOJO_VERSION,nodes,capabilities:[...active],dashboardControls:controlIds,releaseReady}
}
/** A direct prerequisite removal is refused, not silently cascaded.
 * Actual deletion of installed content is NOT performed by this pure graph. */
export function planCapabilityRemoval(scope:GoalScope,id:string,catalog:readonly Capability[]=GENERAL_CAPABILITIES){
 const current=compileGeneralDojo(scope,catalog)
 if(!current.capabilities.includes(id)&&!scope.uncertain?.includes(id))throw Error('Capability not present')
 const next={...scope,requested:scope.requested.filter(x=>x!==id),installed:scope.installed.filter(x=>x!==id),...(scope.excluded||scope.uncertain||scope.answers?{excluded:[...new Set([...(scope.excluded??[]),id])],uncertain:(scope.uncertain??[]).filter(x=>x!==id),answers:[...(scope.answers??[]).filter(x=>x.id!==id),{id,decision:'exclude' as const}]}:{})}
 const after=compileGeneralDojo(next,catalog)
 if(after.capabilities.includes(id))return {allowed:false as const,reason:'Required by another active capability.',scope}
 return {allowed:true as const,scope:next,removed:current.nodes.filter(n=>!after.nodes.some(a=>a.id===n.id)).map(n=>n.id)}
}
