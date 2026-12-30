import {createHash,createPublicKey,randomBytes,verify} from 'node:crypto'
import {execFile} from 'node:child_process'
import {lstatSync,readFileSync,realpathSync} from 'node:fs'
export type SourceDeviceSession={uid:string;verified:true;enrolled:true;expiresAt:number}
export type SourceDeviceAuthority={authorize(token:string,uid:string):Promise<SourceDeviceSession|null>;verifyDeviceSession(token:string,uid:string):Promise<SourceDeviceSession|null>;revoke():void}
const digest=(x:string|Buffer)=>createHash('sha256').update(x).digest('hex')
/** The private key remains native, only the public SEC1 key and exact signed challenge are used. */
export function createSourceDeviceSessions(config:{ownerUid:string;publicKey:Buffer;signChallenge:(challenge:Buffer)=>Promise<Buffer|null>;sessionMs?:number}):SourceDeviceAuthority{
 if(!config.ownerUid||config.publicKey.length!==65||config.publicKey[0]!==4)throw Error('Enrolled P-256 device public key required.')
 const key=createPublicKey({key:{kty:'EC',crv:'P-256',x:config.publicKey.subarray(1,33).toString('base64url'),y:config.publicKey.subarray(33).toString('base64url')},format:'jwk'}),ttl=config.sessionMs??10*60_000
 if(!Number.isSafeInteger(ttl)||ttl<30_000||ttl>15*60_000)throw Error('Short source device session required.')
 let session:{tokenSha:string;value:SourceDeviceSession}|null=null,busy=false,generation=0
 const valid=(uid:string,token:string)=>uid===config.ownerUid&&typeof token==='string'&&token.length>0&&token.length<=8192
 return {async authorize(token,uid){if(!valid(uid,token)||busy)return null;busy=true;const current=++generation;session=null;try{
  const tokenSha=digest(token),deadline=Date.now()+60_000,challenge=Buffer.from(JSON.stringify({purpose:'ourstudio-owner-source-device-v1',uid,tokenSha,nonce:randomBytes(32).toString('hex'),deadline}),'utf8'),signature=await config.signChallenge(challenge)
  if(!signature||Date.now()>deadline||generation!==current||!verify('sha256',challenge,key,signature))return null
  const value={uid,verified:true as const,enrolled:true as const,expiresAt:Date.now()+ttl};session={tokenSha,value};return value
 }catch{return null}finally{busy=false}},async verifyDeviceSession(token,uid){if(!valid(uid,token)||!session||session.value.expiresAt<=Date.now()||session.tokenSha!==digest(token))return null;return {...session.value}},revoke(){generation++;session=null}}
}
/** Operator-provisioned helper and previously enrolled public key, never auto-enroll
 * or store biometric data. A fresh native Touch ID prompt signs each session challenge. */
export function createNativeSourceDevice(config:{ownerUid:string;helperPath:string;helperSha256:string;publicKeyFile:string}):SourceDeviceAuthority{
 if(process.platform!=='darwin'||!/^[a-f0-9]{64}$/.test(config.helperSha256))throw Error('Qualified macOS Touch ID helper required.')
 const helper=realpathSync(config.helperPath),publicFile=realpathSync(config.publicKeyFile);if(lstatSync(config.publicKeyFile).isSymbolicLink()||(lstatSync(publicFile).mode&0o077)!==0||!lstatSync(helper).isFile()||(lstatSync(helper).mode&0o022)!==0||digest(readFileSync(helper))!==config.helperSha256)throw Error('Exact helper and private enrollment record required.')
 const publicText=readFileSync(publicFile,'utf8').trim(),publicKey=Buffer.from(publicText,'base64');if(publicKey.toString('base64')!==publicText)throw Error('Invalid device enrollment record.')
 return createSourceDeviceSessions({ownerUid:config.ownerUid,publicKey,async signChallenge(challenge){if(digest(readFileSync(helper))!==config.helperSha256)return null;return new Promise(resolve=>execFile(helper,['sign',challenge.toString('base64')],{env:{PATH:'/usr/bin:/bin'},timeout:60_000,maxBuffer:4096},(error,stdout)=>{if(error)return resolve(null);const encoded=stdout.trim(),signature=Buffer.from(encoded,'base64');resolve(signature.toString('base64')===encoded?signature:null)}))}})
}
