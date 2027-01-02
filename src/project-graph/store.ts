import type {ShaderIntentRequest} from '../neoTechniqueClient'
import {getActivePage} from '../builderData'
import {canonicalJson} from '../releaseProtocol'
import {openDB} from 'idb'
import {qualifyProjectSiteBlog,proposeBlogOperation} from './site-blog-operation'
import {isSiteBlogOperation,type BlogInstallParams} from './site-blog-contract'
import {qualifyProjectSiteStructure,proposeContactSectionOperation} from './site-structure-operation'
import {isSiteStructureOperation} from './site-structure-contract'
import {listProjectSiteOperations,qualifyProjectSiteColor,exactSavedSite} from './site-operation'
import {validSiteOperationReceipt,verifyStoredSiteOperationReceipt,isSiteCandidateReceipt,type SiteOperationReceipt,type SiteOperationInput,type SavedSiteDescriptor} from './site-operation-contract'
import {prepareSiteAdoption,prepareReviewedShaderPlacement,revalidateReviewedShaderPlacement,isShaderPlacementReceipt,verifyShaderPlacementReceipt,sealShaderPlacementReceipt,type ShaderPlacementReview,type ShaderPlacementReceipt,type ReviewedShaderPlacementPorts} from './site-adoption'
import {validSiteAdoptionReceipt,verifySiteAdoptionReceipt,isSiteAdoptionReceipt,type SiteAdoptionReceipt} from './site-adoption-contract'
import {sha256} from '../releaseProtocol'
import {emptyProjectGraph,validateProjectGraphDraft,type ProjectGraphDraft} from './draft'
import {assertProjectGraphAccess,type ProjectGraphAccess} from './identity'
import {runNeoProjectGraphDraft} from './run'
import type {ProjectGraphCommand} from './blueprint-types'
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true})
type MutationReceipt=SiteOperationReceipt|SiteAdoptionReceipt|ShaderPlacementReceipt|{kind:'neo-graph-edit';workerId:string;receiptDigest:string}|{kind:'restore-exact-revision';sourceRevision:number;sourceDigest:string}
type Snapshot={draft:ProjectGraphDraft;receipt:MutationReceipt|null}
type Stored={revision:number;iv:Uint8Array<ArrayBuffer>;body:ArrayBuffer}
const digestPattern=/^[a-f0-9]{64}$/
function validReceipt(r:unknown,revision:number,identity:ProjectGraphAccess['identity']):r is MutationReceipt{
 if(!r||typeof r!=='object'||Array.isArray(r))return false
 const v=r as MutationReceipt
 if(isShaderPlacementReceipt(v))return typeof v.receiptDigest==='string'&&digestPattern.test(v.receiptDigest)
 if(isSiteAdoptionReceipt(v))return validSiteAdoptionReceipt(v,identity,revision)
 if(isSiteCandidateReceipt(v))return validSiteOperationReceipt(v,identity,revision)
 if(v.kind==='neo-graph-edit')return Object.keys(v).sort().join(',')==='kind,receiptDigest,workerId'&&typeof v.workerId==='string'&&/^neo-[a-f0-9-]{36}$/.test(v.workerId)&&typeof v.receiptDigest==='string'&&digestPattern.test(v.receiptDigest)
 return v.kind==='restore-exact-revision'&&Object.keys(v).sort().join(',')==='kind,sourceDigest,sourceRevision'&&Number.isSafeInteger(v.sourceRevision)&&v.sourceRevision>=0&&v.sourceRevision<revision&&typeof v.sourceDigest==='string'&&digestPattern.test(v.sourceDigest)
}
/** Separate DB and identity: never inspect, migrate or mutate system Matrix keys.
 * Graph records are planned descriptions; no application, provider or source writes. */
export async function openProjectGraphStore(access:ProjectGraphAccess){
 assertProjectGraphAccess(access);await access.revalidate()
 const {identity}=access,address=identity.scopeDigest,history=(revision:number)=>[address,revision]
 let closed=false;const check=()=>{if(closed)throw Error('Project graph store closed.');assertProjectGraphAccess(access)}
 const aad=(revision:number)=>encoder.encode(JSON.stringify(['ourstudio.project-graph-draft.v1',address,revision]))
 const db=await openDB('ourstudio-project-graph-v1',1,{upgrade(d){d.createObjectStore('keys');d.createObjectStore('latest');d.createObjectStore('history')}})
 try{
  check()
  const fresh=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);check()
  const kt=db.transaction('keys','readwrite'),old=await kt.store.get(address)
  try{check();if(!old)await kt.store.add(fresh,address);await kt.done}catch(error){try{kt.abort()}catch{};await kt.done.catch(()=>{});throw error}
  const key:CryptoKey=old??fresh
  const empty=():Snapshot=>({draft:emptyProjectGraph(identity),receipt:null})
  async function unseal(stored:Stored,revision:number):Promise<Snapshot>{
   check();if(!stored||stored.revision!==revision||!(stored.iv instanceof Uint8Array)||stored.iv.length!==12||!(stored.body instanceof ArrayBuffer))throw Error('Invalid project graph record.')
   const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(stored.iv),additionalData:aad(revision)},key,stored.body);check()
   const snapshot=JSON.parse(decoder.decode(bytes)) as Snapshot
   if(!snapshot||Object.keys(snapshot).sort().join(',')!=='draft,receipt'||!validateProjectGraphDraft(snapshot.draft,identity)||snapshot.draft.revision!==revision||!validReceipt(snapshot.receipt,revision,identity)||isSiteCandidateReceipt(snapshot.receipt)&&!await verifyStoredSiteOperationReceipt(snapshot.receipt,identity,revision)||isSiteAdoptionReceipt(snapshot.receipt)&&!await verifySiteAdoptionReceipt(snapshot.receipt,identity,revision)||isShaderPlacementReceipt(snapshot.receipt)&&!await verifyShaderPlacementReceipt(snapshot.receipt,snapshot.draft,identity))throw Error('Project graph receipt or scope integrity failed.')
   return snapshot
  }
  async function read():Promise<Snapshot>{
   check();const stored=await db.get('latest',address) as Stored|undefined;check()
   return stored?unseal(stored,stored.revision):empty()
  }
  async function readRevision(revision:number):Promise<Snapshot>{
   check();if(!Number.isSafeInteger(revision)||revision<0)throw Error('Invalid project graph history revision.')
   if(revision===0)return empty()
   const row=await db.get('history',history(revision)) as Stored|undefined;check()
   if(!row)throw Error('Project graph history revision unavailable.')
   return unseal(row,revision)
  }
  async function commit(expectedRevision:number,snapshot:Snapshot,signal?:AbortSignal,isCurrent?:()=>boolean){
   const checkCommit=()=>{check();if(isCurrent&&!isCurrent())throw Error('Site version changed before candidate checkpoint.')}
   checkCommit();if(signal?.aborted||!Number.isSafeInteger(expectedRevision)||expectedRevision<0||!validateProjectGraphDraft(snapshot.draft,identity)||snapshot.draft.revision!==expectedRevision+1||!validReceipt(snapshot.receipt,snapshot.draft.revision,identity)||isSiteCandidateReceipt(snapshot.receipt)&&!await verifyStoredSiteOperationReceipt(snapshot.receipt,identity,snapshot.draft.revision)||isSiteAdoptionReceipt(snapshot.receipt)&&!await verifySiteAdoptionReceipt(snapshot.receipt,identity,snapshot.draft.revision)||isShaderPlacementReceipt(snapshot.receipt)&&!await verifyShaderPlacementReceipt(snapshot.receipt,snapshot.draft,identity))throw Error('Invalid project graph mutation.')
   const plain=JSON.stringify(snapshot),iv=crypto.getRandomValues(new Uint8Array(12)),body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(snapshot.draft.revision)},key,encoder.encode(plain))
   await access.revalidate();checkCommit();if(signal?.aborted)throw Error('Project graph request cancelled.')
   const tx=db.transaction(['latest','history'],'readwrite',{durability:'strict'})
   const abort=()=>{try{tx.abort()}catch{}};signal?.addEventListener('abort',abort,{once:true})
   try{
    const latest=tx.objectStore('latest'),prior=await latest.get(address) as Stored|undefined
    checkCommit();if(signal?.aborted||(prior?.revision??0)!==expectedRevision)throw Error('Stale project graph revision. Re-read before editing.')
    const row={revision:snapshot.draft.revision,iv,body};await tx.objectStore('history').add(row,history(row.revision));checkCommit()
    if(signal?.aborted)throw Error('Project graph request cancelled.')
    await latest.put(row,address);checkCommit();if(signal?.aborted)throw Error('Project graph request cancelled.');await tx.done
   }catch(error){abort();await tx.done.catch(()=>{});throw error}finally{signal?.removeEventListener('abort',abort)}
   checkCommit();const saved=await read();checkCommit()
   if(JSON.stringify(saved)!==plain)throw Error('Project graph readback differs. Reopen before further changes.')
   return saved
  }
  return {
   identity,
   read,
   readRevision,
   async apply(expectedRevision:number,command:ProjectGraphCommand,signal:AbortSignal,onStart?:(id:string)=>void){
    check();await access.revalidate();const prior=await read()
    if(prior.draft.revision!==expectedRevision||signal.aborted)throw Error('Stale or cancelled project graph request.')
    const result=await runNeoProjectGraphDraft(access,prior.draft,command,signal,onStart);check()
    const saved=await commit(expectedRevision,{draft:result.draft,receipt:{kind:'neo-graph-edit',workerId:result.workerId,receiptDigest:result.receiptDigest}},signal)
    return {...result,draft:saved.draft}
   },
   async listSiteOperations(descriptor:SavedSiteDescriptor,current:()=>boolean){check();const value=await read();return listProjectSiteOperations(access,value.draft.revision,descriptor,current)},
   async reviewBlogInstall(params:BlogInstallParams,descriptor:SavedSiteDescriptor,current:()=>boolean){
    check();const value=await read();await exactSavedSite(access,descriptor,current)
    return proposeBlogOperation(descriptor,params,{projectId:identity.projectId,graphRevision:value.draft.revision,siteVersion:descriptor.index,siteVersionDigest:access.siteVersion!.digest})
   },
   async reviewContactSection(body:string,descriptor:SavedSiteDescriptor,current:()=>boolean){
    check();const value=await read(),site=await exactSavedSite(access,descriptor,current)
    return proposeContactSectionOperation(site,body,{projectId:identity.projectId,graphRevision:value.draft.revision,siteVersion:descriptor.index,siteVersionDigest:access.siteVersion!.digest})
   },
   async runSiteOperation(request:SiteOperationInput,descriptor:SavedSiteDescriptor,current:()=>boolean,signal:AbortSignal,onDispatch?:(id:string)=>void){
    check();const prior=await read();if(request.graphRevision!==prior.draft.revision||signal.aborted||!current())throw Error('Stale or cancelled site operation; no worker assigned.')
    const receipt=await (isSiteBlogOperation(request)?qualifyProjectSiteBlog(access,request,descriptor,()=>!closed&&current(),signal,onDispatch):isSiteStructureOperation(request)?qualifyProjectSiteStructure(access,request,descriptor,()=>!closed&&current(),signal,onDispatch):qualifyProjectSiteColor(access,request,descriptor,()=>!closed&&current(),signal,onDispatch));check();if(!current())throw Error('Site operation scope changed.')
    const saved=await commit(prior.draft.revision,{draft:{...prior.draft,revision:prior.draft.revision+1},receipt},signal,current)
    if(!isSiteCandidateReceipt(saved.receipt)||saved.receipt.receiptDigest!==receipt.receiptDigest||!current())throw Error('Site candidate checkpoint readback unavailable.')
    return saved
   },
   async authorizeSiteAdoption(digest:string,descriptor:SavedSiteDescriptor,targetVersion:number,current:()=>boolean,signal:AbortSignal){
    check();const prior=await read()
    if(!isSiteCandidateReceipt(prior.receipt)||signal.aborted||!current())throw Error('Exact unconsumed site candidate unavailable. Request a new candidate.')
    const {candidate,receipt}=await prepareSiteAdoption(access,prior.draft.revision,prior.receipt,digest,descriptor,targetVersion,()=>!closed&&!signal.aborted&&current())
    const saved=await commit(prior.draft.revision,{draft:{...prior.draft,revision:prior.draft.revision+1},receipt},signal,current)
    if(!isSiteAdoptionReceipt(saved.receipt)||saved.receipt.receiptDigest!==receipt.receiptDigest)throw Error('Site adoption authorization readback unavailable.')
    return {saved,candidate}
   },
   async reviewShaderPlacement(request:ShaderIntentRequest,descriptor:SavedSiteDescriptor,ports:ReviewedShaderPlacementPorts,current:()=>boolean,signal:AbortSignal){
    check();const prior=await read()
    return prepareReviewedShaderPlacement(access,prior.draft,descriptor,request,ports,()=>!closed&&current(),signal,async()=>(await read()).draft)
   },
   async placeReviewedShader(review:ShaderPlacementReview,digest:string,descriptor:SavedSiteDescriptor,ports:ReviewedShaderPlacementPorts,current:()=>boolean,signal:AbortSignal,onStart?:(id:string)=>void){
    check();await access.revalidate();if(signal.aborted||!current())throw Error('Private shader placement cancelled.')
    const prior=await read()
    if(isShaderPlacementReceipt(prior.receipt)&&prior.receipt.review.digest===digest&&digest===review.digest&&canonicalJson(prior.receipt.review)===canonicalJson(review)){await exactSavedSite(access,descriptor,current);if(prior.receipt.review.siteVersionDigest!==access.siteVersion?.digest)throw Error('Exact historical placement site changed.');return {...prior,receipt:prior.receipt,reused:true as const}}
    const currentReview=await revalidateReviewedShaderPlacement(access,prior.draft,descriptor,review,digest,ports,()=>!closed&&current(),signal,async()=>(await read()).draft)
    check();const result=await runNeoProjectGraphDraft(access,prior.draft,currentReview.command,signal,onStart)
    if(!current()||signal.aborted)throw Error('Private shader placement cancelled.')
    const receipt=await sealShaderPlacementReceipt(currentReview,result.draft,result.workerId,result.receiptDigest)
    const saved=await commit(prior.draft.revision,{draft:result.draft,receipt},signal,current)
    if(!isShaderPlacementReceipt(saved.receipt)||saved.receipt.receiptDigest!==receipt.receiptDigest)throw Error('Exact private shader placement readback unavailable.')
    return {...saved,receipt:saved.receipt,reused:false as const}
   },
   async readReviewedShaderPlacements(descriptor:SavedSiteDescriptor,current:()=>boolean){
    check();const site=await exactSavedSite(access,descriptor,current),prior=await read(),page=getActivePage(site),placements:ShaderPlacementReceipt[]=[]
    if(page.moduleId)return placements
    for(const node of prior.draft.records.filter(n=>n.checks.some(c=>c.startsWith('shader-placement:')))){
     const parent=prior.draft.records.find(r=>r.id===node.parent),revision=Number(node.checks.find(c=>c.startsWith('placement-revision:'))?.slice(19))
     if(!parent?.checks.includes('rendered-page-id:'+page.id)||!Number.isSafeInteger(revision)||revision<1||revision>prior.draft.revision)continue
     const entry=await readRevision(revision),receipt=entry.receipt,original=entry.draft.records.find(n=>n.id===node.id)
     if(isShaderPlacementReceipt(receipt)&&receipt.nodeId===node.id&&receipt.review.siteVersionDigest===access.siteVersion?.digest&&receipt.review.intent.scope.ownerId===access.ownerUid&&receipt.review.intent.scope.revision===descriptor.index&&canonicalJson(original)===canonicalJson(node))placements.push(receipt)
    }
    if(!current()||(await read()).draft.revision!==prior.draft.revision)throw Error('Project graph changed while reading private shader placements.')
    return placements
   },
   async restore(expectedRevision:number,historicalRevision:number,explicit:true,signal?:AbortSignal){
    if(explicit!==true||!Number.isSafeInteger(historicalRevision)||historicalRevision<0||historicalRevision>=expectedRevision)throw Error('Explicit earlier project graph revision required.')
    check();const prior=await read(),source=await readRevision(historicalRevision)
    if(prior.draft.revision!==expectedRevision)throw Error('Stale project graph restore.')
    const sourceDigest=await sha256(JSON.stringify(source));return commit(expectedRevision,{draft:{...source.draft,revision:expectedRevision+1},receipt:{kind:'restore-exact-revision',sourceRevision:historicalRevision,sourceDigest}},signal)
   },
   close(){closed=true;db.close()},
  }
 }catch(error){db.close();throw error}
}
