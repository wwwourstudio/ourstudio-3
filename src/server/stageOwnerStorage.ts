// Scoped, trusted storage port. Production and fixture authority are injected explicitly.
import express from 'express'
import {checkedStageBundle,checkedStageManifest,sameStageBundle,STAGE_PROJECT,STAGE_UID,STAGE_HASH,type StageBundle} from '../stageOwnerProtocol.ts'
type Doc=Record<string,unknown>
export type StageOwnerTarget={purpose:'review-owner-only';projectId:'ourstudio-dojo-staging';databaseId:'(default)';ownerUid:string}
export type StageOwnerIdentity={uid:string;verified:true}
export interface StageOwnerTransaction{get(path:string):Promise<Doc|null>;create(path:string,value:Doc):void;set(path:string,value:Doc):void}
export interface StageOwnerPort{
 verifyToken(token:string):Promise<StageOwnerIdentity|null>
 transaction<T>(run:(tx:StageOwnerTransaction)=>Promise<T>,readOnly?:boolean):Promise<T>
 listOwnerProjects(uid:string):Promise<string[]>
 timestamp():unknown
}
class Blocked extends Error{readonly status:number;readonly code:string;constructor(status:number,code:string){super(code);this.status=status;this.code=code}}
const invalid=()=>new Blocked(400,'invalid-private-revision')
const unavailable=()=>new Blocked(503,'private-storage-unavailable')
const conflict=()=>new Blocked(409,'private-revision-changed')
const exact=(v:unknown,k:string[]):v is Doc=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(n=>Object.hasOwn(v,n))
const pathFor=(id:string)=>'projects/'+id
export function checkedStageOwnerIdentity(target:StageOwnerTarget,claim:Doc):StageOwnerIdentity|null{
 const firebase=claim.firebase as {tenant?:unknown;sign_in_provider?:unknown}|undefined
 return claim.uid===target.ownerUid&&claim.sub===target.ownerUid&&claim.aud===target.projectId&&claim.iss==='https://securetoken.google.com/'+target.projectId&&claim.email_verified===true&&!!firebase&&!firebase.tenant&&typeof firebase.sign_in_provider==='string'&&firebase.sign_in_provider!=='anonymous'?{uid:target.ownerUid,verified:true}:null
}
function checkTarget(t:StageOwnerTarget){return t.purpose==='review-owner-only'&&t.projectId==='ourstudio-dojo-staging'&&t.databaseId==='(default)'&&STAGE_UID.test(t.ownerUid)}
function rowFor(uid:string,d:Doc|null,digest:string,kind:string){if(!d||d.ownerId!==uid||d.digest!==digest||d.kind!==kind||typeof d.body!=='string')throw conflict();return {digest,kind,body:d.body}}
async function readExact(tx:StageOwnerTransaction,uid:string,id:string,parent?:Doc|null):Promise<StageBundle|null>{
 const path=pathFor(id);const d=parent===undefined?await tx.get(path):parent
 if(!d)return null
 // No access to another owner or to legacy state. No implicit migration.
 if(d.ownerId!==uid)throw new Blocked(403,'private-project-unavailable')
 if(d.schema!=='private-project-v2')throw conflict()
 const m=checkedStageManifest(d.manifest)
 if(d.name!==m.name)throw conflict()
 const snapshots=[];const seen=new Set<string>()
 for(const [kind,refs] of [['version',m.versionRefs],['message',m.messageRefs]] as const)for(const ref of refs)if(!seen.has(ref)){seen.add(ref);snapshots.push(rowFor(uid,await tx.get(path+'/snapshots/'+ref),ref,kind))}
 return checkedStageBundle({manifest:d.manifest,revision:d.revision,snapshots})
}
export function createStageOwnerRouter(target?:StageOwnerTarget,port?:StageOwnerPort){
 const router=express.Router()
 router.use((_req,res,next)=>{res.set('Cache-Control','no-store');next()})
 if(!target||!port||!checkTarget(target)){router.use((_req,res)=>res.status(503).json({state:'unavailable',productionAuthorized:false}));return router}
 router.use(async(req,res,next)=>{
  const header=req.get('authorization')||''
  if(!header.startsWith('Bearer ')||header.length<=7||header.length>8192)return res.status(401).json({state:'blocked',productionAuthorized:false})
  try{const identity=await port.verifyToken(header.slice(7));if(!identity||identity.uid!==target.ownerUid||identity.verified!==true)return res.status(403).json({state:'blocked',productionAuthorized:false});res.locals.uid=identity.uid;next()}catch{return res.status(503).json({state:'unavailable',productionAuthorized:false})}
 })
 const sendError=(res:express.Response,e:unknown)=>{const err=e instanceof Blocked?e:unavailable();return res.status(err.status).json({state:'blocked',code:err.code,productionAuthorized:false})}
 const parse=express.json({limit:'10mb',strict:true})
 const json=(req:express.Request,res:express.Response,next:express.NextFunction)=>{if(!req.is('application/json'))return res.status(415).json({state:'blocked',productionAuthorized:false});parse(req,res,err=>err?res.status(400).json({state:'blocked',productionAuthorized:false}):next())}
 router.get('/session',(_req,res)=>res.json({state:'verified-owner',scoped:true,productionAuthorized:false}))
 router.get('/projects',async(_req,res)=>{
  const uid=res.locals.uid as string
  try{
   const ids=await port.listOwnerProjects(uid);if(ids.length>20||new Set(ids).size!==ids.length||ids.some(id=>!STAGE_PROJECT.test(id)))throw unavailable()
   const projects=[];let bytes=0
   for(const id of ids){const bundle=await port.transaction(tx=>readExact(tx,uid,id),true);if(!bundle)throw conflict();bytes+=Buffer.byteLength(JSON.stringify(bundle));if(bytes>16000000)throw unavailable();projects.push({id,bundle})}
   return res.json({state:'readback-verified',projects,productionAuthorized:false})
  }catch(e){return sendError(res,e)}
 })
 router.post('/projects/:id',json,async(req,res)=>{
  const uid=res.locals.uid as string,id=req.params.id
  try{
   if(!STAGE_PROJECT.test(id)||!exact(req.body,['expectedRevision','bundle'])||(req.body.expectedRevision!==null&&(typeof req.body.expectedRevision!=='string'||!STAGE_HASH.test(req.body.expectedRevision))))throw invalid()
   let bundle:StageBundle;try{bundle=await checkedStageBundle(req.body.bundle)}catch{throw invalid()}
   const expected=req.body.expectedRevision,path=pathFor(id),m=checkedStageManifest(bundle.manifest)
   await port.transaction(async tx=>{
    const before=await tx.get(path)
    const old=await readExact(tx,uid,id,before)
    if(old?old.revision!==expected:expected!==null)throw conflict()
    if(old&&sameStageBundle(old,bundle))return
    const missing=[]
    for(const s of bundle.snapshots){const at=path+'/snapshots/'+s.digest,existing=await tx.get(at);if(existing){const row=rowFor(uid,existing,s.digest,s.kind);if(row.body!==s.body)throw conflict()}else missing.push({at,s})}
    // Only immutable new snapshots plus one exact parent-pointer CAS. No deletes.
    for(const {at,s} of missing)tx.create(at,{ownerId:uid,...s,createdAt:port.timestamp()})
    const value={ownerId:uid,schema:'private-project-v2',name:m.name,manifest:bundle.manifest,revision:bundle.revision,createdAt:before?.createdAt??port.timestamp(),updatedAt:port.timestamp()}
    if(before)tx.set(path,value);else tx.create(path,value)
   })
   // A separate authoritative transaction verifies the current manifest AND every referenced snapshot.
   const actual=await port.transaction(tx=>readExact(tx,uid,id),true)
   if(!actual||!sameStageBundle(actual,bundle))throw conflict()
   return res.json({state:'readback-verified',projectId:id,revision:actual.revision,productionAuthorized:false})
  }catch(e){return sendError(res,e)}
 })
 router.post('/profile',json,async(req,res)=>{
  const uid=res.locals.uid as string
  try{
   const b=req.body
   if(!exact(b,['displayName','photoURL','activeProjectId'])||typeof b.displayName!=='string'||b.displayName.length<1||b.displayName.length>100||typeof b.photoURL!=='string'||b.photoURL.length>500||typeof b.activeProjectId!=='string'||(b.activeProjectId!==''&&!STAGE_PROJECT.test(b.activeProjectId)))throw invalid()
   let exactProfile:Doc|null=null
   const path='users/'+uid
   await port.transaction(async tx=>{
    const before=await tx.get(path);if(before&&before.uid!==uid)throw conflict()
    const project=b.activeProjectId?await tx.get(pathFor(b.activeProjectId as string)):null
    if(project&&project.ownerId!==uid)throw new Blocked(403,'private-project-unavailable')
    exactProfile={uid,displayName:b.displayName,photoURL:b.photoURL,activeProjectId:project?b.activeProjectId:'',createdAt:before?.createdAt??port.timestamp(),updatedAt:port.timestamp()}
    if(before)tx.set(path,exactProfile);else tx.create(path,exactProfile)
   })
   const actual=await port.transaction(tx=>tx.get(path),true)
   if(!actual||!exactProfile||['uid','displayName','photoURL','activeProjectId'].some(k=>actual[k]!==exactProfile![k]))throw conflict()
   return res.json({state:'readback-verified',activeProjectId:actual.activeProjectId,productionAuthorized:false})
  }catch(e){return sendError(res,e)}
 })
 // Deletion, public release, arbitrary queries, names, and tools are not available here.
 router.use((_req,res)=>res.status(503).json({state:'unavailable',productionAuthorized:false}))
 return router
}
