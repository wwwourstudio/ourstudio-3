import { canonicalJson, sha256 } from './releaseProtocol'

/** A planning-only contract. No SDK, credentials, network access, or production
 * executor is included. Only a future trusted server adapter may qualify real
 * provider grants, cost constraints, operations and receipts. */
export type Scope={ownerId:string;studioProjectId:string;revisionDigest:string}
export type GitHubSelection={kind:'github';accountId:string;accountLogin:string;accountKind:'personal'|'organization';repositoryName:string;visibility:'private';initialize:'empty'}
export type FirestoreSelection={kind:'firestore';cloudProjectId:string;cloudProjectNumber:string;databaseId:string;locationId:string;edition:'standard';mode:'native';rulesDigest:string;dataPolicy:'deny-all-until-qualified'}
export type Selection=GitHubSelection|FirestoreSelection
export type ProvisioningRequest={scope:Scope;selection:Partial<GitHubSelection>|Partial<FirestoreSelection>;costConfirmation?:{quoteId:string;acknowledged:true;billingImpact:'no-new-purchase'|'usage-based';expiresAt:number}}
export type TrustedFixtureGrant={scope:Scope;provider:Selection['kind'];accountId:string;grantId:string;expiresAt:number;capabilities:readonly string[];allowedLocations?:readonly string[];qualifiedRulesDigest?:string;costQuote?:{quoteId:string;billingImpact:'no-new-purchase'|'usage-based';selectionDigest:string;expiresAt:number}}
export type LeafId='scope'|'inputs'|'grant'|'cost'|'policy'|'approval'|'lookup'|'firebase-link'|'create'|'rules'|'readback'
export type GraphLeaf={id:LeafId;label:string;dependsOn:readonly LeafId[];status:'waiting'|'satisfied'|'blocked';question?:string}
export type Review={mode:'not-connected'|'fixture-only';scope:Scope;selection?:Selection;approvalKey?:string;leaves:GraphLeaf[];questions:string[];ready:boolean;expiresAt?:number;reason?:string}
const id=/^[A-Za-z0-9_-]{1,128}$/, hex=/^[a-f0-9]{64}$/, digits=/^[1-9][0-9]{0,19}$/, repo=/^[A-Za-z0-9._-]{1,100}$/, region=/^[a-z][a-z0-9-]{1,40}$/, cloudProject=/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/
const databaseId=(s:unknown)=>typeof s==='string'&&(s==='(default)'||(/^[a-z][a-z0-9-]{2,61}[a-z0-9]$/.test(s)&&!(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i).test(s)))
const sameScope=(a:Scope,b:Scope)=>a.ownerId===b.ownerId&&a.studioProjectId===b.studioProjectId&&a.revisionDigest===b.revisionDigest
const validScope=(s:Scope)=>id.test(s.ownerId)&&id.test(s.studioProjectId)&&hex.test(s.revisionDigest)
const verifiedGrant=(g:TrustedFixtureGrant|undefined,r:ProvisioningRequest,now:number)=>Boolean(g&&sameScope(g.scope,r.scope)&&g.provider===r.selection.kind&&g.expiresAt>now&&id.test(g.grantId))

export async function reviewProvisioning(request:ProvisioningRequest,now:number,fixtureGrant?:TrustedFixtureGrant):Promise<Review>{
  const questions:string[]=[];const leaves:GraphLeaf[]=[]
  const node=(leaf:LeafId,label:string,dependsOn:LeafId[],valid:boolean,question?:string)=>{const status=valid?'satisfied':question?'blocked':'waiting';leaves.push({id:leaf,label,dependsOn,status,...(question&&!valid?{question}:{})});if(question&&!valid)questions.push(question)}
  const scopeOk=validScope(request.scope);node('scope','Exact owner and saved revision',[],scopeOk,'Choose a verified account and saved project revision.')
  const s=request.selection;let selection:Selection|undefined
  if(s.kind==='github'){
    if(!s.accountId||!digits.test(s.accountId)||!s.accountLogin||!/^[A-Za-z0-9-]{1,39}$/.test(s.accountLogin)||!['personal','organization'].includes(s.accountKind??''))questions.push('Which approved GitHub account or organization will own this repository?')
    if(!s.repositoryName||!repo.test(s.repositoryName)||['.','..'].includes(s.repositoryName))questions.push('What should the repository be named?')
    if(s.visibility!=='private')questions.push('Confirm a private repository. Public repositories are not part of this setup.')
    if(s.initialize!=='empty')questions.push('Confirm an empty repository. Initial source publication is a separate approved release.')
    if(questions.length===Number(!scopeOk))selection={kind:'github',accountId:s.accountId!,accountLogin:s.accountLogin!,accountKind:s.accountKind!,repositoryName:s.repositoryName!,visibility:'private',initialize:'empty'}
  }else if(s.kind==='firestore'){
    if(!s.cloudProjectId||!cloudProject.test(s.cloudProjectId)||!s.cloudProjectNumber||!digits.test(s.cloudProjectNumber))questions.push('Which existing customer-owned Google Cloud project should hold this database?')
    if(!databaseId(s.databaseId))questions.push('Choose the exact database ID.')
    if(!s.locationId||!region.test(s.locationId))questions.push('Choose the database location, considering latency and data residency.')
    if(s.edition!=='standard'||s.mode!=='native')questions.push('Confirm supported Standard edition and Firestore Native mode.')
    if(s.dataPolicy!=='deny-all-until-qualified'||!s.rulesDigest||!hex.test(s.rulesDigest))questions.push('Choose an independently qualified deny-all-until-ready access policy and exact rules revision.')
    if(questions.length===Number(!scopeOk))selection={kind:'firestore',cloudProjectId:s.cloudProjectId!,cloudProjectNumber:s.cloudProjectNumber!,databaseId:s.databaseId!,locationId:s.locationId!,edition:'standard',mode:'native',rulesDigest:s.rulesDigest!,dataPolicy:'deny-all-until-qualified'}
  }else questions.push('Choose GitHub repository setup or Firestore database setup.')
  node('inputs','Required configuration',['scope'],Boolean(selection),'Complete the required configuration.')
  const baseGrant=verifiedGrant(fixtureGrant,request,now)
  const grantOk=Boolean(baseGrant&&selection&&fixtureGrant&&fixtureGrant.accountId===(selection.kind==='github'?selection.accountId:selection.cloudProjectNumber)&&
    (selection.kind==='github'?fixtureGrant.capabilities.includes('repository-create-private')&&fixtureGrant.capabilities.includes('metadata-read'):
      ['firebase-project-read','firebase-link-existing-project','database-create','database-read','rules-deploy','rules-read'].every(cap=>fixtureGrant.capabilities.includes(cap))))
  node('grant','Provider-specific authorization',['scope','inputs'],grantOk,'Authorize the exact customer-owned provider target. Account sign-in alone is not a provisioning grant.')
  const cost=request.costConfirmation
  const quote=fixtureGrant?.costQuote
  const selectionDigest=selection?await sha256(canonicalJson(selection)):undefined
  const costOk=Boolean(cost?.acknowledged&&id.test(cost.quoteId)&&cost.expiresAt>now&&quote&&quote.quoteId===cost.quoteId&&quote.billingImpact===cost.billingImpact&&quote.selectionDigest===selectionDigest&&quote.expiresAt===cost.expiresAt&&(selection?.kind==='firestore'?cost.billingImpact==='usage-based':cost.billingImpact==='no-new-purchase'))
  node('cost','Cost and billing acknowledgement',['inputs','grant'],costOk,'Confirm the reviewed cost and billing implications. No free or regional defaults are assumed.')
  const policyOk=Boolean(selection&&(selection.kind==='github'||(grantOk&&fixtureGrant?.allowedLocations?.includes(selection.locationId)&&fixtureGrant.qualifiedRulesDigest===selection.rulesDigest)))
  node('policy','Private access and exact region policy',['inputs','grant'],policyOk,selection?.kind==='firestore'?'Confirm provider-supported location and independently qualified rules.':'Confirm a private repository.')
  const ready=Boolean(scopeOk&&selection&&grantOk&&costOk&&policyOk)
  const approvalKey=ready?await sha256(canonicalJson({schema:'provisioning-review-v1',scope:{ownerId:request.scope.ownerId,studioProjectId:request.scope.studioProjectId,revisionDigest:request.scope.revisionDigest},selection,grantId:fixtureGrant!.grantId,grantExpiry:fixtureGrant!.expiresAt,cost:{quoteId:cost!.quoteId,billingImpact:cost!.billingImpact,expiresAt:cost!.expiresAt}})):undefined
  node('approval','Owner approves exact setup',['scope','inputs','grant','cost','policy'],false)
  node('lookup','Inspect exact target before creation',['approval'],false)
  if(s.kind==='firestore')node('firebase-link','Verify Firebase on existing cloud project',['lookup'],false)
  node('create',s.kind==='github'?'Create private repository':'Create database',['lookup',...(s.kind==='firestore'?['firebase-link' as const]:[])],false)
  if(s.kind==='firestore')node('rules','Deploy qualified access rules',['create'],false)
  node('readback','Independent exact provider readback',s.kind==='firestore'?['create','rules']:['create'],false)
  return {mode:fixtureGrant?'fixture-only':'not-connected',scope:{ownerId:request.scope.ownerId,studioProjectId:request.scope.studioProjectId,revisionDigest:request.scope.revisionDigest},selection,approvalKey,leaves,questions,ready,expiresAt:ready?Math.min(fixtureGrant!.expiresAt,cost!.expiresAt):undefined,reason:fixtureGrant?undefined:'No qualified provisioning adapter is configured. Setup is not connected.'}
}

export type OperationLeaf='lookup'|'firebase-link'|'create'|'rules'|'readback'
export type JournalEntry={leaf:OperationLeaf;attempt:string;state:'issued'|'pending'|'verified'|'uncertain'|'blocked';providerOperationId?:string;resourceId?:string}
export type ProvisionJournal={schema:'provisioning-journal-v1';scope:Scope;approvalKey:string;entries:JournalEntry[]}
export type Step={kind:'inspect'|'mutate'|'wait'|'reconcile'|'blocked'|'complete';leaf?:OperationLeaf;reason?:string;attempt?:string;providerOperationId?:string}
const leavesFor=(s:Selection):OperationLeaf[]=>s.kind==='github'?['lookup','create','readback']:['lookup','firebase-link','create','rules','readback']
/** This function cannot start a production operation. It accepts a fixture-only
 * approval, and no real grant/credential is exposed to callers. */
export function approveFixture(review:Review,exactKey:string,now:number):ProvisionJournal {
  if(review.mode!=='fixture-only'||!review.ready||!review.selection||!review.approvalKey||review.approvalKey!==exactKey||!(review.expiresAt!>now))throw new Error('Exact qualified setup and approval required.')
  return {schema:'provisioning-journal-v1',scope:review.scope,approvalKey:exactKey,entries:[]}
}
function bound(review:Review,journal:ProvisionJournal,now:number){return journal.schema==='provisioning-journal-v1'&&review.expiresAt!==undefined&&review.expiresAt>now&& review.mode==='fixture-only'&&review.ready&&review.approvalKey===journal.approvalKey&&sameScope(review.scope,journal.scope)&&Boolean(review.selection)}
export function nextFixtureStep(review:Review,journal:ProvisionJournal,now:number):Step {
  if(!bound(review,journal,now))return {kind:'blocked',reason:'Review or owner scope changed. Exact reapproval required.'}
  const order=leavesFor(review.selection!)
  if(journal.entries.length>order.length||journal.entries.some((entry,index)=>entry.leaf!==order[index]||entry.attempt!==journal.approvalKey+':'+entry.leaf||(index<journal.entries.length-1&&entry.state!=='verified')))return {kind:'blocked',reason:'Malformed or out-of-order journal.'}
  for(const leaf of order){
    const entry=journal.entries.find(e=>e.leaf===leaf)
    if(!entry)return {kind:leaf==='lookup'||leaf==='readback'?'inspect':'mutate',leaf,attempt:journal.approvalKey+':'+leaf}
    if(entry.state==='verified')continue
    if(entry.state==='pending')return {kind:'wait',leaf,attempt:entry.attempt,providerOperationId:entry.providerOperationId}
    if(entry.state==='issued'||entry.state==='uncertain')return {kind:'reconcile',leaf,attempt:entry.attempt,providerOperationId:entry.providerOperationId,reason:'Prior outcome is unknown; inspect exact provider state before any new mutation.'}
    return {kind:'blocked',leaf,reason:'Provisioning discrepancy requires owner review; no automatic adoption, overwrite or deletion.'}
  }
  return {kind:'complete',reason:'Fixture graph only; no live provider resource was created.'}
}
/** Persist the returned journal atomically BEFORE sending a provider request.
 * This pure fixture cannot persist or issue requests. Restart sees issued and
 * reconciles rather than resending. */
export function beginFixtureStep(review:Review,journal:ProvisionJournal,now:number):ProvisionJournal {
  const next=nextFixtureStep(review,journal,now)
  if(!next.leaf||!next.attempt||!['inspect','mutate'].includes(next.kind))throw new Error('No new leaf can be issued.')
  return {...journal,entries:[...journal.entries,{leaf:next.leaf,attempt:next.attempt,state:'issued'}]}
}
export type ProviderObservation={approvalKey:string;scope:Scope;leaf:OperationLeaf;attempt:string;state:'pending'|'uncertain'|'failed'|'verified';providerOperationId?:string;resourceId?:string;lookupAbsent?:boolean;targetMatches?:boolean;firebaseLinked?:boolean;creationProvenance?:'correlated';rulesDigest?:string;github?:{accountId:string;repositoryName:string;private:boolean;empty:boolean};firestore?:{cloudProjectNumber:string;cloudProjectId:string;databaseId:string;locationId:string;edition:string;mode:string}}
/** Only fixture assertions. Real adapters must authenticate/sanitize independently;
 * NEVER accept these assertions or journals directly from a browser. */
export function recordFixtureObservation(review:Review,journal:ProvisionJournal,o:ProviderObservation,now:number):ProvisionJournal {
  if(!bound(review,journal,now)||!sameScope(journal.scope,o.scope)||o.approvalKey!==journal.approvalKey)throw new Error('Observation owner or approval mismatch.')
  const entry=journal.entries.find(e=>e.leaf===o.leaf)
  if(!entry||entry.attempt!==o.attempt||entry.state==='verified'||entry.state==='blocked')throw new Error('Observation does not match an active operation.')
  if(o.providerOperationId&&(!/^[A-Za-z0-9_./()-]{1,240}$/.test(o.providerOperationId)))throw new Error('Invalid provider operation identity.')
  if(entry.providerOperationId&&o.providerOperationId&&entry.providerOperationId!==o.providerOperationId)throw new Error('Provider operation identity changed.')
  const s=review.selection!,knownId=journal.entries.find(e=>e.leaf==='create'&&e.state==='verified')?.resourceId
  let pass=false
  if(o.state==='verified'){
    if(o.leaf==='lookup')pass=o.lookupAbsent===true&&o.targetMatches===true&&(s.kind==='github'||typeof o.firebaseLinked==='boolean')
    else if(o.leaf==='firebase-link')pass=s.kind==='firestore'&&o.firebaseLinked===true&&o.targetMatches===true
    else if(o.leaf==='rules')pass=s.kind==='firestore'&&o.resourceId===knownId&&o.rulesDigest===s.rulesDigest&&o.targetMatches===true
    else if(o.leaf==='create'||o.leaf==='readback'){
      const exact=s.kind==='github'?o.github?.accountId===s.accountId&&o.github.repositoryName===s.repositoryName&&o.github.private===true&&o.github.empty===true:
        o.firestore?.cloudProjectNumber===s.cloudProjectNumber&&o.firestore.cloudProjectId===s.cloudProjectId&&o.firestore.databaseId===s.databaseId&&o.firestore.locationId===s.locationId&&o.firestore.edition===s.edition&&o.firestore.mode===s.mode
      const exactResourceId=s.kind==='github'?Boolean(o.resourceId&&digits.test(o.resourceId)):o.resourceId===`projects/${s.cloudProjectId}/databases/${s.databaseId}`
      pass=Boolean(exact&&o.targetMatches&&exactResourceId&&(o.leaf==='create'?o.creationProvenance==='correlated':(o.resourceId===knownId&&(s.kind==='github'||o.rulesDigest===s.rulesDigest))))
    }
  }
  const state:JournalEntry['state']=o.state==='verified'?(pass?'verified':'blocked'):o.state==='failed'?'blocked':o.state==='pending'&&o.providerOperationId?'pending':'uncertain'
  const next:JournalEntry={...entry,state,providerOperationId:o.providerOperationId??entry.providerOperationId,resourceId:pass?o.resourceId:undefined}
  const entries=journal.entries.map(e=>e===entry?next:e)
  // If authoritative lookup proves Firebase already enabled on this exact project, do not mutate it.
  if(pass&&o.leaf==='lookup'&&s.kind==='firestore'&&o.firebaseLinked===true)entries.push({leaf:'firebase-link',attempt:journal.approvalKey+':firebase-link',state:'verified'})
  return {...journal,entries}
}

/** Compact UI hook for a future publish drawer. Production never enables setup
 * from this planning-only module; fixture qualification is explicitly labeled. */
export function provisioningSetupLabel(review:Review):{label:string;description:string;enabled:false}{
  return {label:review.selection?.kind==='github'?'Set up repository':review.selection?.kind==='firestore'?'Set up database':'Set up provider',description:review.mode==='not-connected'?'Provider setup is not connected.':review.ready?'Fixture-only setup qualified. No provider resource exists.':'Resolve the required answers and fixture checks.',enabled:false}
}
