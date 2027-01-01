import type {Router} from 'express'
import {allowedSystemSource,gitHash,readSystemProject} from '../../protectedSystemProject.ts'
import {deviceAllowed} from './deviceRoutes.ts'
import type {AdminAuthority} from './adminAuthority.ts'
export function registerProtectedSourceReadRoutes(router:Router,authority?:AdminAuthority){
 // System project is not an ordinary draft. There is no deletion route, no client-created record,
 // no arbitrary Git operation and no promotion capability. Fail closed when provisioning is absent.
 router.use('/system-project',async(req,res,next)=>{
  const source=authority?.protectedSource;if(!source)return res.status(404).json({error:'Not available.'})
  try{const uid=res.locals.adminUid as string;if(!deviceAllowed(await source.verifyDeviceSession(req.get('authorization')!.slice(7),uid),uid))return res.status(403).json({error:'Access denied.'});next()}catch{return res.status(503).json({error:'Protected source unavailable.'})}
 })
 router.get('/system-project',async(_req,res)=>{try{const project=readSystemProject(await authority!.protectedSource!.port.project());if(!project||project.mode!==authority!.mode)throw Error('Invalid source project.');res.json(project)}catch{res.status(503).json({error:'Protected source unavailable.'})}})
 router.get('/system-project/file',async(req,res)=>{
  const revision=req.query.revision,path=req.query.path;if(!gitHash(revision)||!allowedSystemSource(path))return res.status(400).json({error:'Invalid source reference.'})
  try{const f=await authority!.protectedSource!.port.file(revision,path);return f?res.json(f):res.status(409).json({error:'Source revision or file unavailable.'})}catch{return res.status(503).json({error:'Protected source unavailable.'})}
 })
}
