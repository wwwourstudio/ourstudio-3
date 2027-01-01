import test from 'node:test'
import assert from 'node:assert/strict'
import {original,type Site,type Version,type Message,type SelectedElement} from '../src/builderData'
import {workspacePageActions} from '../src/workspace-interaction/workspacePageActions'

test('page creation, switching and removal preserve exact unrelated site properties and commit boundaries',()=>{
 const base:Site={...structuredClone(original),pages:[{id:'home',name:'Home',slug:'home',sections:['pricing']},{id:'about',name:'About',slug:'about',sections:['faq']}],activePageId:'home',sections:['pricing']}
 const siteRef={current:base},versionsRef={current:[{site:base,label:'Initial'}] as Version[]},currentRef={current:0},lastScrollYRef={current:11}
 let revisions=0,selected:SelectedElement[]|undefined,open=true,notice='',name='Team',hover:Site|null=null
 const commits:{site:Site;label:string}[]=[]
 const setter=<T>(get:()=>T,put:(v:T)=>void)=>(value:T|((v:T)=>T))=>put(typeof value==='function'?(value as (v:T)=>T)(get()):value)
 const scope={hoverPreviewSite:hover,messages:[] as Message[],currentRef,siteRef,versionsRef,setHoverPreviewSite:setter(()=>hover,v=>hover=v),setPagesOpen:setter(()=>open,v=>open=v),setVersions:setter(()=>versionsRef.current,v=>versionsRef.current=v),setSelectedItems:setter<SelectedElement[]>(()=>selected??[],v=>selected=v),lastScrollYRef,setRevision:setter(()=>revisions,v=>revisions=v),setNotice:setter(()=>notice,v=>notice=v),newPageName:name,setNewPageName:setter(()=>name,v=>name=v),commitSite:(site:Site,label:string)=>{commits.push({site,label});siteRef.current=site}}
 const actions=workspacePageActions(scope)
 actions.switchSitePage('missing');assert.equal(open,false);assert.equal(revisions,0);assert.equal(commits.length,0)
 actions.switchSitePage('about');assert.equal(siteRef.current.activePageId,'about');assert.deepEqual(siteRef.current.sections,['faq']);assert.equal(revisions,1);assert.equal(lastScrollYRef.current,0);assert.deepEqual(selected,[]);assert.equal(notice,'Viewing About page.');assert.equal(commits.length,0)
 actions.createSitePage();assert.equal(commits.length,1);assert.equal(commits[0].label,'Added Team page');assert.equal(name,'');assert.equal(siteRef.current.pages?.length,3)
 const created=siteRef.current.pages?.find(p=>p.slug==='team');assert.ok(created);assert.deepEqual(created.sections,['pricing','faq']);assert.equal(siteRef.current.title,base.title)
 actions.deleteSitePage(created.id);assert.equal(commits.length,2);assert.equal(siteRef.current.pages?.length,2);assert.equal(siteRef.current.activePageId,'home')
 actions.deleteSitePage('home');assert.equal(siteRef.current.pages?.length,1);actions.deleteSitePage('about');assert.equal(commits.length,3)
})
