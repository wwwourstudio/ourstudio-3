/** Operator-approved migration with existing official Firebase CLI signed-in user.
 * No refresh token inspected, no new auth, no credential export, no raw output. */
import {createRequire} from 'node:module'
import {dirname,join} from 'node:path'
import {readFileSync,lstatSync,realpathSync} from 'node:fs'
import {applyOwnerGraphRestMigration} from './owner-graph-rest-operator.ts'
import {validateOwnerGraphMigrationPlan} from '../src/server/ownerAdminGraphMigration.ts'
const project='ourstudio-dojo-staging',account=process.env.OURSTUDIO_GRAPH_OPERATOR_ACCOUNT
if(process.env.OURSTUDIO_GRAPH_TARGET!==project||process.env.OURSTUDIO_GRAPH_APPLY!=='owner-approved-create-only'||process.argv.length!==3||!account||!process.env.OURSTUDIO_FIREBASE_CLI_BIN||process.env.FIREBASE_TOKEN||process.env.GOOGLE_APPLICATION_CREDENTIALS||process.env.FIRESTORE_EMULATOR_HOST||process.env.FIREBASE_AUTH_EMULATOR_HOST)throw Error('Explicit existing Firebase CLI owner operator approval required.')
const cli=realpathSync(process.env.OURSTUDIO_FIREBASE_CLI_BIN),planPath=realpathSync(process.argv[2]);if(!lstatSync(cli).isFile()||lstatSync(process.argv[2]).isSymbolicLink()||(lstatSync(planPath).mode&0o077)!==0||!cli.endsWith('/firebase-tools/lib/bin/firebase.js'))throw Error('Official installed Firebase CLI and private plan required.')
const lib=dirname(dirname(cli)),require=createRequire(cli),pkg=require(join(dirname(lib),'package.json'));if(pkg.name!=='firebase-tools')throw Error('Official Firebase CLI required.')
const uid=readFileSync(0,'utf8').trim(),raw=JSON.parse(readFileSync(planPath,'utf8'));validateOwnerGraphMigrationPlan(raw,uid)
let token='';try{const auth=require(join(lib,'auth.js')),api=require(join(lib,'apiv2.js'));if(typeof auth.selectAccount!=='function'||typeof auth.setActiveAccount!=='function'||typeof api.getAccessToken!=='function')throw Error();const active=auth.getGlobalDefaultAccount();if(active?.user?.email!==account)throw Error();const selected=auth.selectAccount(account);if(selected?.user?.email!==account)throw Error();auth.setActiveAccount({},selected);token=await api.getAccessToken();if(typeof token!=='string'||!/^ya29\.[A-Za-z0-9._~-]+$/.test(token))throw Error()}catch{throw Error('Existing exact Firebase CLI user session could not supply a valid short-lived OAuth access token; no login or credential export attempted.')}
try{const result=await applyOwnerGraphRestMigration(uid,raw,token);console.log('Owner-private graph created and verified ('+result.documents+' documents). Rules and roles unchanged.')}finally{token=''}
