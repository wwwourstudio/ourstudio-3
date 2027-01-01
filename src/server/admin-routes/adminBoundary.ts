import type {Router} from 'express'
/** All paths, including unknown routes, execute this exact deny-by-default boundary first. */
import type {AdminAuthority} from './adminAuthority.ts'
export function registerAdminBoundary(router:Router,authority?:AdminAuthority){
 router.use((_req,res,next)=>{res.set('Cache-Control','no-store');next()})
 // The production default mounts this deny-only boundary. No privileged runtime or UID is configured.
 router.use(async(req,res,next)=>{
  const auth=req.get('authorization')??''
  if(!auth.startsWith('Bearer ')||auth.length>8192)return res.status(401).json({error:'Authentication required.'})
  if(!authority||!authority.dedicatedAdminUid)return res.status(503).json({error:'Private administration unavailable.'})
  try{
   const identity=await authority.authenticate(auth.slice(7))
   if(!identity?.verified)return res.status(401).json({error:'Authentication required.'})
   if(identity.uid!==authority.dedicatedAdminUid||identity.platformAdmin!==true)return res.status(403).json({error:'Access denied.'})
   res.locals.adminUid=identity.uid
   next()
  }catch{return res.status(503).json({error:'Private administration unavailable.'})}
 })
 router.get('/session',(_req,res)=>res.json({authorized:true}))
}
