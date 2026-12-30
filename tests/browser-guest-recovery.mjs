// Actual browser application flow with isolated synthetic Google owner and exact manifest round-trip.
// This is a fixture boundary, NOT provider login or Firebase cloud proof.
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {original} from '../src/builderData.ts'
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
const vite=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'synthetic-recovery-owner-fixture',enforce:'pre',transform(src,id){if(id.endsWith('/src/firebase.ts'))return firebaseMock;if(id.endsWith('/src/cloudProjects.ts'))return cloudMock;if(id.endsWith('/src/App.tsx'))return src.replace('onAuthStateChanged(auth, user =>','auth.onAuthStateChanged(user =>');}}]})
await vite.listen();const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{for(const width of [1440,390,320]){
 const ctx=await browser.newContext({viewport:{width,height:width===1440?900:568},reducedMotion:'reduce'})
 const external=[];await ctx.route('**/*',route=>{if(new URL(route.request().url()).origin!==origin){external.push(route.request().url());return route.abort()}return route.continue()})
 const p={...createBlankProject('Synthetic device photography'),id:'proj-synthetic-recovery',versions:[{site:{...original,title:'Synthetic original',textOverrides:{...original.textOverrides,brand:'Synthetic photography'}},label:'Original'},{site:{...original,title:'Synthetic revised',textOverrides:{...original.textOverrides,brand:'Synthetic photography'}},label:'Revised'}],current:1,messages:[{prompt:'Synthetic photo input',reply:'Synthetic reply'}]}
 await ctx.addInitScript(p=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]));localStorage.setItem('ourstudio.guest.activeProject.v2',p.id)},p)
 const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto(origin+'/builder?project='+p.id);await page.locator('[data-studio-route-scene="settled"]').waitFor({timeout:30000})
 const raw=await page.evaluate(()=>localStorage.getItem('ourstudio.guest.projects.v2'))
 await page.getByRole('button',{name:'Sign in',exact:true}).first().click()
 const dialog=page.getByRole('dialog',{name:'OurStudio account'});await dialog.waitFor()
 const google=dialog.getByRole('button',{name:/Google/i}).first();await google.click()
 const recover=page.getByRole('button',{name:'Recover draft'});await recover.waitFor({timeout:30000})
 assert.equal(await page.evaluate(()=>sessionStorage.getItem('fixture-owner-remote')),null,'No automatic cloud copy')
 await recover.click();await page.getByRole('button',{name:'Copy draft',exact:true}).waitFor();assert(await page.getByText(/Synthetic device photography to synthetic@example.test/).isVisible());const panel=page.getByRole('complementary',{name:'Recover device draft'});const bounds=await panel.boundingBox();assert(bounds&&bounds.x>=0&&bounds.x+bounds.width<=width+1)
 await page.evaluate(()=>window.__fixtureFailCopy=true);await page.getByRole('button',{name:'Copy draft',exact:true}).click();await page.getByText(/Could not verify the account copy/).waitFor()
 assert.equal(await page.evaluate(()=>localStorage.getItem('ourstudio.guest.projects.v2')),raw);assert.equal(await page.evaluate(()=>sessionStorage.getItem('fixture-owner-remote')),null)
 await page.evaluate(()=>window.__fixtureFailCopy=false);await page.getByRole('button',{name:'Copy draft',exact:true}).click();await page.waitForURL(/builder\?project=proj-recovered-/,{timeout:30000});const destination=page.url();await page.locator('[data-studio-route-scene="settled"]').waitFor({timeout:30000})
 assert.equal(await page.evaluate(()=>localStorage.getItem('ourstudio.guest.projects.v2')),raw);assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fixture-owner-remote')).length),1)
 await page.reload();await page.locator('[data-studio-route-scene="settled"]').waitFor({timeout:30000});assert.equal(page.url(),destination)
 await page.getByRole('button',{name:'Recover draft'}).click();await page.getByRole('button',{name:'Copy draft',exact:true}).click();await page.getByRole('button',{name:'Recover draft'}).waitFor({state:'detached',timeout:30000});assert.equal(page.url(),destination)
 assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fixture-owner-remote')).length),1);assert.equal(await page.evaluate(()=>localStorage.getItem('ourstudio.guest.projects.v2')),raw);assert.deepEqual(errors,[])
 console.log('PASS actual Chromium',width,'explicit consent, failure preserves guest, successful exact fixture save, reload, repeat idempotent; external blocked',external.length)
 await ctx.close()
}}finally{await browser.close();await vite.close()}
