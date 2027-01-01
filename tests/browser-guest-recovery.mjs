// Actual browser application flow with isolated synthetic Google owner and exact manifest round-trip.
// This is a fixture boundary, NOT provider login or Firebase cloud proof.
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {original} from '../src/builderData.ts'
import {createBlankProject} from '../src/projectStorage.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const firebaseMock=`export const googleProvider=null,githubProvider=null,db={},OperationType={};export const handleFirestoreError=e=>{throw e};const listeners=new Set();const user={uid:'fixture-google-only',email:'synthetic@example.test',emailVerified:true,displayName:'Synthetic owner',photoURL:null,providerData:[{providerId:'google.com'}],getIdToken:async()=> 'fixture-only'};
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
const vite=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'synthetic-recovery-owner-fixture',enforce:'pre',transform(src,id){if(id.endsWith('/src/firebase.ts'))return firebaseMock;if(id.endsWith('/src/cloudProjects.ts'))return cloudMock;if(id.endsWith('/src/workspaceIdentityBoundary.tsx'))return src.replace('onAuthStateChanged(auth, user =>','auth.onAuthStateChanged(user =>');}}]})
await vite.listen();const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{for(const width of [1440,390,320]){
 const ctx=await browser.newContext({viewport:{width,height:width===1440?900:568},reducedMotion:'reduce'})
 const external=[];await ctx.route('**/*',route=>{if(new URL(route.request().url()).origin!==origin){external.push(route.request().url());return route.abort()}return route.continue()})
 const p={...createBlankProject('Synthetic device photography'),id:'proj-synthetic-recovery',versions:[{site:{...original,title:'Synthetic original',textOverrides:{...original.textOverrides,brand:'Synthetic photography'}},label:'Original'},{site:{...original,title:'Synthetic revised',textOverrides:{...original.textOverrides,brand:'Synthetic photography'}},label:'Revised'}],current:1,messages:[{prompt:'Synthetic photo input',reply:'Synthetic reply'}]}
 await ctx.addInitScript(p=>{if(window!==window.top)return;localStorage.setItem('ourstudio.onboarding-tour.v1',JSON.stringify({dismissed:true,completed:true,lastChapter:0}));if(localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]));localStorage.setItem('ourstudio.guest.activeProject.v2',p.id)},p)
 const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto(origin+'/builder?project='+p.id);await page.locator('[data-studio-route-scene="settled"]').waitFor({timeout:30000})
 const raw=await page.evaluate(()=>localStorage.getItem('ourstudio.guest.projects.v2'))
 await page.getByRole('button',{name:'Sign in',exact:true}).first().click()
 const dialog=page.getByRole('dialog',{name:'OurStudio account'});await dialog.waitFor()
 const google=dialog.getByRole('button',{name:/Google/i}).first()
 if(width===390)await page.evaluate(()=>window.__fixtureFailCopy=true)
 await google.click()
 if(width===390){
   await page.getByRole('button',{name:'Account menu'}).waitFor({timeout:30000})
   await page.waitForFunction(()=>Boolean(sessionStorage.getItem('ourstudio.guest.handoff.v1')))
   await page.getByRole('button',{name:'Account menu'}).click()
   await page.getByRole('menuitem',{name:'My sites'}).click()
   await page.getByText(/Could not verify the account copy/).waitFor({timeout:30000})
   assert.equal(await page.evaluate(()=>sessionStorage.getItem('fixture-owner-remote')),null)
   assert.equal(await page.evaluate(()=>localStorage.getItem('ourstudio.guest.projects.v2')),raw)
   await page.evaluate(()=>window.__fixtureFailCopy=false)
   await page.getByRole('button',{name:'Retry save'}).click()
 }
 assert.equal(await page.getByRole('button',{name:'Recover draft'}).count(),0)
 await page.waitForURL(/builder\?project=proj-recovered-/,{timeout:30000});const destination=page.url()
 await page.locator('[data-studio-route-scene="settled"]').waitFor({timeout:30000})
 assert.equal(await page.evaluate(()=>localStorage.getItem('ourstudio.guest.projects.v2')),raw)
 assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fixture-owner-remote')).length),1)
 assert.equal(await page.evaluate(()=>sessionStorage.getItem('ourstudio.guest.handoff.v1')),null)
 await page.reload();await page.locator('[data-studio-route-scene="settled"]').waitFor({timeout:30000});assert.equal(page.url(),destination)
 assert.equal(await page.getByRole('button',{name:'Recover draft'}).count(),0)
 assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fixture-owner-remote')).length),1);assert.equal(await page.evaluate(()=>localStorage.getItem('ourstudio.guest.projects.v2')),raw);assert.deepEqual(errors,[])
 if(width===1440){
   const initial=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fixture-owner-remote'))[0]);const initialManifest=JSON.parse(initial.bundle.manifest)
   const chat=page.getByRole('complementary',{name:'Studio chat'}),input=chat.getByRole('textbox',{name:'Describe a website change'}),frame=page.frameLocator('iframe[title$="website preview"]')
   await input.fill('Set the headline to “Verified owner edit”');await input.press('Enter')
   await frame.locator('[data-el="hero-title"]').filter({hasText:'Verified owner edit'}).waitFor({timeout:30000})
   await page.waitForFunction(()=>{const row=JSON.parse(sessionStorage.getItem('fixture-owner-remote'))[0],m=JSON.parse(row.bundle.manifest),msg=row.bundle.snapshots.find(s=>s.digest===m.messageRefs.at(-1));return JSON.parse(msg.body).localCopyExecution?.graph?.status==='verified-to-commit'},{},{timeout:30000})
   const saved=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fixture-owner-remote'))[0]);const manifest=JSON.parse(saved.bundle.manifest),version=JSON.parse(saved.bundle.snapshots.find(s=>s.digest===manifest.versionRefs[manifest.current]).body),last=JSON.parse(saved.bundle.snapshots.find(s=>s.digest===manifest.messageRefs.at(-1)).body)
   assert.equal(saved.id,initial.id);assert.equal(manifest.current,initialManifest.current+1);assert.equal(version.site.title,'Verified owner edit');assert.equal(last.localCopyExecution.projectId,saved.id);assert.equal(last.localCopyExecution.baseVersion,initialManifest.current);assert.equal(last.localCopyExecution.device,'local-cpu');assert(last.localCopyExecution.graph.notes.every(n=>n.state==='verified'));assert.equal(await page.evaluate(()=>localStorage.getItem('ourstudio.guest.projects.v2')),raw)
   await page.reload();await page.locator('[data-studio-route-scene="settled"]').waitFor({timeout:30000});await frame.locator('[data-el="hero-title"]').filter({hasText:'Verified owner edit'}).waitFor();assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fixture-owner-remote'))[0].bundle.revision),saved.bundle.revision);assert.equal(await page.evaluate(()=>localStorage.getItem('ourstudio.guest.projects.v2')),raw)
   console.log('PASS actual synthetic verified owner composer worker, exact private manifest version+receipt readback, reload and untouched guest storage')
   await input.fill('Set the headline color to #123456');await input.press('Enter')
   await page.waitForFunction(()=>{const row=JSON.parse(sessionStorage.getItem('fixture-owner-remote'))[0],m=JSON.parse(row.bundle.manifest),msg=row.bundle.snapshots.find(s=>s.digest===m.messageRefs.at(-1));return JSON.parse(msg.body).localStyleExecution?.graph?.status==='verified-to-commit'},{},{timeout:30000})
   const colored=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fixture-owner-remote'))[0]);const cm=JSON.parse(colored.bundle.manifest),cv=JSON.parse(colored.bundle.snapshots.find(s=>s.digest===cm.versionRefs[cm.current]).body),lastColor=JSON.parse(colored.bundle.snapshots.find(s=>s.digest===cm.messageRefs.at(-1)).body)
   const expected=structuredClone(version.site);expected.styles['hero-title']={...expected.styles['hero-title'],color:'#123456'}
   assert.equal(colored.id,saved.id);assert.equal(cm.current,manifest.current+1);assert.deepEqual(cv.site,expected);assert.equal(lastColor.localStyleExecution.projectId,colored.id);assert.equal(lastColor.localStyleExecution.baseVersion,manifest.current);assert.equal(lastColor.localStyleExecution.graph.recipe,'ourstudio.dojo.color-graph.v1');assert(lastColor.localStyleExecution.graph.notes.every(n=>n.state==='verified'))
   const heading=frame.locator('[data-el="hero-title"]');assert.equal(await heading.evaluate(el=>getComputedStyle(el).color),'rgb(18, 52, 86)');await page.reload();await page.locator('[data-studio-route-scene="settled"]').waitFor({timeout:30000});await heading.waitFor();assert.equal(await heading.evaluate(el=>getComputedStyle(el).color),'rgb(18, 52, 86)');assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fixture-owner-remote'))[0].bundle.revision),colored.bundle.revision);assert.equal(await page.evaluate(()=>localStorage.getItem('ourstudio.guest.projects.v2')),raw)
   console.log('PASS actual synthetic verified owner scoped color worker, exact one-property private version+receipt readback/reload, guest bytes preserved')
   await input.fill('Rename the site to “Verified Owner Studio”');await input.press('Enter')
   await frame.locator('[data-el=brand]').filter({hasText:'Verified Owner Studio'}).waitFor({timeout:30000})
   await page.waitForFunction(()=>{const row=JSON.parse(sessionStorage.getItem('fixture-owner-remote'))[0],m=JSON.parse(row.bundle.manifest),msg=row.bundle.snapshots.find(s=>s.digest===m.messageRefs.at(-1));return m.name==='Verified Owner Studio'&&JSON.parse(msg.body).localNameExecution?.graph?.status==='verified-to-commit'},{},{timeout:30000})
   const named=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fixture-owner-remote'))[0]),nm=JSON.parse(named.bundle.manifest),nv=JSON.parse(named.bundle.snapshots.find(s=>s.digest===nm.versionRefs[nm.current]).body),lastName=JSON.parse(named.bundle.snapshots.find(s=>s.digest===nm.messageRefs.at(-1)).body)
   const nameExpected=structuredClone(cv.site);nameExpected.textOverrides.brand='Verified Owner Studio';nameExpected.textOverrides['footer-brand']='Verified Owner Studio'
   assert.equal(named.id,colored.id);assert.equal(nm.current,cm.current+1);assert.deepEqual(nv.site,nameExpected);assert.equal(lastName.localNameExecution.projectId,named.id);assert.equal(lastName.localNameExecution.baseVersion,cm.current);assert.equal(lastName.localNameExecution.graph.recipe,'ourstudio.dojo.name-graph.v1');assert(lastName.localNameExecution.graph.notes.every(n=>n.state==='verified'));assert.equal(await page.evaluate(()=>localStorage.getItem('ourstudio.guest.projects.v2')),raw)
   await page.reload();await page.locator('[data-studio-route-scene="settled"]').waitFor({timeout:30000});await frame.locator('[data-el=brand]').filter({hasText:'Verified Owner Studio'}).waitFor();assert(await page.getByRole('button',{name:'Verified Owner Studio site switcher'}).isVisible());assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fixture-owner-remote'))[0].bundle.revision),named.bundle.revision);assert.equal(await page.evaluate(()=>localStorage.getItem('ourstudio.guest.projects.v2')),raw)
   console.log('PASS actual synthetic verified owner rename worker exact header/footer and durable private site name, no headline/page changes, readback reload, guest bytes preserved')


 }
 console.log('PASS actual Chromium',width,'automatic exact fixture save, reload, no banner or duplicate; external blocked',external.length)
 await ctx.close()
}
 const stale=await browser.newContext({viewport:{width:390,height:720},reducedMotion:'reduce'})
 await stale.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort())
 const preserved={...createBlankProject('Former guest draft'),id:'proj-former-guest',versions:[{site:original,label:'Saved'}],current:0,messages:[{prompt:'Former',reply:'Guest'}]}
 await stale.addInitScript(p=>{
   if(window!==window.top)return
   localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]))
   localStorage.setItem('ourstudio.guest.activeProject.v2',p.id)
   localStorage.setItem('ourstudio.guest.claim.v1:'+p.id,'different-owner')
   sessionStorage.setItem('fixture-auth','yes')
   sessionStorage.setItem('ourstudio.guest.handoff.v1',JSON.stringify({owner:'different-owner',sourceId:p.id,digest:'a'.repeat(64)}))
 },preserved)
 const existing=await stale.newPage()
 await existing.goto(origin);await existing.locator('[data-studio-route-scene="settled"]').waitFor({timeout:30000})
 assert.equal(await existing.getByRole('button',{name:'Recover draft'}).count(),0)
 assert.equal(await existing.evaluate(()=>sessionStorage.getItem('fixture-owner-remote')),null)
 assert.equal(await existing.evaluate(()=>JSON.parse(sessionStorage.getItem('ourstudio.guest.handoff.v1')).owner),'different-owner')
 await stale.close()
 console.log('PASS restored signed-in owner never imports unrelated stale guest draft or mismatched pending handoff')
 const tabs=await browser.newContext({viewport:{width:390,height:720},reducedMotion:'reduce'})
 await tabs.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort())
 const [tabA,tabB]=await Promise.all([tabs.newPage(),tabs.newPage()])
 await Promise.all([tabA.goto(origin),tabB.goto(origin)])
 await Promise.all([tabA.locator('[data-studio-route-scene="settled"]').waitFor(),tabB.locator('[data-studio-route-scene="settled"]').waitFor()])
 const race={...preserved,id:'proj-concurrent-guest'}
 await tabA.evaluate(p=>{localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]));localStorage.setItem('ourstudio.guest.activeProject.v2',p.id)},race)
 const results=await Promise.all([tabA,tabB].map((tab,index)=>tab.evaluate(async({race,index})=>{
   const {bindGuestHandoff}=await import('/src/guestDraftRecovery.ts')
   try{await bindGuestHandoff(race,'fixture-contender-'+index,localStorage,sessionStorage);return true}catch{return false}
 },{race,index})))
 assert.equal(results.filter(Boolean).length,1)
 await tabs.close()
 console.log('PASS actual two-browser-tab exclusive guest ownership claim, exactly one destination accepted')
}finally{await browser.close();await vite.close()}
