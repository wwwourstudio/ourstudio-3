import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {realpathSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createServer} from 'vite'
import {buildExactSourceModuleGraph} from '../src/server/sourceModuleGraphReader.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const revision='a'.repeat(40),tree='b'.repeat(40),path='src/components/Existing.ts',shadow='src/components/ShadowCard.tsx',source='export const existing = 1\n',blob=createHash('sha1').update('blob '+Buffer.byteLength(source)+'\0'+source).digest('hex')
const root=realpathSync(mkdtempSync(join(tmpdir(),'component-chat-')))
mkdirSync(join(root,'src/components'),{recursive:true});writeFileSync(join(root,path),source);writeFileSync(join(root,shadow),source)
const graph=buildExactSourceModuleGraph(root,{revision,tree,files:[{path,sha:blob,mode:'100644'},{path:shadow,sha:blob,mode:'100644'}]},new AbortController().signal)
assert(graph)
const receipt={schema:'ourstudio.owner-source-diagnostics.v1',revision,tree,files:2,status:'clean',total:0,diagnostics:[],compiler:'typescript-noemit',outputDigest:'c'.repeat(64),sourceChanged:false,moduleGraph:graph}
const firebaseMock=`const user={uid:'fixture-component-chat-owner',emailVerified:true,email:'fixture@example.test',displayName:'Fixture',providerData:[],getIdToken:async()=>{throw Error('Unexpected token read')},getIdTokenResult:async()=>({claims:{platformAdmin:true}})};export const auth={currentUser:user};export const firebaseTarget={mode:'staging',draftStorage:'firebase-owner-direct',config:{projectId:'demo-fixture',firestoreDatabaseId:'(default)'}};export const googleProvider=null,githubProvider=null,db={},OperationType={};export function formatAuthError(e){return String(e)};export function handleFirestoreError(e){throw e};export const signInWithGoogle=async()=>{throw Error('Unexpected auth')},signInWithGithub=signInWithGoogle,signInWithEmail=signInWithGoogle,signUpWithEmail=signInWithGoogle,resetPassword=signInWithGoogle,sendVerificationEmail=signInWithGoogle,reloadCurrentUser=signInWithGoogle,updateUserDisplayName=signInWithGoogle,changeUserPassword=signInWithGoogle,deleteCurrentAccount=signInWithGoogle,signOutUser=signInWithGoogle;`
const queue=`export async function checkOwnerAdminGraphAccess(u){return u.uid==='fixture-component-chat-owner'};export async function readOwnerAdminGraph(){return {schema:'ourstudio.admin-work-queue.v1',root:'root',seedDigest:'0'.repeat(64),sourceRunner:'not-configured',planner:'deterministic-scaffold',nodes:[{id:'root',label:'Fixture',children:[],dependsOn:[],status:'planned',historical:null,workerId:'fixture',receipt:null}]}};export async function addOwnerAdminTask(){throw Error('Unexpected unrelated graph mutation')}`
const sourceCiMock=`const denied=async()=>{globalThis.__unexpectedCompile=(globalThis.__unexpectedCompile||0)+1;throw Error('Unexpected compile/publication')};export const runOwnerSourceDiagnostics=async()=>{globalThis.__audits=(globalThis.__audits||0)+1;return (${JSON.stringify(receipt)})};export const qualifyOwnerModuleCreation=denied,qualifyOwnerSourceLeaves=denied,readOwnerSourceMain=async()=>'${revision}',checkOwnerSourcePublish=denied,locateOwnerSource=denied`
const vite=await createServer({cacheDir:'.vite-component-chat-review',server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'isolated-chat-owner-fixture',enforce:'pre',transform(_s,id){if(id.endsWith('/src/firebase.ts'))return firebaseMock;if(id.endsWith('/src/firebaseOwnerAdminGraph.ts'))return queue;if(id.endsWith('/src/ownerSourceCiClient.ts'))return sourceCiMock}}]})
await vite.listen();const base='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
try{
 for(const width of [1440,390,320]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[],posts=[],unknown=[],workers=[];let github=0
  page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(e.message));page.on('worker',w=>workers.push(w.url()))
  await page.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());if(q.method()!=='GET'){posts.push(q.url());return r.abort()}

   if(u.origin==='https://api.github.com'){github++;const p=u.pathname
    const data=p.endsWith('/git/ref/heads/main')?{ref:'refs/heads/main',object:{type:'commit',sha:revision}}:p.endsWith('/git/commits/'+revision)?{sha:revision,tree:{sha:tree}}:p.endsWith('/git/trees/'+tree)?{sha:tree,truncated:false,tree:[path,shadow].map(path=>({path,type:'blob',mode:'100644',sha:blob,size:Buffer.byteLength(source)}))}:p.endsWith('/git/blobs/'+blob)?{sha:blob,encoding:'base64',size:Buffer.byteLength(source),content:Buffer.from(source).toString('base64')}:null
    if(!data){unknown.push(q.url());return r.abort()}return r.fulfill({json:data,headers:{'access-control-allow-origin':'*'}})
   }
   if(u.origin===base)return r.continue();unknown.push(q.url());return r.abort()
  })
  await page.goto(base+'/tests/browser-component-model-chat-fixture.html');await page.getByText(/Encrypted local conversation restored|Encrypted local conversation saved/).first().waitFor()
  const box=page.getByRole('textbox',{name:'Ask Dojo'}),card=page.getByRole('region',{name:'Component view model review'}),request=async()=>{await box.fill('Create a component view model for a release summary card');await box.press('Enter');await card.waitFor()}
  await request();assert(await card.getByRole('button',{name:'Review candidate'}).isDisabled());assert.equal(await page.evaluate(()=>window.__audits||0),0);assert.equal(github,0);assert.equal(workers.length,0)
  await card.getByRole('button',{name:'Audit source code'}).click();await card.getByLabel('Importing component').locator('option', {hasText:path}).waitFor({state:'attached',timeout:120000});assert.equal(await page.evaluate(()=>window.__audits||0),1)
  const fill=async(name)=>{await card.getByLabel('New component name').fill(name);await card.getByLabel('Heading').fill('Release summary');await card.getByLabel('Importing component').selectOption('source-region:'+path+':0');await card.getByLabel('Display label').fill('Title');await card.getByLabel('Unique row ID').fill('title');await card.getByLabel('Data field name').fill('name');await card.getByLabel('Empty text fallback').fill('Untitled');await card.getByRole('button',{name:'Review candidate'}).click()}
  await fill('CancelledSummaryCard');await card.getByRole('button',{name:'Cancel'}).click();await card.waitFor({state:'hidden'});assert.equal(workers.length,0)
  await request();await fill('ReleaseSummaryCard');assert.equal(workers.length,0);assert.equal(github,0)
  await card.getByRole('button',{name:'Confirm and prepare candidate'}).click()
  await page.getByText(/Neo verified and saved the exact candidate/).first().waitFor({timeout:30000})
  const history=await page.evaluate(()=>window.candidateHistory()),record=history.records.find(r=>r.path==='src/components/ReleaseSummaryCard.ts')??history.records[0]
  assert.equal(history.records.length,1);assert(record)
  const artifact=await page.evaluate(d=>window.readCandidate(d),record.digest);assert.equal(artifact.binding.leaf,'design-26');assert.equal(artifact.binding.workerReceipts.length,3);assert.equal(artifact.binding.status,'candidate-verified-not-compiled');assert(!artifact.receipt);assert.equal(artifact.candidate.creation.path,'src/components/ReleaseSummaryCard.ts');assert.equal(artifact.before,source.slice(0,graph.files.find(f=>f.path===path).regions[0].end));assert.equal(artifact.candidate.importer.replacement,'export { buildReleaseSummaryCard } from "./ReleaseSummaryCard";\n'+artifact.before)
  assert.equal(workers.length,3);assert(github>0)
  await box.fill('I confirm this component view model: '+JSON.stringify({goal:{schema:'ourstudio.component-model-goal.v1',name:'ShadowCard',heading:'Shadow',rows:[{kind:'text',id:'title',label:'Title',field:'name',fallback:'Untitled'}]},importerId:'source-region:'+path+':0'}));await box.press('Enter');await page.getByText(/Stale graph or creation path collision/).first().waitFor();assert.equal(workers.length,3)
  await request();await fill('StaleSummaryCard');await page.getByRole('button',{name:'Change displayed Matrix revision'}).click();await card.getByText(/protected owner or source graph changed/).waitFor();assert.equal(await card.getByRole('button',{name:'Confirm and prepare candidate'}).count(),0);await card.getByRole('button',{name:'Cancel'}).click();assert.equal(workers.length,3)
  // Current displayed revision 1 while encrypted store remains revision 0.
  await request();await fill('WrongRevisionSummaryCard');await card.getByRole('button',{name:'Confirm and prepare candidate'}).click();await page.getByText(/Reviewed Matrix revision changed/).first().waitFor();assert.equal(workers.length,3)
  assert.equal((await page.evaluate(()=>window.candidateHistory())).records.length,1)
  assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>window.__unexpectedCompile||0),0)
  console.log('PASS actual protected Admin chat',width,'natural request → audit picker → cancel → exact review/confirm → 3 real workers → encrypted candidate; stale display/store denied, zero network writes');await page.close()
 }
}finally{await browser.close();await vite.close();rmSync(root,{recursive:true,force:true})}
