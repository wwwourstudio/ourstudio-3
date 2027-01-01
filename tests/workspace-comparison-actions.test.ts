import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createServer} from 'vite'
import {original,normalizeSite,type Site,type Message} from '../src/builderData'
import type {SetStateAction} from 'react'

const state=<T>(initial:T)=>{const ref={current:initial};return {ref,set(value:SetStateAction<T>){ref.current=typeof value==='function'?(value as (old:T)=>T)(ref.current):value}}}
test('extracted graph comparison actions retain exact scope, cancel and commit rules across async verification',async()=>{
 const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},plugins:[{name:'synthetic-comparison-worker',enforce:'pre',transform(_s,id){
  if(id.endsWith('/src/firebase.ts'))return 'export const auth={currentUser:null};'
  if(id.endsWith('/src/dojoGraphPair.ts'))return `let runGate=null,verifyGate=null;export function setRunGate(g){runGate=g}export function setVerifyGate(g){verifyGate=g}export function planGraphPair(){return {plan:{scope:{sectionLabel:'Fixture leaf'}}}}export async function runGraphPair(base){if(runGate)await runGate;return {receipt:{fixture:true},a:{title:'A',summary:'Fixture',site:{...base,accent:'#112233'}},b:{title:'B',summary:'Fixture',site:{...base,accent:'#445566'}}}}export async function verifyGraphPair(){return verifyGate?await verifyGate:true}`
 }}]})
 const before=globalThis.document
 Object.defineProperty(globalThis,'document',{value:{visibilityState:'visible',addEventListener(){},removeEventListener(){}},writable:true,configurable:true})
 try{
  const {workspaceGraphPairActions}=await server.ssrLoadModule('/src/workspaceGraphPairActions.ts')
  const {auth}=await server.ssrLoadModule('/src/firebase.ts'),worker=await server.ssrLoadModule('/src/dojoGraphPair.ts')
  const owner={uid:'owner-a'},other={uid:'owner-b'}
  function fixture(){
   auth.currentUser=owner;worker.setRunGate(null);worker.setVerifyGate(null)
   const siteRef={current:normalizeSite(structuredClone(original))},activeProjectIdRef={current:'fixture-a'},currentRef={current:2},localBuildLock={current:false},activeAbortRef={current:null},activeRunMetaRef={current:null},graphPairPreviewEpoch={current:0},messages=state<Message[]>([]),busy=state(false),notice=state(''),hover=state<Site|null>(null),prompt=state('Compare styles'),run=state(null),focus=state(null),commits:Site[]=[]
   const actions=workspaceGraphPairActions({siteRef,activeProjectIdRef,currentRef,localBuildLock,mediaTurnRef:{current:null},activeAbortRef,activeRunMetaRef,setActiveRun:run.set,setLocalBuildBusy:busy.set,setMessages:messages.set,setPrompt:prompt.set,setMobilePanel:()=>{},setNotice:notice.set,setHoverPreviewSite:hover.set,commitSite:(site:Site)=>{commits.push(site);siteRef.current=site;currentRef.current++},abSpotlightTimerRef:{current:null},setAbClickSpotlight:()=>{},waveSeqRef:{current:0},pendingWaveRef:{current:null},iframeRef:{current:null},goalPassOwnerReady:(uid:string|null)=>uid===owner.uid,repairDraftRef:{current:null},pendingAttachment:null,graphPairPreviewEpoch,localMessagesRef:messages.ref,setGraphPairFocus:focus.set,setEditMode:()=>{},setEditDirty:()=>{},setSelectedItems:()=>{},setToolsOpen:()=>{},setNoticeUndoIndex:()=>{}})
   return {actions,siteRef,activeProjectIdRef,currentRef,localBuildLock,messages,busy,notice,hover,prompt,commits,graphPairPreviewEpoch}
  }
  const exact=fixture();await exact.actions.startGraphPair('Compare styles',[],true);assert.equal(exact.messages.ref.current.length,1);assert.equal(exact.commits.length,0);assert.equal(exact.currentRef.current,2);assert.equal(exact.prompt.ref.current,'');assert.equal(exact.hover.ref.current?.accent,'#112233')
  await exact.actions.chooseGraphPair(0,'B');assert.equal(exact.commits.length,1);assert.equal(exact.commits[0].accent,'#445566');assert.equal(exact.currentRef.current,3);assert.equal(exact.messages.ref.current[0].abChoices?.locked,true);await exact.actions.chooseGraphPair(0,'A');assert.equal(exact.commits.length,1)
  const cancelled=fixture();await cancelled.actions.startGraphPair('Compare styles',[],false);const epoch=cancelled.graphPairPreviewEpoch.current;cancelled.actions.cancelGraphPair(0);assert.equal(cancelled.graphPairPreviewEpoch.current,epoch+1);assert.equal(cancelled.hover.ref.current,null);assert.equal(cancelled.messages.ref.current[0].abChoices?.cancelled,true);assert.equal(cancelled.commits.length,0)
  for(const change of [(x:ReturnType<typeof fixture>)=>x.currentRef.current++,(x:ReturnType<typeof fixture>)=>x.activeProjectIdRef.current='other',()=>{auth.currentUser=other},(x:ReturnType<typeof fixture>)=>x.siteRef.current={...x.siteRef.current,title:'Changed'}]){
   const x=fixture();let release!:()=>void;worker.setRunGate(new Promise<void>(r=>release=r));const pending=x.actions.startGraphPair('Compare styles',[],true);change(x);release();await pending;assert.equal(x.messages.ref.current.length,0);assert.equal(x.commits.length,0);assert.equal(x.localBuildLock.current,false)
   const y=fixture();await y.actions.startGraphPair('Compare styles',[],false);let done!:(v:boolean)=>void;worker.setVerifyGate(new Promise<boolean>(r=>done=r));const choose=y.actions.chooseGraphPair(0,'B');change(y);done(true);await choose;assert.equal(y.commits.length,0);assert.equal(y.localBuildLock.current,false)
  }
  const denied=fixture();auth.currentUser=other;await denied.actions.startGraphPair('Compare styles',[],true);assert.equal(denied.commits.length,0);assert.equal(denied.messages.ref.current.length,0);assert.equal(denied.prompt.ref.current,'Compare styles')
 }finally{if(before===undefined)Reflect.deleteProperty(globalThis,'document');else Object.defineProperty(globalThis,'document',{value:before,writable:true,configurable:true});await server.close()}
})
