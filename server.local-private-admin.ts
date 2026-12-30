import 'dotenv/config'
import express from 'express'
import {resolve} from 'node:path'
import {existsSync,lstatSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import type {Credential} from 'firebase-admin/app'
import {localPrivateAdminBridge} from './src/server/localPrivateAdminBridge.ts'
import {verifyStageBuildMarker} from './src/server/renderStageContract.ts'
import {configuredPrivateAdmin} from './src/server/privateAdminHttp.ts'
// Explicit owner-local same-origin runner; never bind LAN or add wildcard CORS.
if(process.env.OURSTUDIO_PRIVATE_ADMIN_LOCAL!=='explicit-loopback')throw Error('Explicit owner-local connection required.')
const port=Number(process.env.OURSTUDIO_PRIVATE_ADMIN_LOCAL_PORT??8795)
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid loopback port.')
const origin='http://127.0.0.1:'+port,app=express(),dist=resolve('dist-private-admin-local')
if(!existsSync(resolve(dist,'index.html')))throw Error('Build the loopback frontend before connecting the private runner.')
if(process.env.VITE_OURSTUDIO_STAGING_ORIGIN!==origin||verifyStageBuildMarker(process.env,dist).origin!==origin)throw Error('Exact loopback staging build required.')
const bridged=process.env.OURSTUDIO_PRIVATE_ADMIN_BRIDGE==='ourstudio.world';if(bridged&&port!==8795)throw Error('Exact bridge port required.');const bridge=bridged?localPrivateAdminBridge():null
let credential:Credential|undefined
const adapter=process.env.OURSTUDIO_LOCAL_ADC_ADAPTER
if(adapter){const info=lstatSync(adapter);if(!info.isFile()||info.isSymbolicLink()||(info.mode&0o077)!==0)throw Error('Private local credential adapter required.');const module=await import(pathToFileURL(resolve(adapter)).href);if(typeof module.getAccessToken!=='function')throw Error('Missing operator-provisioned OAuth adapter.');credential={async getAccessToken(){const value=await module.getAccessToken();if(typeof value?.access_token!=='string'||!value.access_token||!Number.isFinite(value.expires_in)||value.expires_in<=0)throw Error('Invalid OAuth credential.');return value}}}
app.disable('x-powered-by')
app.use((req,res,next)=>{if(req.get('host')!=='127.0.0.1:'+port||req.get('origin')&&req.get('origin')!==origin&&!(bridge&&req.get('origin')==='https://ourstudio.world'&&(/^\/api\/admin(?:\/|$)/.test(req.path)||req.path==='/api/admin-local/pair'))){return res.status(403).json({error:'Loopback origin required.'})}res.set('X-Content-Type-Options','nosniff');next()})
if(bridge){app.use('/api/admin-local',bridge.router);app.get('/local-private-admin-pair',(_req,res)=>{res.set('Cache-Control','no-store');res.type('text/plain').send('Copy this code into OurStudio’s Connect local runner option:\n'+bridge.code)});app.use('/api/admin',bridge.authorize)}
app.use('/api/admin',configuredPrivateAdmin(process.env,true,credential));app.use('/api',(_req,res)=>res.status(404).json({error:'Not available.'}));app.use(express.static(dist));app.get(['/', '/builder','/builder/'],(_req,res)=>res.sendFile(resolve(dist,'index.html')))
app.listen(port,'127.0.0.1',()=>console.log('Private OurStudio owner-local runtime: '+origin))
