// Actual browser deletion action with a synthetic owner/remote fixture only.
// This is a fixture boundary, NOT provider login or Firebase cloud proof.
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {original} from '../src/builderData.ts'
import {createBlankProject} from '../src/projectStorage.ts'
import {preparePrivateProject} from '../src/privateProjectManifest.ts'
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
export async function syncUserProfile(){};export async function deleteCloudProject(u,id,revision){assertOwner(u);if(window.__failDelete)throw Error('fixture denied');const list=state(),row=list.find(x=>x.id===id);if(!row||row.bundle.revision!==revision)throw Error('stale');sessionStorage.setItem('fixture-archived',JSON.stringify(row));sessionStorage.setItem(key,JSON.stringify(list.filter(x=>x.id!==id)))};export async function listPublishedSites(){return []};export async function loadPublishedSite(){return null};export async function publishSiteToCloud(){throw Error('fixture denied')};export async function unpublishSiteFromCloud(){throw Error('fixture denied')};export const sanitizeSlug=s=>s;`
const vite=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'synthetic-recovery-owner-fixture',enforce:'pre',transform(src,id){if(id.endsWith('/src/firebase.ts'))return firebaseMock;if(id.endsWith('/src/cloudProjects.ts'))return cloudMock;if(id.endsWith('/src/workspaceIdentityBoundary.tsx'))return src.replace('onAuthStateChanged(auth, user =>','auth.onAuthStateChanged(user =>');}}]})
await vite.listen();const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})

try{for(const width of [1440,390]){
 const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'})
 await ctx.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort())
 const p={...createBlankProject('Synthetic deletion target'),id:'proj-fixture-delete-ui',versions:[{site:original,label:'Saved version'}],current:0,messages:[{prompt:'Fixture only',reply:'Preserved'}]}
 const bundle=await preparePrivateProject(p)
 await ctx.addInitScript(({id,bundle})=>{if(window!==window.top||sessionStorage.getItem('fixture-auth'))return;sessionStorage.setItem('fixture-auth','yes');sessionStorage.setItem('fixture-owner-remote',JSON.stringify([{id,bundle}]))},{id:p.id,bundle})
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto(origin+'/builder?project='+p.id)
 const switcher=page.getByRole('button',{name:'Synthetic deletion target site switcher'})
 await switcher.waitFor({timeout:30000});await page.locator('[data-studio-route-scene="settled"]').waitFor()
 await switcher.click()
 const trash=page.getByRole('button',{name:'Delete Synthetic deletion target',exact:true})
 await trash.waitFor()
 const cancelPrompt=page.waitForEvent('dialog');const cancelClick=trash.click();const canceled=await cancelPrompt;assert.match(canceled.message(),/Delete Synthetic deletion target/);await canceled.dismiss();await cancelClick
 assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fixture-owner-remote')).length),1)
 assert.equal(await page.evaluate(()=>sessionStorage.getItem('fixture-archived')),null)
 const confirmDelete=async()=>{const pending=page.waitForEvent('dialog');const click=trash.click();const prompt=await pending;assert.match(prompt.message(),/Delete Synthetic deletion target/);await prompt.accept();await click}
 await page.evaluate(()=>window.__failDelete=true);await confirmDelete()
 await page.getByText(/Could not verify site deletion/).waitFor()
 assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fixture-owner-remote')).length),1)
 await page.evaluate(()=>window.__failDelete=false)
 await confirmDelete()
 await page.getByText('Deleted Synthetic deletion target.').waitFor({timeout:30000})
 assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fixture-owner-remote')).length),0)
 assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fixture-archived')).bundle.revision),bundle.revision)
 assert.equal(await trash.count(),0)
 await page.reload();await page.locator('[data-studio-route-scene="settled"]').waitFor({timeout:30000});assert.equal(await switcher.count(),0)
 assert.deepEqual(errors,[]);await ctx.close()
 console.log('PASS actual Chromium',width,'cancel no-op; delete denied preserves visible exact site; retry verified terminal archive, sole site removed, reload never restores it')
}}finally{await browser.close();await vite.close()}
