import assert from 'node:assert/strict'
import test from 'node:test'
import {generateKeyPairSync} from 'node:crypto'
import {configuredOwnerCiTokenProvider,createOwnerCiPort} from '../src/server/githubOwnerCi'
import type {PrivateAdminStore} from '../src/server/firebasePrivateAdmin'
const repo='wwwourstudio/ourstudio-3',repoId=1514777180,base='a'.repeat(40),permissions={actions:'write',contents:'read',metadata:'read'} as const

test('actual CI port reuses scoped read grants, invalidates denied token, and validates fresh authority before dispatch',async()=>{
 const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048})
 const env={OURSTUDIO_OWNER_CI:'github-app-actions-only',OURSTUDIO_OWNER_CI_APP_ID:'123',OURSTUDIO_OWNER_CI_INSTALLATION_ID:'456',OURSTUDIO_OWNER_CI_APP_SLUG:'ourstudio-source',OURSTUDIO_OWNER_CI_APP_PRIVATE_KEY:privateKey.export({type:'pkcs8',format:'pem'}).toString()}
 const rows=new Map<string,Record<string,unknown>>(),store:PrivateAdminStore={get:async p=>rows.get(p)??null,transaction:async fn=>fn({get:async p=>rows.get(p)??null,set:(p,v)=>{rows.set(p,v)},create:(p,v)=>{assert(!rows.has(p));rows.set(p,v)}})}
 let mint=0,appReads=0,installationReads=0,statusReads=0,dispatches=0,denied=false,wide=false,rid=''
 const fetcher=(async(input,init)=>{
  const u=new URL(String(input)),header=new Headers(init?.headers).get('authorization')
  assert.equal(u.origin,'https://api.github.com')
  if(u.pathname==='/app'){assert.match(header??'',/^Bearer [^.]+\.[^.]+\.[^.]+$/);appReads++;return Response.json({id:123,slug:'ourstudio-source',owner:{login:'wwwourstudio'}})}
  if(u.pathname==='/app/installations/456'){installationReads++;return Response.json({id:456,app_id:123,account:{login:'wwwourstudio'},repository_selection:'selected',permissions:wide?{...permissions,contents:'write'}:permissions,suspended_at:null})}
  if(u.pathname.endsWith('/access_tokens')){mint++;assert.deepEqual(JSON.parse(String(init?.body)),{repository_ids:[repoId],permissions});return Response.json({token:'fixture-grant-'+mint,permissions,repositories:[{id:repoId,full_name:repo}],expires_at:new Date(Date.now()+3600000).toISOString()})}
  assert.equal(header,'Bearer fixture-grant-'+mint)
  if(u.pathname.endsWith('/git/ref/heads/main'))return Response.json({ref:'refs/heads/main',object:{type:'commit',sha:base}})
  if(u.pathname.endsWith('/dispatches')){dispatches++;rid=JSON.parse(String(init?.body)).inputs.request_id;assert.equal(mint>=2,true,'write must be freshly authorized, not cached read');return new Response(null,{status:204})}
  if(u.pathname.endsWith('/runs')){statusReads++;if(denied)return new Response(null,{status:401});return Response.json({workflow_runs:[{id:123,repository:{id:repoId,full_name:repo},event:'workflow_dispatch',head_branch:'main',head_sha:base,actor:{login:'ourstudio-source[bot]'},display_title:'Qualify source account-history-label '+rid,path:'.github/workflows/qualify-source.yml',html_url:'https://github.com/'+repo+'/actions/runs/123',status:'in_progress'}]})}
  throw Error('Unexpected provider path')
 }) as typeof fetch
 const grant=configuredOwnerCiTokenProvider(env,fetcher)!,port=createOwnerCiPort({uid:'owner',root:'test',store,grant,fetcher})
 assert.equal(await port.base(),base);assert.equal(await port.base(),base);assert.equal(mint,1);assert.equal(appReads,1);assert.equal(installationReads,1)
 const run=await port.dispatch({recipe:'account-history-label',base},async()=>true);assert(run);assert.equal(dispatches,1);assert.equal(mint,2)
 for(let i=0;i<3;i++)assert.equal((await port.status(base,run.requestId))?.state,'running')
 assert.equal(statusReads,3);assert.equal(mint,2)
 denied=true;await assert.rejects(()=>port.status(base,run.requestId));assert.equal(mint,2)
 denied=false;assert.equal((await port.status(base,run.requestId))?.state,'running');assert.equal(mint,3)
 wide=true;assert.equal(await port.dispatch({recipe:'account-history-label',base,candidateBranch:true},async()=>true),null);assert.equal(dispatches,1);assert.equal(mint,3);assert.equal(appReads,4);assert.equal(installationReads,4)
 assert.equal(await port.base(),null,'failed write revalidation clears prior read grant');assert.equal(mint,3)
 assert(!JSON.stringify([...rows.values()]).includes('fixture-grant-'))
})
