import assert from 'node:assert/strict'
import test from 'node:test'
import express from 'express'
import {createAccountSecurityRouter,type AccountSecurityAuthority} from '../src/server/accountSecurityRoutes'
import {createTransactionalRecoveryStore,type RecoveryRecord} from '../src/server/transactionalRecoveryStore'
test('backup email requires exact identity, fresh auth, device proof, one-use ownership code; no role mutation',async t=>{
 const records=new Map<string,RecoveryRecord>(),sent:{email:string;code:string}[]=[]
 let time=Date.now()
 const store=createTransactionalRecoveryStore({async read(uid){return records.get(uid)??null},async transact(uid,op){const {record,result}=op(records.get(uid)??null);records.set(uid,record);return result}})
 const origin='https://ourstudio.test'
 const authority:AccountSecurityAuthority={origin,hmacKey:new Uint8Array(32).fill(7),store,now:()=>time,async authenticate(token){if(token==='invalid')return null;return {uid:token==='other'?'other':'owner',email:'primary@example.test',verified:true,authTime:token==='stale'?time-600_000:time}},device:{async current(token){return token==='owner'||token==='other'},async begin(){return {challengeId:'x'.repeat(24),publicKey:{}}},async finish(){return null},async beginVerification(){return {challengeId:'x'.repeat(24),publicKey:{}}},async finishVerification(){return null}},async sendVerificationCode(email,code){sent.push({email,code})}}
 const app=express();app.use('/security',createAccountSecurityRouter(authority));app.use('/disabled',createAccountSecurityRouter())
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));t.after(()=>new Promise<void>(r=>server.close(()=>r())))
 const base='http://127.0.0.1:'+(server.address() as any).port
 const req=(path:string,token:string,body?:unknown,claimedOrigin=origin)=>fetch(base+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,Origin:claimedOrigin,...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})})
 assert.equal((await req('/disabled/backup-email/start','owner',{email:'backup@example.test'})).status,503)
 assert.equal((await req('/security/backup-email/start','invalid',{email:'backup@example.test'})).status,401)
 assert.equal((await req('/security/backup-email/start','stale',{email:'backup@example.test'})).status,403)
 assert.equal((await req('/security/backup-email/start','no-device',{email:'backup@example.test'})).status,403)
 assert.equal((await req('/security/backup-email/start','owner',{email:'backup@example.test'},'https://evil.test')).status,403)
 assert.equal((await req('/security/backup-email/start','owner',{email:'primary@example.test'})).status,400)
 assert.equal(sent.length,0)
 const start=await req('/security/backup-email/start','owner',{email:'backup@example.test'});assert.equal(start.status,200);const pending=await start.json()
 assert.equal(sent.length,1);assert.equal(sent[0].email,'backup@example.test');assert(!JSON.stringify(pending).includes(sent[0].code))
 assert.equal((await req('/security/backup-email/start','owner',{email:'another@example.test'})).status,429)
 assert.equal((await req('/security/backup-email/finish','other',{challengeId:pending.challengeId,code:sent[0].code})).status,400)
 assert.equal((await req('/security/backup-email/finish','owner',{challengeId:pending.challengeId,code:sent[0].code,platformAdmin:true})).status,400)
 assert.equal((await req('/security/backup-email/finish','owner',{challengeId:pending.challengeId,code:sent[0].code})).status,200)
 assert.equal((await req('/security/backup-email/finish','owner',{challengeId:pending.challengeId,code:sent[0].code})).status,400)
 const owner=await (await req('/security/status','owner')).json(),other=await (await req('/security/status','other')).json()
 assert.equal(owner.backupEmail,'backup@example.test');assert.equal(other.backupEmail,null);assert.deepEqual(Object.keys(records.get('owner')!).sort(),['backupEmail','deviceCount','lastIssueAt','pending','uid'])
 assert.equal((await req('/security/device/enroll/finish','owner',{challengeId:'x'.repeat(24),response:{biometric:'invalid'}})).status,403)
 time+=61_000;const next=await (await req('/security/backup-email/start','owner',{email:'next@example.test'})).json();time+=11*60_000;assert.equal((await req('/security/backup-email/finish','owner',{challengeId:next.challengeId,code:sent[1].code})).status,400);assert.equal((await (await req('/security/status','owner')).json()).backupEmail,'backup@example.test')
})
