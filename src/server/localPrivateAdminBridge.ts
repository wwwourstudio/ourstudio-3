import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto'
import express from 'express'
const APEX='https://ourstudio.world'
const digest=(key:string,body:string)=>createHmac('sha256',key).update(body).digest('hex')
const safe=(x:unknown,y:string)=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)&&timingSafeEqual(Buffer.from(x,'hex'),Buffer.from(y,'hex'))
const random=()=>randomBytes(32).toString('hex')
/** Opt-in loopback connection, exact HTTPS origin, ephemeral in-memory pairing.
 * Pairing establishes local service possession; it never grants Firebase roles or device enrollment. */
export function localPrivateAdminBridge(code=randomBytes(32).toString('base64url')){
 if(!/^[A-Za-z0-9_-]{43}$/.test(code))throw Error('Invalid local pairing code.')
 const sessions=new Map<string,number>(),nonces=new Set<string>(),router=express.Router()
 const expire=()=>{for(const [id,time] of sessions)if(time<=Date.now())sessions.delete(id);if(nonces.size>1000)nonces.clear()}
 const cors=(_req:express.Request,res:express.Response)=>{res.set('Access-Control-Allow-Origin',APEX);res.set('Vary','Origin');res.set('Access-Control-Allow-Methods','GET, POST, OPTIONS');res.set('Access-Control-Allow-Headers','Authorization, Content-Type, X-OurStudio-Local-Session');res.set('Access-Control-Allow-Private-Network','true');res.set('Cache-Control','no-store')}
 router.use((req,res,next)=>{if(req.get('origin')!==APEX)return res.status(403).json({error:'Explicit OurStudio origin required.'});cors(req,res);if(req.method==='OPTIONS')return res.status(204).end();next()})
 router.post('/pair',express.json({limit:'1kb'}),(req,res)=>{expire();const b=req.body;if(!b||Object.keys(b).sort().join(',')!=='nonce,proof'||typeof b.nonce!=='string'||!/^[a-f0-9]{64}$/.test(b.nonce)||nonces.has(b.nonce)||!safe(b.proof,digest(code,'client|'+APEX+'|'+b.nonce))||sessions.size>=8)return res.status(403).json({error:'Local pairing denied.'});nonces.add(b.nonce);const id=random(),challenge=random(),expiresAt=Date.now()+15*60_000;sessions.set(id,expiresAt);res.json({id,challenge,expiresAt,proof:digest(code,'server|'+APEX+'|'+b.nonce+'|'+id+'|'+challenge+'|'+expiresAt)})})
 const authorize:express.RequestHandler=(req,res,next)=>{if(req.get('origin')!==APEX)return next();cors(req,res);if(req.method==='OPTIONS')return res.status(204).end();expire();const id=req.get('x-ourstudio-local-session');if(!id||!sessions.has(id))return res.status(403).json({error:'Local pairing required.'});next()}
 return {code,router,authorize}
}
