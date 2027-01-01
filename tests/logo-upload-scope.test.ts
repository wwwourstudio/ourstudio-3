import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createServer} from 'vite'
import {original,type Site,type SelectedElement} from '../src/builderData'
import {pinLogoUploadScope,currentLogoUploadScope} from '../src/logoUploadScope'

test('exact upload scope rejects stale object, bytes, owner, project, revision, selection, navigation epoch and abort',()=>{
 const owner={uid:'fixture-owner'},site=structuredClone(original)
 const live={owner,projectId:'fixture-project',revision:4,site,selectionCount:0,navigationEpoch:2},pinned=pinLogoUploadScope(live)!
 const c=new AbortController()
 assert(currentLogoUploadScope(pinned,live,c.signal))
 for(const changed of [{owner:{uid:owner.uid}},{projectId:'other'},{revision:5},{site:structuredClone(site)},{selectionCount:1},{navigationEpoch:3}])assert(!currentLogoUploadScope(pinned,{...live,...changed},c.signal))
 site.title='Changed in place';assert(!currentLogoUploadScope(pinned,live,c.signal))
 assert.equal(pinLogoUploadScope({...live,selectionCount:1}),null)
 const fresh=pinLogoUploadScope(live)!;c.abort();assert(!currentLogoUploadScope(fresh,live,c.signal))
})

class ControlledReader {
 static LOADING=1
 static readers:ControlledReader[]=[]
 readyState=0
 result:string|null=null
 onload:(()=>void)|null=null
 onabort:(()=>void)|null=null
 onerror:(()=>void)|null=null
 readAsDataURL(){this.readyState=1;ControlledReader.readers.push(this)}
 abort(){this.readyState=2;this.onabort?.()}
 // Simulate even a queued load callback arriving after abort.
 complete(){this.readyState=2;this.result='data:image/png;base64,AA==';this.onload?.()}
 fail(){this.readyState=2;this.onerror?.()}
}

test('actual workspace media action commits only same scope; all stale/cancelled readers perform no writes',async()=>{
 const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},plugins:[{name:'synthetic-logo-owner',enforce:'pre',transform(_s,id){if(id.endsWith('/src/firebase.ts'))return 'export const auth={currentUser:null};'}}]})
 const prior=globalThis.FileReader
 try{
  Object.defineProperty(globalThis,'FileReader',{value:ControlledReader,writable:true,configurable:true})
  const {workspaceMediaActions}=await server.ssrLoadModule('/src/workspaceMediaActions.ts')
  const {auth}=await server.ssrLoadModule('/src/firebase.ts')
  const owner={uid:'owner-a'},other={uid:'owner-b'}
  const fixture=(initialOwner:object|null=owner)=>{
   auth.currentUser=initialOwner
   ControlledReader.readers=[]
   const refs={siteRef:{current:structuredClone(original)},activeProjectIdRef:{current:'project-a'},currentRef:{current:1},selectedItemsRef:{current:[] as SelectedElement[]},brandKitReviewSerial:{current:3},activeRunMetaRef:{current:null},localBuildLock:{current:false},mediaTurnRef:{current:null as any}}
   const writes:{site:Site;owner:object|null;project:string}[]=[],logs:string[]=[],messages:any[]=[],notices:string[]=[],c=new AbortController()
   const actions=workspaceMediaActions({...refs,authUser:initialOwner,setLogoStudioOpen:()=>{},setSelectedItems:()=>{},setWavePulse:()=>{},setMessages:(up:any)=>messages.push(...up([])),setMobilePanel:()=>{},setNotice:(msg:string)=>notices.push(msg),addLog:(_level:string,_source:string,msg:string)=>logs.push(msg),commitSite:(site:Site)=>writes.push({site,owner:auth.currentUser,project:refs.activeProjectIdRef.current}),triggerAbSpotlight:()=>{},messages:[],current:1,imageUrls:[],setMediaTurn:()=>{}})
   const start=()=>actions.handleUploadCustomLogo(new File(['fixture'],'fixture.png',{type:'image/png'}),c.signal)
   const reader=()=>ControlledReader.readers[0]
   return {refs,writes,logs,messages,notices,c,start,reader}
  }
  for(const identity of [owner,null]){
   const x=fixture(identity);x.start();x.reader().complete()
   assert.equal(x.writes.length,1);assert.equal(x.writes[0].owner,identity);assert.equal(x.writes[0].project,'project-a');assert.equal(x.writes[0].site.logo?.kind,'upload')
   assert.equal(x.messages.length,1);assert.equal(x.refs.mediaTurnRef.current,null)
  }
  const stale:Array<(x:ReturnType<typeof fixture>)=>void>=[(x:ReturnType<typeof fixture>)=>{auth.currentUser=other},()=>{auth.currentUser={uid:owner.uid}},x=>{x.refs.activeProjectIdRef.current='project-b'},x=>{x.refs.currentRef.current++},x=>{x.refs.siteRef.current=structuredClone(x.refs.siteRef.current)},x=>{x.refs.siteRef.current.title='changed'},x=>{x.refs.selectedItemsRef.current=[{id:'fixture'} as SelectedElement]},x=>{x.refs.brandKitReviewSerial.current++},x=>{x.refs.localBuildLock.current=true},x=>{x.c.abort()}]
  for(const change of stale){
   const x=fixture();x.start();change(x);x.reader().complete();assert.equal(x.writes.length,0);assert.equal(x.messages.length,0);assert.equal(x.logs.length,0);assert.equal(x.refs.mediaTurnRef.current,null)
  }
  const staleInvocation=fixture();auth.currentUser=other;staleInvocation.start();assert.equal(ControlledReader.readers.length,0)
  const busy=fixture();busy.start();busy.start();assert.equal(ControlledReader.readers.length,1);busy.reader().complete();assert.equal(busy.writes.length,1)
  const otherTurn=fixture();otherTurn.start();const marker={owner:'new'};otherTurn.refs.mediaTurnRef.current=marker;otherTurn.reader().complete();assert.equal(otherTurn.writes.length,0);assert.equal(otherTurn.refs.mediaTurnRef.current,marker)
  const failed=fixture();failed.start();failed.reader().fail();assert.equal(failed.writes.length,0);assert.equal(failed.logs.length,1);assert.equal(failed.refs.mediaTurnRef.current,null)
 }finally{
  if(prior===undefined)Reflect.deleteProperty(globalThis,'FileReader');else Object.defineProperty(globalThis,'FileReader',{value:prior,writable:true,configurable:true})
  await server.close()
 }
})
