import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createServer} from 'vite'
import {original,normalizeSite,getActivePage,getParentElementId,type Site,type SelectedElement} from '../src/builderData'
import {workspaceElementSelectionActions} from '../src/workspaceElementSelectionActions'
import type {SetStateAction} from 'react'

const selected=(id:string):SelectedElement=>({id,label:id,tag:'div',kind:'container',text:'',color:'',backgroundColor:''})
const state=<T>(initial:T)=>{const ref={current:initial};return {ref,set(value:SetStateAction<T>){ref.current=typeof value==='function'?(value as (old:T)=>T)(ref.current):value}}}
function fixture(site:Site=normalizeSite(structuredClone(original)),initial:SelectedElement|null=null,editMode=true,editDirty=true){
 const selection=state(initial?[initial]:[]),notice=state(''),edit=state(editMode),dirty=state(editDirty),wave=state(0),siteRef={current:site},selectedRef={current:initial},liveManualPreviewSite={current:site as Site|null},messages:unknown[]=[],logs:unknown[][]=[],commits:{site:Site;args:unknown[]}[]=[]
 const iframeRef={current:{contentWindow:{postMessage:(message:unknown)=>messages.push(message)}} as unknown as HTMLIFrameElement}
 const commitSite=(next:Site,...args:unknown[])=>{commits.push({site:next,args});siteRef.current=next}
 const addLog=(...args:unknown[])=>logs.push(args)
 const setSelectedItems=(value:SetStateAction<SelectedElement[]>)=>{selection.set(value);selectedRef.current=selection.ref.current.at(-1)??null}
 const actions=workspaceElementSelectionActions({site,siteRef,selected:initial,selectedRef,selectedItemsRef:selection.ref,selectionGraph:null,activePage:getActivePage(site),iframeRef,setSelectedItems,editMode,editDirty,current:3,liveManualPreviewSite,setEditMode:edit.set,setEditDirty:dirty.set,setWavePulse:wave.set,setNotice:notice.set,commitSite,addLog})
 return {actions,selection,notice,edit,dirty,wave,siteRef,selectedRef,liveManualPreviewSite,messages,logs,commits,iframeRef,commitSite,addLog,setSelectedItems}
}
test('extracted editor selection, exact parent, multi-selection, about and edit state keep one workspace scope',()=>{
 const x=fixture(undefined,selected('hero-img'))
 x.actions.selectParentElement();assert.equal(x.selection.ref.current[0].id,getParentElementId('hero-img'));assert.equal(x.selection.ref.current[0].kind,'container')
 assert.deepEqual(x.messages.at(-1),{type:'os-set-selected',ids:['section-hero']})
 x.setSelectedItems([selected('hero-title'),selected('section-hero')]);x.actions.focusSelectedItem('hero-title');assert.equal(x.selection.ref.current.at(-1)?.id,'hero-title')
 x.actions.removeSelectedItem('section-hero');assert.deepEqual(x.messages.at(-1),{type:'os-set-selected',ids:['hero-title']})
 x.actions.patchSelectedItem('hero-title',old=>({...old,text:'Updated'}));assert.equal(x.selection.ref.current[0].text,'Updated')
 x.actions.clearSelection();assert.deepEqual(x.messages.at(-1),{type:'os-set-selected',ids:[]});assert.equal(x.commits.length,0)
 x.actions.toggleEditMode();assert.equal(x.edit.ref.current,false);assert.equal(x.dirty.ref.current,false);assert.equal(x.liveManualPreviewSite.current,null);assert.equal(x.wave.ref.current,1);assert.equal(x.notice.ref.current,'Saved changes (V4).')
 const y=fixture({...normalizeSite(original),about:true,sections:['hero','about']},selected('about-title'))
 y.actions.toggleAboutSection();assert.equal(y.commits.length,1);assert.equal(y.siteRef.current.about,false);assert(!y.siteRef.current.sections.includes('about'));assert.equal(y.selection.ref.current.length,0)
 const blocked=fixture({...normalizeSite(original),buildPhase:'awaiting-clarification'},null,false,false)
 blocked.actions.toggleEditMode();assert.equal(blocked.edit.ref.current,false);assert.equal(blocked.logs.length,0)
})
test('extracted movement uses the existing exact active-page and card identities',()=>{
 const base=normalizeSite(structuredClone(original)),page=getActivePage(base),section=page.sections[0]
 assert(page.sections.length>1);const x=fixture(base,selected('section-'+section));x.actions.moveSelectedElement(1)
 assert.equal(x.commits.length,1);assert.equal(getActivePage(x.siteRef.current).sections[1],section)
 const card=base.journeys[0].id,y=fixture(base,selected('card-'+card));y.actions.moveSelectedElement(1);assert.equal(y.siteRef.current.journeys[1].id,card)
 const row=base.heroOrder[0],z=fixture(base,selected('hero-'+row));z.actions.moveSelectedElement(1);assert.equal(z.siteRef.current.heroOrder[1],row)
})
test('extracted actual property/preview actions commit only exact targets and keep live-edit routing',async()=>{
 const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},plugins:[{name:'synthetic-workspace-auth',enforce:'pre',transform(_s,id){if(id.endsWith('/src/firebase.ts'))return 'export const auth={currentUser:null};'}}]})
 try{
  const {workspaceElementMutationActions}=await vite.ssrLoadModule('/src/workspaceElementMutationActions.ts'),x=fixture(undefined,selected('hero-title'))
  const actions=workspaceElementMutationActions({siteRef:x.siteRef,selectedItemsRef:x.selection.ref,activeProjectIdRef:{current:'fixture'},editModeRef:{current:true},hoverPreviewSite:null,iframeRef:x.iframeRef,setEditDirty:x.dirty.set,setNotice:x.notice.set,commitSite:x.commitSite,addLog:x.addLog,patchSelectedItem:x.actions.patchSelectedItem})
  const before=x.siteRef.current;actions.updateElementStyle('hero-title',{width:'180px'},'Hero title');assert.equal(x.siteRef.current.styles['hero-title'].width,'180px');assert.equal(x.commits.at(-1)?.args.at(-1),true);assert.deepEqual(x.messages.at(-1),{type:'os-preview-style',id:'hero-title',patch:{width:'180px'}});assert.deepEqual(x.siteRef.current.styles['hero-subtitle'],before.styles['hero-subtitle'])
  actions.updateElementText('hero-title','New exact title');assert.equal(x.siteRef.current.title,'New exact title');assert.equal(x.selection.ref.current[0].text,'New exact title');assert.deepEqual(x.messages.at(-1),{type:'os-preview-text',id:'hero-title',text:'New exact title'})
  const count=x.commits.length;actions.updateElementText('hero-title','New exact title');assert.equal(x.commits.length,count)
  actions.updateElementLink('hero-cta',' #pricing ');assert.equal(x.siteRef.current.linkOverrides?.['hero-cta'],'#pricing');actions.updateElementLink('hero-cta',undefined);assert.equal(x.siteRef.current.linkOverrides?.['hero-cta'],undefined)
  actions.applyMediaUrl('hero-img',' https://example.test/fixture.mp4 ');assert.deepEqual(x.siteRef.current.mediaOverrides['hero-img'],{src:'https://example.test/fixture.mp4',kind:'video'})
  actions.previewElementAnimation('hero-img',{scroll:'genie-scroll'});assert.deepEqual(x.messages.at(-1),{type:'os-preview-anim',id:'hero-img',anim:{scroll:'genie-scroll'}})
  actions.replayElementAnimation('hero-img');assert.deepEqual(x.messages.at(-1),{type:'os-replay-anim',id:'hero-img'})
  actions.resetElementOverrides('hero-img');assert.equal(x.siteRef.current.mediaOverrides['hero-img'],undefined)
  const same=x.commits.length;actions.applyMediaFile('hero-img',new File(['invalid'],'invalid.txt',{type:'text/plain'}));assert.equal(x.commits.length,same);assert.match(x.notice.ref.current,/Choose an image or video/)
 }finally{await vite.close()}
})
