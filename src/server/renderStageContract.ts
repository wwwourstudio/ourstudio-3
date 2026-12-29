/** Explicit review-only Render staging web service contract. No cloud secret or production runtime authority. */
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,lstatSync} from 'node:fs'
import {join} from 'node:path'
import {resolveStageFirebaseConfig,resolveStageDraftStorage} from '../firebaseTarget.ts'
export const STAGE_MANIFEST='ourstudio-render-stage.json'
export const STAGE_BUILD_MARKER='ourstudio-stage-build.json'
const stage='ourstudio-dojo-staging'
const fail=():never=>{throw Error('Render staging configuration or artifact mismatch')}
export function renderStageIdentity(env:NodeJS.ProcessEnv){
 const origin=env.OURSTUDIO_RENDER_STAGE_ORIGIN
 if(env.OURSTUDIO_RENDER_STAGE!=='review-only' || !origin || !/^https:\/\/[a-z0-9][a-z0-9-]*\.onrender\.com$/.test(origin)||origin!==env.RENDER_EXTERNAL_URL||origin!==env.VITE_OURSTUDIO_STAGING_ORIGIN||origin!==env.VITE_OURSTUDIO_STAGING_RENDER_ORIGIN||env.VITE_OURSTUDIO_FIREBASE_TARGET!=='staging'||env.VITE_OURSTUDIO_STAGING_PROJECT_ID!==stage||env.VITE_OURSTUDIO_STAGING_DATABASE_ID!=='(default)')fail()
 return {version:1 as const,origin,projectId:stage,databaseId:'(default)',runtime:'unavailable' as const,productionAuthorized:false as const}
}
/** The marker comes from the actual Vite build mode, not the later manifest command.
 * Its hash covers only the structurally validated public SDK target. No key is logged. */
export function stageBuildMarker(env:NodeJS.ProcessEnv,mode:string){
 if(mode!=='staging')fail()
 const origin=env.VITE_OURSTUDIO_STAGING_ORIGIN
 const config=resolveStageFirebaseConfig(env,origin)
 return {version:1 as const,mode:'staging' as const,origin,projectId:config.projectId,databaseId:config.firestoreDatabaseId,draftStorage:resolveStageDraftStorage(env),configDigest:createHash('sha256').update(JSON.stringify(config)).digest('hex')}
}
export function verifyStageBuildMarker(env:NodeJS.ProcessEnv,dir:string){
 const path=join(dir,STAGE_BUILD_MARKER),st=lstatSync(path);if(!st.isFile()||st.isSymbolicLink()||st.size>2048)fail()
 const expected=stageBuildMarker(env,'staging'),raw=JSON.parse(readFileSync(path,'utf8'))
 if(JSON.stringify(raw)!==JSON.stringify(expected))fail()
 return expected
}
export function stageArtifactDigest(dir:string){const hash=createHash('sha256');let files=0;let hasIndex=false
 function scan(rel:string){for(const name of readdirSync(join(dir,rel)).sort()){
  const p=rel?rel+'/'+name:name;if(p===STAGE_MANIFEST)continue;const absolute=join(dir,p),st=lstatSync(absolute)
  if(st.isSymbolicLink())fail();if(st.isDirectory()){scan(p);continue}if(!st.isFile()||++files>10000||st.size>32*1024*1024)fail();if(p==='index.html')hasIndex=true
  hash.update(JSON.stringify([p,st.size])).update('\0').update(createHash('sha256').update(readFileSync(absolute)).digest('hex')).update('\0')
 }}scan('');if(!hasIndex||files<2)fail();return hash.digest('hex')}
export function verifyRenderStage(env:NodeJS.ProcessEnv,dir:string){const identity=renderStageIdentity(env);if(env.NODE_ENV!=='production')fail();const raw=JSON.parse(readFileSync(join(dir,STAGE_MANIFEST),'utf8'));const expected={...identity,build:verifyStageBuildMarker(env,dir),artifactDigest:stageArtifactDigest(dir)};if(JSON.stringify(raw)!==JSON.stringify(expected))fail();return expected}
