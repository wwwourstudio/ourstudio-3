// Actual browser application flow with isolated synthetic Google owner and exact manifest round-trip.
// This is a fixture boundary, NOT provider login or Firebase cloud proof.
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {original} from '../src/builderData.ts'
import {preparePrivateProject} from '../src/privateProjectManifest.ts'
import {composeInitialPreview} from '../src/initialPreviewGraph.ts'
import {createBlankProject} from '../src/projectStorage.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.VITE_OURSTUDIO_STAGING_DRAFT_STORAGE='firebase-owner-direct'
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
try{
 for(const width of [1440,390,320]){
  const ctx=await browser.newContext({viewport:{width,height:width===1440?900:844},reducedMotion:'reduce'}),posts=[],errors=[]
  await ctx.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin)return r.abort();if(r.request().method()==='POST')posts.push(r.request().url());return r.continue()})
  const site=structuredClone(original),project={...createBlankProject('Synthetic owner DNA'),id:'proj-owner-dna-fixture',versions:[{site,label:'Before'}],current:0,messages:[]},bundle=await preparePrivateProject(project)
  await ctx.addInitScript(({project,bundle})=>{if(window!==top||sessionStorage.getItem('fixture-auth'))return;localStorage.setItem('ourstudio.onboarding-tour.v1',JSON.stringify({completed:true,dismissed:true,lastChapter:0}));sessionStorage.setItem('fixture-auth','yes');sessionStorage.setItem('fixture-owner-remote',JSON.stringify([{id:project.id,bundle}]));localStorage.setItem('ourstudio.guest.projects.v2','[]')},{project,bundle})
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(origin+'/builder?project='+project.id);await page.locator('[data-studio-route-scene="settled"]').waitFor({timeout:30000});const chat=page.getByRole('complementary',{name:'Studio chat'})
  if(width<1024&&await page.getByRole('button',{name:'Open chat'}).isVisible())await page.getByRole('button',{name:'Open chat'}).click()
  const summary=chat.getByRole('region',{name:'Site DNA',exact:true}),trigger=summary.getByRole('button',{name:'Edit Site DNA'}),dialog=page.getByRole('dialog',{name:'Site DNA',exact:true}),panel=dialog.getByLabel('Editable brand parameters')
  await trigger.click();await panel.waitFor({timeout:30000});assert.equal(await summary.locator('details').count(),0)
  const save=panel.getByRole('button',{name:'Apply parameters'});assert(await save.isDisabled())
  const remote=()=>page.evaluate(()=>{const row=JSON.parse(sessionStorage.getItem('fixture-owner-remote'))[0];const m=JSON.parse(row.bundle.manifest);return {current:m.current,site:JSON.parse(row.bundle.snapshots.find(x=>x.digest===m.versionRefs[m.current]).body).site,revision:row.bundle.revision}})
  const prior=await remote();await panel.getByRole('textbox',{name:'Canvas text hex',exact:true}).fill('#eeeeee');assert(await save.isDisabled());assert.equal((await remote()).revision,prior.revision)
  await panel.getByRole('button',{name:'Reset',exact:true}).click();await panel.getByRole('textbox',{name:'Accent hex',exact:true}).fill('#7dd3fc');assert(await save.isEnabled())
  await save.click();await page.waitForFunction(()=>JSON.parse(JSON.parse(sessionStorage.getItem('fixture-owner-remote'))[0].bundle.manifest).current===1,{}, {timeout:12000}).catch(async error=>{console.log('OWNER DNA failure:',await dialog.innerText(),await page.locator('body').innerText(),JSON.stringify(await remote()).slice(0,300));throw error});const after=await remote();assert.notEqual(after.revision,prior.revision);assert.equal(after.site.accent,'#7dd3fc');assert.deepEqual(after.site.textOverrides,site.textOverrides);assert.deepEqual(after.site.logo,site.logo);assert.equal(await page.evaluate(()=>localStorage.getItem('ourstudio.guest.projects.v2')),'[]')
  await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>document.activeElement?.textContent?.trim()),'Edit Site DNA')
  await page.reload();await page.locator('[data-studio-route-scene="settled"]').waitFor({timeout:30000});if(width<1024&&await page.getByRole('button',{name:'Open chat'}).isVisible())await page.getByRole('button',{name:'Open chat'}).click()
  await trigger.click();await panel.waitFor();assert.equal(await panel.getByRole('textbox',{name:'Accent hex',exact:true}).inputValue(),'#7dd3fc')
  // Simulate failure before verified readback. The modal must not claim success or change the stored owner revision.
  await page.evaluate(()=>window.__fixtureFailCopy=true);await panel.getByRole('textbox',{name:'Accent hex',exact:true}).fill('#ddddaa');assert(await save.isEnabled());await save.click();await page.waitForFunction(()=>document.body.innerText.includes('fixture readback failure')||document.body.innerText.includes('exact parameters could not be saved'),{}, {timeout:30000});assert.equal((await remote()).revision,after.revision)
  assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>localStorage.getItem('ourstudio.guest.projects.v2')),'[]')
  await ctx.close();console.log('PASS actual synthetic signed owner Site DNA exact CAS save, readback/reload, refusal, no guest leak',width)
 }
}finally{await browser.close();await vite.close()}
