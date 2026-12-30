/** Prepare private migration plan only. No cloud calls or rule deployment. */
import {readFileSync,writeFileSync,lstatSync,realpathSync} from 'node:fs'
import {resolve,relative,dirname,basename,isAbsolute} from 'node:path'
import {fileURLToPath} from 'node:url'
import {migrateOwnerAdminGraph} from '../src/server/ownerAdminGraphMigration.ts'
const repo=resolve(dirname(fileURLToPath(import.meta.url)),'..')
if(process.env.OURSTUDIO_GRAPH_TARGET!=='ourstudio-dojo-staging'||process.argv.length!==6||!isAbsolute(process.argv[2])||!isAbsolute(process.argv[5])||(process.argv[4]!=='-'&&!isAbsolute(process.argv[4])))throw Error('Explicit staging target, private seed, SHA, state or -, private absolute output required.')
const [seedPath,seedSha,statePath,out]=process.argv.slice(2),uid=readFileSync(0,'utf8').trim()
function privateFile(path:string){const s=lstatSync(path);if(!s.isFile()||s.isSymbolicLink()||(s.mode&0o077)!==0)throw Error('Private input required.');return readFileSync(path)}
const dest=resolve(realpathSync(dirname(out)),basename(out)),rel=relative(realpathSync(repo),dest);if(!rel.startsWith('..'+'/')&&rel!=='..')throw Error('Private output must remain outside repository.')
const plan=migrateOwnerAdminGraph(uid,privateFile(seedPath),seedSha,statePath==='-'?null:privateFile(statePath).toString('utf8'))
writeFileSync(dest,JSON.stringify({projectId:'ourstudio-dojo-staging',purpose:'owner-primary-admin-graph-migration',...plan}),{mode:0o600,flag:'wx'});console.log('Private owner-primary graph migration plan prepared; no cloud writes.')
