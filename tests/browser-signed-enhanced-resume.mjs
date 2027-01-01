// Actual browser application flow with isolated synthetic Google owner and exact manifest round-trip.
// This is a fixture boundary, NOT provider login or Firebase cloud proof.
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {createInlinePromptBrief} from '../src/promptBrief.ts'
import {preparePrivateProject} from '../src/privateProjectManifest.ts'
process.env.VITE_OURSTUDIO_STAGING_DRAFT_STORAGE='firebase-owner-direct'
import {createBlankProject} from '../src/projectStorage.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const firebaseMock=`const listeners=new Set();const user={uid:'fixture-google-only',email:'synthetic@example.test',emailVerified:true,displayName:'Synthetic owner',photoURL:null,providerData:[{providerId:'google.com'}],getIdToken:async()=> 'fixture-only'};
export const auth={currentUser:sessionStorage.getItem('fixture-auth')?user:null,onAuthStateChanged(callback){listeners.add(callback);queueMicrotask(()=>callback(this.currentUser));return()=>listeners.delete(callback)}};
export const firebaseTarget={mode:'staging',draftStorage:'firebase-owner-direct',config:{projectId:'fixture-only',firestoreDatabaseId:'(default)'}};
export async function signInWithGoogle(){auth.currentUser=user;sessionStorage.setItem('fixture-auth','yes');for(const listener of listeners)listener(user);return {user}}
export async function signOutUser(){auth.currentUser=null;sessionStorage.removeItem('fixture-auth');for(const listener of listeners)listener(null)}
export const formatAuthError=e=>String(e);export const reloadCurrentUser=async()=>true;export const changeUserPassword=async()=>{};export const deleteCurrentAccount=async()=>{};export const resetPassword=async()=>{};export const sendVerificationEmail=async()=>{};export const signInWithEmail=signInWithGoogle,signInWithGithub=signInWithGoogle,signUpWithEmail=signInWithGoogle;export const updateUserDisplayName=async()=>'';`
const cloudMock=`import {preparePrivateProject,restorePrivateProject} from '/src/privateProjectManifest.ts';import {auth} from '/src/firebase.ts';
const key='fixture-owner-remote';const assertOwner=u=>{if(auth.currentUser?.uid!==u.uid)throw Error('owner changed')};const state=()=>JSON.parse(sessionStorage.getItem(key)||'[]');
export async function loadCloudProjects(u){assertOwner(u);return await Promise.all(state().map(async row=>{const map=new Map(row.bundle.snapshots.map(s=>[s.digest,s]));return restorePrivateProject(row.id,row.bundle.manifest,row.bundle.revision,async digest=>map.get(digest),new Date().toISOString())}))}
export async function saveCloudProject(u,p){assertOwner(u);if(window.__fixtureFailCopy)throw Error('fixture readback failure');const list=state(),existing=list.find(row=>row.id===p.id);if(existing&&existing.bundle.revision!==p.cloudRevision)throw Error('conflict');const bundle=await preparePrivateProject(p);sessionStorage.setItem(key,JSON.stringify([{id:p.id,bundle},...list.filter(r=>r.id!==p.id)]));const readback=(await loadCloudProjects(u)).find(r=>r.id===p.id);if(readback.cloudRevision!==bundle.revision)throw Error('verification');return {revision:bundle.revision,compressedCount:0,savedBytes:0}}
export async function syncUserProfile(){};export async function deleteCloudProject(){throw Error('fixture denied')};export async function listPublishedSites(){return []};export async function loadPublishedSite(){return null};export async function publishSiteToCloud(){throw Error('fixture denied')};export async function unpublishSiteFromCloud(){throw Error('fixture denied')};export const sanitizeSlug=s=>s;`
const vite=await createServer({mode:'staging',server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'synthetic-recovery-owner-fixture',enforce:'pre',transform(src,id){if(id.endsWith('/src/firebase.ts'))return firebaseMock;if(id.endsWith('/src/cloudProjects.ts'))return cloudMock;if(id.endsWith('/src/workspaceIdentityBoundary.tsx'))return src.replace('onAuthStateChanged(auth, user =>','auth.onAuthStateChanged(user =>');}}]})
await vite.listen();const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})

const raw='Build a website for my business'
const enhanced=createInlinePromptBrief(raw).text
assert(enhanced.startsWith(raw+'\n\nBuild requirements: Introduce the business, explain what it offers and make it easy to get in touch.'))
const source={...createBlankProject('Untitled project',enhanced),id:'proj-synthetic-resume',homePlanning:false}
const bundle=await preparePrivateProject(source)
try{
 for(const scenario of ['fresh','interrupted']){
  const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
  const external=[],errors=[],posts=[]
  await context.route('**/*',route=>{if(new URL(route.request().url()).origin!==origin){external.push(route.request().url());return route.abort()}if(route.request().method()==='POST')posts.push(route.request().url());return route.continue()})
  await context.addInitScript(({scenario,id,bundle})=>{if(window!==window.top||sessionStorage.getItem('fixture-auth'))return;sessionStorage.setItem('fixture-auth','yes');if(scenario==='interrupted')sessionStorage.setItem('fixture-owner-remote',JSON.stringify([{id,bundle}]))},{scenario,id:source.id,bundle})
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message))
  const route=scenario==='interrupted'?'/builder?project='+source.id:'/'
  await page.goto(origin+route)
  await page.locator('[data-studio-route-scene="settled"]').waitFor({timeout:30000})
  if(scenario==='fresh'){
   const home=page.getByRole('textbox',{name:'What would you like to build?'})
   await home.fill(raw)
   await page.getByRole('button',{name:'Enhance prompt locally',exact:true}).click()
   await page.waitForFunction(text=>document.querySelector('textarea')?.value===text,enhanced,{timeout:10000})
   await home.press('Enter')
  }else{
   await page.getByText('Planning has not finished. Your original prompt is saved below; send it when you are ready to resume.',{exact:true}).waitFor()
   const input=page.getByRole('textbox',{name:'Describe a website change'})
   assert.equal(await input.inputValue(),enhanced)
   await input.press('Enter')
  }
  const result=await page.waitForFunction(()=>{const r=document.querySelector('[data-studio-route-scene="settled"]');if(!r)return false;const rows=JSON.parse(sessionStorage.getItem('fixture-owner-remote')||'[]');const active=new URL(location.href).searchParams.get('project');const row=rows.find(x=>x.id===active);if(!row)return false;const manifest=JSON.parse(row.bundle.manifest);const messages=row.bundle.snapshots.filter(x=>x.kind==='message').map(x=>JSON.parse(x.body));const hit=messages.find(x=>x.localPreviewExecution?.verified&&x.abChoices?.kind==='local-preview');return hit?{manifest,messages}:false},null,{timeout:30000}).then(h=>h.jsonValue()).catch(async e=>{console.log('FAIL',scenario,await page.locator('body').innerText(),await page.evaluate(()=>sessionStorage.getItem('fixture-owner-remote')));throw e})
  const verified=result.messages.find(m=>m.localPreviewExecution?.verified&&m.abChoices?.kind==='local-preview')
  assert(verified&&verified.prompt===enhanced&&verified.abChoices.locked===false)
  assert.equal(verified.abChoices.a.site.previewArt.graphic,'abstract')
  assert.notEqual(verified.abChoices.a.site.previewArt.composition,verified.abChoices.b.site.previewArt.composition)
  assert.deepEqual(verified.abChoices.a.site.pages,verified.abChoices.b.site.pages)
  assert.equal(result.manifest.initialPrompt,enhanced)
  assert.deepEqual(errors,[]);assert.deepEqual(posts,[])
  console.log('PASS',scenario,'exact enhanced brief retained in verified synthetic owner record',JSON.stringify(result.messages.map(m=>({preview:m.localPreviewExecution?.verified,questions:m.clarifyingQuestions?.length,receipt:!!m.localBuildPlan}))))
  await page.reload();await page.locator('[data-studio-route-scene="settled"]').waitFor({timeout:30000})
  assert.equal(await page.getByText('Planning has not finished. Your original prompt is saved below; send it when you are ready to resume.',{exact:true}).count(),0)
  const radio=page.getByRole('radiogroup',{name:'Preview draft direction'})
  await radio.getByRole('radio',{name:/Artwork-first stacked/}).click()
  await page.frameLocator('iframe[title$="website preview"]').locator('[data-art-composition="stacked"]').waitFor()
  await page.getByRole('button',{name:'Use B',exact:true}).click()
  await page.waitForFunction(()=>{const rows=JSON.parse(sessionStorage.getItem('fixture-owner-remote')||'[]');const active=new URL(location.href).searchParams.get('project');const row=rows.find(x=>x.id===active);if(!row)return false;const m=JSON.parse(row.bundle.manifest),messages=row.bundle.snapshots.filter(x=>x.kind==='message').map(x=>JSON.parse(x.body));const version=JSON.parse(row.bundle.snapshots.find(x=>x.digest===m.versionRefs[m.current]).body);return messages.some(x=>x.abChoices?.selected==='B'&&x.abChoices.locked===true)&&version.site.previewArt?.composition==='stacked'},null,{timeout:30000})
  await page.reload();await page.locator('[data-studio-route-scene="settled"]').waitFor({timeout:30000})
  await page.frameLocator('iframe[title$="website preview"]').locator('[data-art-composition="stacked"]').waitFor()
  assert.deepEqual(posts,[])
  console.log('PASS',scenario,'reviewed B reply persisted and reopened in exact signed owner fixture')
  await context.close()
 }
}finally{await browser.close();await vite.close()}
