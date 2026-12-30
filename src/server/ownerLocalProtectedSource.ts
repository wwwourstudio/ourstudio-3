import express from 'express'
import {existsSync,realpathSync} from 'node:fs'
import {join} from 'node:path'
import {createAdminRouter,type AdminAuthority} from './adminRoutes.ts'
/** Operator-configured normal Firebase frontend + private source API, on the owner's
 * Mac only. No cloud backend, port forwarding, public listener or implicit credentials.
 * Pass a genuine runtime authority from createRuntimeProtectedSourceAuthority. */
export function startOwnerLocalProtectedSource(authority:AdminAuthority,distDirectory:string,port=0){
 if(authority.mode!=='runtime'||!authority.protectedSource||!/^[\dA-Za-z_-]{1,128}$/.test(authority.dedicatedAdminUid)||!Number.isSafeInteger(port)||port<0||port>65535)throw Error('Qualified owner-local source runtime required.')
 const dist=realpathSync(distDirectory),index=join(dist,'index.html');if(!existsSync(index))throw Error('Verified OurStudio build required.')
 const app=express();app.disable('x-powered-by');app.use((req,res,next)=>{
  const socketPort=req.socket.localPort,host=req.get('host');if(req.socket.remoteAddress!=='127.0.0.1'||(host!==`127.0.0.1:${socketPort}`&&host!==`localhost:${socketPort}`))return res.status(403).json({error:'Owner-local source only.'})
  if(req.method!=='GET'&&req.method!=='HEAD'&&(req.get('origin')!==`http://${host}`||req.get('sec-fetch-site')!=='same-origin'))return res.status(403).json({error:'Same-origin owner-local request required.'})
  res.set('Referrer-Policy','no-referrer');res.set('X-Content-Type-Options','nosniff');next()
 });app.use('/api/admin',createAdminRouter(authority));app.use('/api',(_req,res)=>res.status(503).json({error:'Owner-local source service does not expose unrelated APIs.'}));app.use(express.static(dist));app.get('*',(_req,res)=>res.sendFile(index));return app.listen(port,'127.0.0.1')
}
