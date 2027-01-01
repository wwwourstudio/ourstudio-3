import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createServer} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const path='src/components/Fixture.tsx',revision='a'.repeat(40),tree='b'.repeat(40),text='export function Example(){\n return 1\n}\n',blob=createHash('sha1').update('blob '+Buffer.byteLength(text)+'\0'+text).digest('hex')
const firebaseMock=`const user={uid:'fixture-owner',emailVerified:true,email:'fixture@example.test',displayName:'Fixture',providerData:[],getIdToken:async()=>{throw Error('Unexpected credential read')},getIdTokenResult:async()=>({claims:{platformAdmin:true}})};export const auth={currentUser:user};export const firebaseTarget={mode:'staging',draftStorage:'firebase-owner-direct',config:{projectId:'demo-fixture',firestoreDatabaseId:'(default)'}};export const googleProvider=null,githubProvider=null,db={},OperationType={};export function formatAuthError(e){return String(e)};export function handleFirestoreError(e){throw e};`
const vite=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'synthetic-owner',enforce:'pre',transform(_s,id){if(id.endsWith('/src/firebase.ts'))return firebaseMock;if(id.endsWith('/src/firebaseOwnerAdminGraph.ts'))return 'export async function checkOwnerAdminGraphAccess(u){return u.uid==="fixture-owner"}'}}]});await vite.listen()
const origin='http://127.0.0.1:'+vite.httpServer.address().port,browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE})
try{
 const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage(),calls=[],errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await context.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url())
  if(url.origin===origin)return route.continue()
  if(url.origin!=='https://api.github.com')return route.abort()
  assert.equal(req.method(),'GET');assert.equal(req.headers().authorization,undefined)
  const suffix=url.pathname.replace('/repos/wwwourstudio/ourstudio-3','');calls.push(suffix);let result
  if(suffix==='/git/commits/'+revision)result={sha:revision,tree:{sha:tree}}
  else if(suffix==='/git/trees/'+tree)result={sha:tree,truncated:false,tree:[{path,type:'blob',mode:'100644',sha:blob,size:Buffer.byteLength(text)},...Array.from({length:1200},(_,i)=>({path:'src/modules/File'+i+'.ts',type:'blob',mode:'100644',sha:blob,size:Buffer.byteLength(text)}))]}
  else if(suffix==='/git/blobs/'+blob)result={sha:blob,encoding:'base64',size:Buffer.byteLength(text),content:Buffer.from(text).toString('base64')}
  else throw Error('Unexpected GitHub path')
  return route.fulfill({status:200,headers:{'access-control-allow-origin':'*','content-type':'application/json'},body:JSON.stringify(result)})
 })
 await page.goto(origin+'/tests/candidate-diagnostic-viewer-fixture.html')
 await page.getByRole('button',{name:'Inspect source',exact:true}).click({timeout:30000})
 const panel=page.getByRole('region',{name:'Exact candidate diagnostic'});await panel.getByText('Read-only assembled candidate. Not current main; not published.').waitFor({timeout:30000})
 assert.match(await panel.getByLabel('Verified candidate diagnostic excerpt').innerText(),/return missingSymbol/)
 assert.match(await panel.innerText(),/Fixture.tsx:2:9 · TS2304/)
 assert.deepEqual(calls,['/git/commits/'+revision,'/git/trees/'+tree,'/git/blobs/'+blob])
 assert.deepEqual(errors,[])
 console.log('PASS actual Inspect source button → immutable historical candidate 1201-file tree → exact failed line, no main lookup, no external writes or page errors')
}finally{await browser.close();await vite.close()}
