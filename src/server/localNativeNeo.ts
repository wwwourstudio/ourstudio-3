import express from 'express'
import {createAdminRouter,type AdminAuthority} from './adminRoutes.ts'
const ORIGIN='https://ourstudio.world'
export const NATIVE_NEO_LOCAL_PORT=8797
/** Separate, read-only proposal endpoint. Not the protected source/device or CI service. */
export function localNativeNeoApp(authority:AdminAuthority,port=NATIVE_NEO_LOCAL_PORT){
 if(authority.mode!=='runtime'||!authority.nativeNeo||!authority.dedicatedAdminUid||!Number.isSafeInteger(port)||port<1024||port>65535)throw Error('Existing owner-local native Neo authority required.')
 const app=express();app.disable('x-powered-by');app.set('trust proxy',false)
 app.use((req,res,next)=>{
  res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');res.set('Referrer-Policy','no-referrer')
  const status=req.path==='/api/admin/native-neo/teacher/status',proposal=req.path==='/api/admin/native-neo/teacher',method=status?'GET':'POST'
  if(req.socket.remoteAddress!=='127.0.0.1'||req.get('host')!=='127.0.0.1:'+port||req.get('origin')!==ORIGIN||!status&&!proposal||req.method!==method&&req.method!=='OPTIONS')return res.status(403).json({error:'Local native Neo route denied.'})
  res.set('Access-Control-Allow-Origin',ORIGIN);res.set('Vary','Origin');res.set('Access-Control-Allow-Methods',method+', OPTIONS');res.set('Access-Control-Allow-Headers','Authorization, Content-Type');res.set('Access-Control-Allow-Private-Network','true')
  if(req.method==='OPTIONS'){
   const headers=(req.get('access-control-request-headers')??'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean)
   return req.get('access-control-request-method')===method&&headers.every(h=>h==='authorization'||h==='content-type')?res.status(204).end():res.status(403).end()
  }
  if(req.method==='POST'&&!/^application\/json(?:\s*;[^;]+)?$/i.test(req.get('content-type')??''))return res.status(415).end()
  next()
 })
 // Intentionally omit source, device, queue, CI and evidence authority.
 app.use('/api/admin',createAdminRouter({mode:'runtime',dedicatedAdminUid:authority.dedicatedAdminUid,authenticate:authority.authenticate,readPlatformEvidence:async()=>[],nativeNeo:authority.nativeNeo}))
 app.use((_req,res)=>res.status(404).end());return app
}
