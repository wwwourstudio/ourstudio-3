// Integration check: exact local Vite builds only, no external provider access.
// Run explicitly on an isolated checkout; it deliberately replaces dist.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {spawnSync} from 'node:child_process'
import {existsSync,readFileSync} from 'node:fs'
import {STAGE_BUILD_MARKER,STAGE_MANIFEST,verifyRenderStage} from '../src/server/renderStageContract.ts'
const normal=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('VITE_OURSTUDIO_STAGING_')&&key!=='VITE_OURSTUDIO_FIREBASE_TARGET'))
const origin='https://ourstudio-stage-fixture.onrender.com'
const stage={...normal,NODE_ENV:'production',OURSTUDIO_RENDER_STAGE:'review-only',OURSTUDIO_RENDER_STAGE_ORIGIN:origin,RENDER_EXTERNAL_URL:origin,VITE_OURSTUDIO_STAGING_ORIGIN:origin,VITE_OURSTUDIO_STAGING_RENDER_ORIGIN:origin,VITE_OURSTUDIO_FIREBASE_TARGET:'staging',VITE_OURSTUDIO_STAGING_PROJECT_ID:'ourstudio-dojo-staging',VITE_OURSTUDIO_STAGING_DATABASE_ID:'(default)',VITE_OURSTUDIO_STAGING_API_KEY:'AIza'+'A'.repeat(35),VITE_OURSTUDIO_STAGING_APP_ID:'1:123456:web:abcd1234',VITE_OURSTUDIO_STAGING_MESSAGING_SENDER_ID:'123456',VITE_OURSTUDIO_STAGING_AUTH_DOMAIN:'ourstudio-dojo-staging.firebaseapp.com'}
const run=(command,args,env,expect)=>{const r=spawnSync(command,args,{env,encoding:'utf8',timeout:120000,maxBuffer:1024*1024});assert(!r.error);assert.equal(r.status===0,expect);return r}
const build=(env,mode,expect)=>run('./node_modules/.bin/vite',['build',...(mode?['--mode',mode]:[])],env,expect)
const fingerprint=(expect,env=stage)=>run(process.execPath,['--experimental-strip-types','scripts/render-stage-manifest.ts'],env,expect)
test('real normal build cannot be fingerprinted as staging, valid stage build binds exact config and origin',()=>{
 build(normal,null,true);assert(!existsSync('dist/'+STAGE_BUILD_MARKER));fingerprint(false);assert(!existsSync('dist/'+STAGE_MANIFEST))
 build(stage,null,false);assert(!existsSync('dist/'+STAGE_BUILD_MARKER))
 build({...stage,VITE_OURSTUDIO_STAGING_API_KEY:''},'staging',false)
 const direct={...stage,VITE_OURSTUDIO_STAGING_DRAFT_STORAGE:'firebase-owner-direct'}
 build(direct,'staging',true);assert(existsSync('dist/'+STAGE_BUILD_MARKER));assert.equal(JSON.parse(readFileSync('dist/'+STAGE_BUILD_MARKER,'utf8')).draftStorage,'firebase-owner-direct')
 fingerprint(true,direct);assert.equal(verifyRenderStage(direct,'dist').build.draftStorage,'firebase-owner-direct');assert.throws(()=>verifyRenderStage(stage,'dist'))
 // Return to the default review-only mode for the existing standalone HTTP smoke.
 build(stage,'staging',true);assert(existsSync('dist/'+STAGE_BUILD_MARKER));assert(!existsSync('dist/'+STAGE_MANIFEST))
 const marker=JSON.parse(readFileSync('dist/'+STAGE_BUILD_MARKER,'utf8'));assert.equal(marker.mode,'staging');assert.equal(marker.draftStorage,'server-review');assert.equal(marker.origin,origin);assert(!JSON.stringify(marker).includes(stage.VITE_OURSTUDIO_STAGING_API_KEY))
 fingerprint(false,{...stage,VITE_OURSTUDIO_STAGING_DRAFT_STORAGE:'firebase-owner-direct'});assert(!existsSync('dist/'+STAGE_MANIFEST))
 fingerprint(false,{...stage,VITE_OURSTUDIO_STAGING_API_KEY:'AIza'+'B'.repeat(35)});assert(!existsSync('dist/'+STAGE_MANIFEST))
 fingerprint(true);assert.deepEqual(verifyRenderStage(stage,'dist').build,marker)
 assert.throws(()=>verifyRenderStage({...stage,VITE_OURSTUDIO_STAGING_API_KEY:'AIza'+'B'.repeat(35)},'dist'))
 const alt='https://alternate-stage-fixture.onrender.com'
 assert.throws(()=>verifyRenderStage({...stage,OURSTUDIO_RENDER_STAGE_ORIGIN:alt,RENDER_EXTERNAL_URL:alt,VITE_OURSTUDIO_STAGING_ORIGIN:alt,VITE_OURSTUDIO_STAGING_RENDER_ORIGIN:alt},'dist'))
})
