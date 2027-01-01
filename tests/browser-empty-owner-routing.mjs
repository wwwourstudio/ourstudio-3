// Synthetic owner fixture with actual private manifest roundtrip; never real auth or Firebase.
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {original,normalizeSite} from '../src/builderData.ts'
import {preparePrivateProject} from '../src/privateProjectManifest.ts'
import {canonicalJson} from '../src/releaseProtocol.ts'
import {createHash} from 'node:crypto'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const firebaseMock=`const listeners=new Set();const user={uid:'fixture-google-only',email:'synthetic@example.test',emailVerified:true,displayName:'Synthetic owner',photoURL:null,providerData:[{providerId:'google.com'}],getIdToken:async()=> 'fixture-only'};
export const auth={currentUser:sessionStorage.getItem('fixture-auth')?user:null,onAuthStateChanged(callback){listeners.add(callback);queueMicrotask(()=>callback(this.currentUser));return()=>listeners.delete(callback)}};
export const googleProvider={},githubProvider={},db=null;export const firebaseTarget={mode:'staging',draftStorage:'firebase-owner-direct',config:{projectId:'fixture-only',firestoreDatabaseId:'(default)'}};
export async function signInWithGoogle(){auth.currentUser=user;sessionStorage.setItem('fixture-auth','yes');for(const listener of listeners)listener(user);return {user}}
export async function signOutUser(){auth.currentUser=null;sessionStorage.removeItem('fixture-auth');for(const listener of listeners)listener(null)}
export const formatAuthError=e=>String(e);export const reloadCurrentUser=async()=>true;export const changeUserPassword=async()=>{};export const deleteCurrentAccount=async()=>{};export const resetPassword=async()=>{};export const sendVerificationEmail=async()=>{};export const signInWithEmail=signInWithGoogle,signInWithGithub=signInWithGoogle,signUpWithEmail=signInWithGoogle;export const updateUserDisplayName=async()=>'';`
const cloudMock=`import {preparePrivateProject,restorePrivateProject} from '/src/privateProjectManifest.ts';import {auth} from '/src/firebase.ts';
const key='fixture-owner-remote';const assertOwner=u=>{if(auth.currentUser?.uid!==u.uid)throw Error('owner changed')};const state=()=>JSON.parse(sessionStorage.getItem(key)||'[]');
export async function loadCloudProjects(u){assertOwner(u);await new Promise(r=>setTimeout(r,1200));if(sessionStorage.getItem('fixture-read-fail'))throw Error('fixture unavailable');return await Promise.all(state().map(async row=>{const map=new Map(row.bundle.snapshots.map(s=>[s.digest,s]));return restorePrivateProject(row.id,row.bundle.manifest,row.bundle.revision,async digest=>map.get(digest),new Date().toISOString())}))}
export async function saveCloudProject(u,p){assertOwner(u);if(window.__fixtureFailCopy)throw Error('fixture readback failure');const list=state(),existing=list.find(row=>row.id===p.id);if(existing&&existing.bundle.revision!==p.cloudRevision)throw Error('conflict');const bundle=await preparePrivateProject(p);sessionStorage.setItem(key,JSON.stringify([{id:p.id,bundle},...list.filter(r=>r.id!==p.id)]));const readback=(await loadCloudProjects(u)).find(r=>r.id===p.id);if(readback.cloudRevision!==bundle.revision)throw Error('verification');return {revision:bundle.revision,compressedCount:0,savedBytes:0}}
export async function syncUserProfile(){};export async function deleteCloudProject(){throw Error('fixture denied')};export async function listPublishedSites(){return []};export async function loadPublishedSite(){return null};export async function publishSiteToCloud(){throw Error('fixture denied')};export async function unpublishSiteFromCloud(){throw Error('fixture denied')};export const sanitizeSlug=s=>s;`
const vite=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'synthetic-recovery-owner-fixture',enforce:'pre',transform(src,id){if(id.endsWith('/src/firebase.ts'))return firebaseMock;if(id.endsWith('/src/cloudProjects.ts'))return cloudMock;if(id.endsWith('/src/workspaceIdentityBoundary.tsx'))return src.replace('onAuthStateChanged(auth, user =>','auth.onAuthStateChanged(user =>');}}]})
await vite.listen();const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})

try{
for(const failed of [false,true]){
 const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'}),posts=[],errors=[]
 await ctx.route('**/*',route=>{const req=route.request(),u=new URL(req.url());if(req.method()!=='GET')posts.push(u.pathname);if(u.origin!==origin)return route.abort();return route.continue()})
 await ctx.addInitScript(failed=>{if(window!==top)return;sessionStorage.setItem('fixture-auth','yes');sessionStorage.setItem('fixture-owner-remote','[]');if(failed)sessionStorage.setItem('fixture-read-fail','yes')},failed)
 const p=await ctx.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));const route='/builder?project=stale-owner-site'
 await p.goto(origin+route,{waitUntil:'domcontentloaded'});await p.getByRole('status',{name:'Loading OurStudio'}).waitFor();assert.equal(p.url(),origin+route)
 if(failed){await p.getByRole('alert').getByText('Your private cloud workspace could not be loaded.').waitFor();assert.equal(p.url(),origin+route)}
 else{await p.locator('[data-studio-route-scene=settled][data-studio-route-view=home]').waitFor();await p.getByRole('textbox',{name:'What would you like to build?'}).waitFor();assert.equal(p.url(),origin+'/')}
 assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);console.log('PASS owner loading then '+(failed?'failed inventory preserved':'verified-empty inventory routed to index prompt'));await ctx.close()
}
}finally{await browser.close();await vite.close()}
